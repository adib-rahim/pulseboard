from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.config import get_settings
from app.routers import portfolio, market, auth, websocket
from app.services.polygon_ws import polygon_manager


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: connect to Polygon WebSocket
    await polygon_manager.connect()
    yield
    # Shutdown: disconnect
    await polygon_manager.disconnect()


app = FastAPI(
    title="PulseBoard API",
    description="Real-Time Financial Dashboard Backend",
    version="1.0.0",
    lifespan=lifespan,
)

settings = get_settings()

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(portfolio.router, prefix="/api/portfolio", tags=["portfolio"])
app.include_router(market.router, prefix="/api/market", tags=["market"])
app.include_router(websocket.router, prefix="/api/ws", tags=["websocket"])


@app.get("/api/health")
async def health_check():
    return {"status": "healthy"}
