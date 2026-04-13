import httpx
import asyncio
import time
import logging
from collections import deque
from datetime import datetime, timezone
from app.config import get_settings
from app.schemas.schemas import StockQuote, StockDetail, PriceBar

logger = logging.getLogger(__name__)
settings = get_settings()

# Simple in-memory cache: key -> (timestamp, value)
_cache: dict[str, tuple[float, object]] = {}
CACHE_TTL = 300  # seconds – 5 minutes; free tier allows 5 req/min


def _cache_get(key: str):
    entry = _cache.get(key)
    if entry and (time.time() - entry[0]) < CACHE_TTL:
        return entry[1]
    return None


def _cache_set(key: str, value: object):
    _cache[key] = (time.time(), value)


class _RateLimiter:
    """Token-bucket style rate limiter: max_calls per window_seconds."""

    def __init__(self, max_calls: int = 4, window_seconds: float = 65.0):
        self._max = max_calls
        self._window = window_seconds
        self._timestamps: deque[float] = deque()
        self._lock = asyncio.Lock()

    async def acquire(self):
        async with self._lock:
            now = time.monotonic()
            # Purge old timestamps
            while self._timestamps and (now - self._timestamps[0]) >= self._window:
                self._timestamps.popleft()
            if len(self._timestamps) >= self._max:
                # Must wait until the oldest request exits the window
                wait = self._window - (now - self._timestamps[0]) + 0.5
                logger.info("Rate limiter: waiting %.1fs before next Polygon request", wait)
                await asyncio.sleep(wait)
                # Purge again
                now = time.monotonic()
                while self._timestamps and (now - self._timestamps[0]) >= self._window:
                    self._timestamps.popleft()
            self._timestamps.append(time.monotonic())


class PolygonClient:
    """REST client for Polygon.io API."""

    def __init__(self):
        self.base_url = settings.polygon_rest_url
        self.api_key = settings.polygon_api_key
        self._limiter = _RateLimiter(max_calls=4, window_seconds=65.0)

    def _params(self, extra: dict | None = None) -> dict:
        params = {"apiKey": self.api_key}
        if extra:
            params.update(extra)
        return params

    async def _get(self, url: str, params: dict, timeout: float = 10.0) -> dict:
        """Rate-limit-aware GET that waits proactively before sending."""
        await self._limiter.acquire()
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.get(url, params=params)
            if resp.status_code == 429:
                logger.warning("Polygon 429 despite rate limiter – waiting 65s")
                await asyncio.sleep(65)
                resp = await client.get(url, params=params)
            if resp.status_code == 429:
                logger.error("Polygon rate limit exhausted for %s", url)
                return {}
            resp.raise_for_status()
            return resp.json()

    async def get_quote(self, symbol: str) -> StockQuote:
        """Get the latest quote using previous close (free tier)."""
        cache_key = f"quote:{symbol.upper()}"
        cached = _cache_get(cache_key)
        if cached:
            return cached

        url = f"{self.base_url}/v2/aggs/ticker/{symbol.upper()}/prev"
        data = await self._get(url, self._params())

        results = data.get("results", [])
        if not results:
            return StockQuote(
                symbol=symbol.upper(), price=0, change=0,
                change_percent=0, volume=0, timestamp=datetime.now(timezone.utc),
            )

        bar = results[0]
        price = bar.get("c", 0)
        open_price = bar.get("o", 0)
        change = round(price - open_price, 2)
        change_pct = round((change / open_price * 100) if open_price else 0, 2)

        quote = StockQuote(
            symbol=symbol.upper(),
            price=price,
            change=change,
            change_percent=change_pct,
            volume=int(bar.get("v", 0)),
            timestamp=datetime.fromtimestamp(bar.get("t", 0) / 1000, tz=timezone.utc) if bar.get("t") else datetime.now(timezone.utc),
        )
        _cache_set(cache_key, quote)
        return quote

    async def get_stock_detail(self, symbol: str) -> StockDetail:
        """Get ticker details from Polygon."""
        cache_key = f"detail:{symbol.upper()}"
        cached = _cache_get(cache_key)
        if cached:
            return cached

        url = f"{self.base_url}/v3/reference/tickers/{symbol.upper()}"
        data = (await self._get(url, self._params())).get("results", {})

        detail = StockDetail(
            symbol=symbol.upper(),
            name=data.get("name", symbol),
            market_cap=data.get("market_cap"),
            description=data.get("description"),
        )
        _cache_set(cache_key, detail)
        return detail

    async def get_aggregates(
        self, symbol: str, timespan: str = "day", from_date: str = "", to_date: str = "", limit: int = 120
    ) -> list[PriceBar]:
        """Get aggregate bars (OHLCV) for a symbol."""
        cache_key = f"aggs:{symbol.upper()}:{timespan}:{from_date}:{to_date}:{limit}"
        cached = _cache_get(cache_key)
        if cached:
            return cached

        url = f"{self.base_url}/v2/aggs/ticker/{symbol.upper()}/range/1/{timespan}/{from_date}/{to_date}"
        data = await self._get(url, self._params({"limit": limit, "sort": "asc"}))

        bars = []
        for r in data.get("results", []):
            bars.append(
                PriceBar(
                    timestamp=datetime.fromtimestamp(r["t"] / 1000, tz=timezone.utc),
                    open=r["o"],
                    high=r["h"],
                    low=r["l"],
                    close=r["c"],
                    volume=r["v"],
                )
            )
        _cache_set(cache_key, bars)
        return bars

    async def search_tickers(self, query: str, limit: int = 10) -> list[dict]:
        """Search for tickers by name or symbol."""
        cache_key = f"search:{query}:{limit}"
        cached = _cache_get(cache_key)
        if cached:
            return cached

        url = f"{self.base_url}/v3/reference/tickers"
        params = self._params({"search": query, "limit": limit, "active": "true", "market": "stocks"})
        data = await self._get(url, params)

        results = [
            {"symbol": r["ticker"], "name": r.get("name", ""), "market": r.get("market", "")}
            for r in data.get("results", [])
        ]
        _cache_set(cache_key, results)
        return results


polygon_client = PolygonClient()
