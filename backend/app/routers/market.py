from fastapi import APIRouter, Query, HTTPException
from app.services.polygon_rest import polygon_client
from app.schemas.schemas import StockQuote, StockDetail, PriceBar
import logging

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/quote/{symbol}", response_model=StockQuote)
async def get_quote(symbol: str):
    try:
        return await polygon_client.get_quote(symbol)
    except Exception as e:
        logger.exception("get_quote failed for %s", symbol)
        raise HTTPException(status_code=502, detail=f"Upstream API error: {e}")


@router.get("/detail/{symbol}", response_model=StockDetail)
async def get_detail(symbol: str):
    try:
        return await polygon_client.get_stock_detail(symbol)
    except Exception as e:
        logger.exception("get_detail failed for %s", symbol)
        raise HTTPException(status_code=502, detail=f"Upstream API error: {e}")


@router.get("/aggregates/{symbol}", response_model=list[PriceBar])
async def get_aggregates(
    symbol: str,
    timespan: str = Query("day", pattern="^(minute|hour|day|week|month)$"),
    from_date: str = Query("", description="YYYY-MM-DD"),
    to_date: str = Query("", description="YYYY-MM-DD"),
    limit: int = Query(120, ge=1, le=5000),
):
    try:
        return await polygon_client.get_aggregates(symbol, timespan, from_date, to_date, limit)
    except Exception as e:
        logger.exception("get_aggregates failed for %s", symbol)
        raise HTTPException(status_code=502, detail=f"Upstream API error: {e}")


@router.get("/search")
async def search_tickers(q: str = Query(..., min_length=1), limit: int = Query(10, ge=1, le=50)):
    try:
        return await polygon_client.search_tickers(q, limit)
    except Exception as e:
        logger.exception("search_tickers failed for %s", q)
        raise HTTPException(status_code=502, detail=f"Upstream API error: {e}")
