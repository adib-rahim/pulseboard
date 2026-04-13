# PulseBoard — Real-Time Financial Dashboard

A full-stack financial dashboard powered by **Polygon.io** market data, featuring real-time price streaming, interactive stock charts, portfolio management, and a dark-themed trading UI — built with **Next.js**, **FastAPI**, and **PostgreSQL**, deployed on **Azure** with CI/CD.

![Next.js](https://img.shields.io/badge/Next.js_14-black?style=flat&logo=next.js) ![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=flat&logo=postgresql&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat&logo=tailwindcss&logoColor=white) ![Azure](https://img.shields.io/badge/Azure-0078D4?style=flat&logo=microsoftazure&logoColor=white)

## Features

- **Real-time price streaming** via Polygon.io WebSocket with green/red flash animations on price changes
- **Interactive stock charts** — 6-month OHLCV area charts built with Recharts
- **Portfolio management** — create portfolios, add/remove holdings, track P&L with live prices
- **Watchlist** — save and monitor favorite tickers with live quotes
- **Ticker search** — autocomplete search across all US equities by name or symbol
- **JWT authentication** — secure register/login with bcrypt password hashing
- **Smart rate limiting** — token-bucket rate limiter + 5-minute in-memory cache for Polygon.io free tier (5 req/min)
- **Graceful degradation** — works fully on Polygon.io free tier; WebSocket streaming auto-disables with REST fallback
- **Dark theme** — professional trading UI with Tailwind CSS

## Architecture

```
┌──────────────┐    WebSocket     ┌──────────────┐    WebSocket    ┌─────────────┐
│  Polygon.io  │ ───────────────► │   FastAPI     │ ──────────────► │  Next.js    │
│  Market Data │    REST API      │   Backend     │    REST API     │  Frontend   │
└──────────────┘                  └──────┬───────┘                  └─────────────┘
                                         │
                                  ┌──────▼───────┐
                                  │  PostgreSQL   │
                                  │  Database     │
                                  └──────────────┘
```

**Backend** — FastAPI with async SQLAlchemy, serves REST endpoints and proxies WebSocket price streams from Polygon.io to connected clients. Includes a token-bucket rate limiter (4 req/65s) and a 5-minute in-memory cache to stay within free-tier limits.

**Frontend** — Next.js 14 SPA with client-side routing, Recharts for charting, and a custom `useWebSocket` hook for real-time price updates with automatic reconnection.

## Project Structure

```
pulseboard/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry point, CORS, lifespan
│   │   ├── config.py            # Pydantic settings (.env loading)
│   │   ├── database.py          # Async SQLAlchemy engine + session
│   │   ├── models/models.py     # User, Portfolio, Holding, Watchlist ORM
│   │   ├── schemas/schemas.py   # Request/response Pydantic models
│   │   ├── routers/
│   │   │   ├── auth.py          # POST /register, /login
│   │   │   ├── portfolio.py     # Portfolio CRUD + holdings + watchlist
│   │   │   ├── market.py        # Quotes, aggregates, search
│   │   │   └── websocket.py     # WS /prices endpoint
│   │   └── services/
│   │       ├── auth.py          # JWT tokens + bcrypt hashing
│   │       ├── polygon_rest.py  # REST client + rate limiter + cache
│   │       └── polygon_ws.py    # WS manager + graceful degradation
│   ├── alembic/                 # Database migrations
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx       # Root layout + fonts
│   │   │   ├── page.tsx         # Main SPA with auth routing
│   │   │   └── globals.css      # Dark theme + flash animations
│   │   ├── components/
│   │   │   ├── Sidebar.tsx      # Nav sidebar
│   │   │   ├── PriceTicker.tsx  # Price card with flash effect
│   │   │   ├── StockChart.tsx   # Recharts area chart
│   │   │   ├── HoldingsTable.tsx # Holdings P&L table
│   │   │   ├── TickerSearch.tsx # Autocomplete search
│   │   │   ├── AuthForm.tsx     # Login/Register form
│   │   │   └── views/           # Dashboard, Portfolio, Watchlist, Search
│   │   ├── hooks/
│   │   │   ├── useWebSocket.ts  # Real-time price hook
│   │   │   └── useAuth.tsx      # Auth context + JWT management
│   │   └── lib/
│   │       ├── api.ts           # Typed API client
│   │       └── utils.ts         # Formatting utilities
│   ├── next.config.js
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml           # Postgres + Backend + Frontend
└── .github/workflows/ci-cd.yml  # Azure CI/CD pipeline
```

## Quick Start

### Prerequisites

- Python 3.12+
- Node.js 20+
- PostgreSQL 16+ (or use Docker)
- [Polygon.io API key](https://polygon.io/) (free tier works)

### 1. Clone & Configure

```bash
git clone https://github.com/<your-username>/pulseboard.git && cd pulseboard

# Backend environment
cp backend/.env.example backend/.env
# Edit backend/.env:
#   DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/pulseboard
#   POLYGON_API_KEY=<your_polygon_key>
#   SECRET_KEY=<random_256bit_hex>
#   CORS_ORIGINS=http://localhost:3000

# Frontend environment
cp frontend/.env.local.example frontend/.env.local
```

### 2. Docker (Recommended)

```bash
docker compose up --build
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Docs (Swagger) | http://localhost:8000/docs |

### 3. Manual Setup

**Database:**

```bash
# Create the database (psql, pgAdmin, or your preferred tool)
createdb pulseboard
```

**Backend:**

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS/Linux
pip install -r requirements.txt

# Run migrations
alembic upgrade head

# Start dev server
uvicorn app.main:app --reload --port 8000
```

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000, register an account, and start exploring.

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | — | Register a new user |
| `POST` | `/api/auth/login` | — | Login (returns JWT) |
| `GET` | `/api/portfolio/` | Bearer | List user's portfolios |
| `POST` | `/api/portfolio/` | Bearer | Create a portfolio |
| `GET` | `/api/portfolio/{id}` | Bearer | Portfolio detail with holdings |
| `POST` | `/api/portfolio/{id}/holdings` | Bearer | Add a holding |
| `DELETE` | `/api/portfolio/{id}/holdings/{hid}` | Bearer | Remove a holding |
| `GET` | `/api/portfolio/watchlist/items` | Bearer | Get watchlist |
| `POST` | `/api/portfolio/watchlist/items` | Bearer | Add to watchlist |
| `GET` | `/api/market/quote/{symbol}` | — | Latest quote (prev close) |
| `GET` | `/api/market/aggregates/{symbol}` | — | OHLCV bars with timespan/date params |
| `GET` | `/api/market/search?q=` | — | Search tickers |
| `WS` | `/api/ws/prices` | — | Real-time price stream |
| `GET` | `/api/health` | — | Health check |

## Polygon.io Free Tier

PulseBoard is designed to work within **Polygon.io's free tier** (5 API calls/minute):

- **Token-bucket rate limiter** — 4 requests per 65-second window, requests queue automatically
- **5-minute in-memory cache** — repeated requests for the same symbol are served from cache
- **WebSocket graceful degradation** — Polygon WS requires a paid plan; the app detects `auth_failed`, disables WS streaming, and falls back to REST-only mode
- **Free-tier endpoints used** — Previous Close (`/v2/aggs/ticker/.../prev`), Aggregates, Ticker Details, Ticker Search

Upgrade to a paid Polygon plan for real-time WebSocket streaming and higher rate limits.

## Azure Deployment

The GitHub Actions CI/CD pipeline automates testing and deployment:

1. **Test** — Backend `pytest` + Frontend `eslint` & `next build`
2. **Build** — Docker images pushed to Azure Container Registry
3. **Deploy** — Images deployed to Azure Web Apps

### Required GitHub Secrets

| Secret | Description |
|--------|-------------|
| `ACR_USERNAME` | Azure Container Registry username |
| `ACR_PASSWORD` | Azure Container Registry password |
| `POLYGON_API_KEY` | Polygon.io API key |
| `SECRET_KEY` | JWT signing secret |

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 14, React 18, TypeScript, Tailwind CSS 3, Recharts, Lucide Icons |
| **Backend** | FastAPI, SQLAlchemy 2 (async), Pydantic v2, python-jose (JWT), bcrypt |
| **Database** | PostgreSQL with Alembic migrations |
| **Real-time** | WebSockets (Polygon.io → FastAPI → Browser) |
| **DevOps** | Docker Compose, GitHub Actions CI/CD, Azure Container Registry, Azure Web Apps |

## License

MIT
