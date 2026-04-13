import asyncio
import json
import logging
from typing import Any
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class PolygonWebSocketManager:
    """Manages a persistent connection to Polygon.io WebSocket for real-time price updates,
    and fans out updates to connected frontend clients.
    Gracefully degrades if WS is unavailable (e.g. free-tier API key)."""

    def __init__(self):
        self._polygon_ws = None
        self._clients: dict[str, set] = {}  # symbol -> set of asyncio.Queue
        self._subscribed_symbols: set[str] = set()
        self._running = False
        self._connected = False
        self._task: asyncio.Task | None = None
        self._latest_prices: dict[str, dict[str, Any]] = {}

    async def connect(self):
        """Start background task to maintain Polygon WS connection."""
        self._running = True
        self._task = asyncio.create_task(self._run())
        logger.info("Polygon WebSocket manager started")

    async def disconnect(self):
        """Shutdown the Polygon WS connection."""
        self._running = False
        if self._polygon_ws:
            try:
                await self._polygon_ws.close()
            except Exception:
                pass
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        logger.info("Polygon WebSocket manager stopped")

    async def _run(self):
        """Main loop: connect, authenticate, subscribe, and listen."""
        try:
            import websockets
        except ImportError:
            logger.warning("websockets not installed, WS streaming disabled")
            return

        retry_delay = 5
        max_retry_delay = 60
        consecutive_failures = 0

        while self._running:
            try:
                async with websockets.connect(settings.polygon_ws_url) as ws:
                    self._polygon_ws = ws
                    self._connected = True
                    consecutive_failures = 0
                    retry_delay = 5

                    # Wait for connection message
                    await ws.recv()

                    # Authenticate
                    await ws.send(json.dumps({"action": "auth", "params": settings.polygon_api_key}))
                    auth_resp = await ws.recv()
                    auth_data = json.loads(auth_resp)
                    if isinstance(auth_data, list):
                        auth_data = auth_data[0]
                    
                    status = auth_data.get("status", "")
                    if status == "auth_failed":
                        logger.warning("Polygon WS auth failed (likely free-tier). WS streaming disabled.")
                        self._connected = False
                        return  # Stop trying — free tier doesn't support WS
                    
                    logger.info("Polygon WS authenticated successfully")

                    # Re-subscribe to any existing symbols
                    if self._subscribed_symbols:
                        await self._subscribe_symbols(self._subscribed_symbols)

                    # Listen for messages
                    async for message in ws:
                        await self._handle_message(message)

            except Exception as e:
                self._connected = False
                consecutive_failures += 1
                if consecutive_failures >= 3:
                    logger.warning("Polygon WS unavailable after %d attempts, backing off to %ds", consecutive_failures, retry_delay)
                    retry_delay = min(retry_delay * 2, max_retry_delay)
                if consecutive_failures >= 10:
                    logger.warning("Polygon WS unavailable, disabling WS streaming. REST API still works.")
                    return
                await asyncio.sleep(retry_delay)

    async def _subscribe_symbols(self, symbols: set[str]):
        """Send subscription message to Polygon WS."""
        if self._polygon_ws and self._connected:
            try:
                subs = ",".join(f"T.{s}" for s in symbols)
                await self._polygon_ws.send(json.dumps({"action": "subscribe", "params": subs}))
            except Exception:
                logger.warning("Failed to subscribe symbols via WS")

    async def _handle_message(self, raw: str):
        """Parse incoming Polygon WS message and fan out to clients."""
        try:
            messages = json.loads(raw)
            if not isinstance(messages, list):
                messages = [messages]

            for msg in messages:
                ev = msg.get("ev")
                if ev == "T":  # Trade event
                    symbol = msg.get("sym", "")
                    price_data = {
                        "symbol": symbol,
                        "price": msg.get("p", 0),
                        "size": msg.get("s", 0),
                        "timestamp": msg.get("t", 0),
                        "conditions": msg.get("c", []),
                    }
                    self._latest_prices[symbol] = price_data

                    # Fan out to subscribed client queues
                    if symbol in self._clients:
                        dead_queues = set()
                        for q in self._clients[symbol]:
                            try:
                                q.put_nowait(price_data)
                            except asyncio.QueueFull:
                                dead_queues.add(q)
                        self._clients[symbol] -= dead_queues

        except json.JSONDecodeError:
            logger.warning("Failed to parse Polygon WS message")

    async def subscribe(self, symbols: list[str]) -> asyncio.Queue:
        """Subscribe a frontend client to a set of symbols. Returns a Queue for receiving updates."""
        queue = asyncio.Queue(maxsize=100)
        new_symbols = set()

        for symbol in symbols:
            s = symbol.upper()
            if s not in self._clients:
                self._clients[s] = set()
                new_symbols.add(s)
            self._clients[s].add(queue)

        if new_symbols and self._connected:
            self._subscribed_symbols |= new_symbols
            await self._subscribe_symbols(new_symbols)

        return queue

    def unsubscribe(self, symbols: list[str], queue: asyncio.Queue):
        """Unsubscribe a client queue from symbols."""
        for symbol in symbols:
            s = symbol.upper()
            if s in self._clients:
                self._clients[s].discard(queue)
                if not self._clients[s]:
                    del self._clients[s]

    def get_latest_price(self, symbol: str) -> dict | None:
        return self._latest_prices.get(symbol.upper())


polygon_manager = PolygonWebSocketManager()
