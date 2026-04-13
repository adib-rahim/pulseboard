from pydantic import BaseModel, EmailStr
from datetime import datetime


# --- Auth ---
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str | None = None


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# --- Portfolio ---
class PortfolioCreate(BaseModel):
    name: str


class PortfolioResponse(BaseModel):
    id: int
    name: str
    user_id: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Holding ---
class HoldingCreate(BaseModel):
    symbol: str
    shares: float
    avg_cost: float


class HoldingUpdate(BaseModel):
    shares: float | None = None
    avg_cost: float | None = None


class HoldingResponse(BaseModel):
    id: int
    portfolio_id: int
    symbol: str
    shares: float
    avg_cost: float
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class PortfolioDetail(PortfolioResponse):
    holdings: list[HoldingResponse] = []


# --- Watchlist ---
class WatchlistAdd(BaseModel):
    symbol: str


class WatchlistResponse(BaseModel):
    id: int
    user_id: int
    symbol: str
    added_at: datetime

    model_config = {"from_attributes": True}


# --- Market Data ---
class StockQuote(BaseModel):
    symbol: str
    price: float
    change: float
    change_percent: float
    volume: float
    timestamp: datetime | None = None


class StockDetail(BaseModel):
    symbol: str
    name: str
    market_cap: float | None = None
    pe_ratio: float | None = None
    week_52_high: float | None = None
    week_52_low: float | None = None
    description: str | None = None


class PriceBar(BaseModel):
    timestamp: datetime
    open: float
    high: float
    low: float
    close: float
    volume: float
