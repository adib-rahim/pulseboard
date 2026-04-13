import asyncio
import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.services.polygon_ws import polygon_manager

router = APIRouter()


@router.websocket("/prices")
async def websocket_prices(ws: WebSocket):
    """WebSocket endpoint for streaming real-time price updates to frontend clients.

    Protocol:
        Client sends: {"action": "subscribe", "symbols": ["AAPL", "MSFT"]}
        Client sends: {"action": "unsubscribe", "symbols": ["AAPL"]}
        Server sends: {"symbol": "AAPL", "price": 150.25, "size": 100, "timestamp": ...}
    """
    await ws.accept()

    queue: asyncio.Queue | None = None
    subscribed_symbols: list[str] = []

    try:
        # Task to forward messages from Polygon -> client
        async def forward_prices():
            nonlocal queue
            while True:
                if queue is None:
                    await asyncio.sleep(0.1)
                    continue
                data = await queue.get()
                await ws.send_json(data)

        forward_task = asyncio.create_task(forward_prices())

        # Listen for client commands
        while True:
            raw = await ws.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                await ws.send_json({"error": "Invalid JSON"})
                continue

            action = msg.get("action")
            symbols = msg.get("symbols", [])

            if not isinstance(symbols, list):
                await ws.send_json({"error": "symbols must be an array"})
                continue

            if action == "subscribe" and symbols:
                # Clean up previous if needed
                if queue and subscribed_symbols:
                    polygon_manager.unsubscribe(subscribed_symbols, queue)

                queue = await polygon_manager.subscribe(symbols)
                subscribed_symbols = symbols

                # Send latest cached prices immediately
                for s in symbols:
                    latest = polygon_manager.get_latest_price(s)
                    if latest:
                        await ws.send_json(latest)

                await ws.send_json({"status": "subscribed", "symbols": symbols})

            elif action == "unsubscribe" and symbols:
                if queue:
                    polygon_manager.unsubscribe(symbols, queue)
                    subscribed_symbols = [s for s in subscribed_symbols if s not in symbols]
                await ws.send_json({"status": "unsubscribed", "symbols": symbols})

    except WebSocketDisconnect:
        pass
    finally:
        if queue and subscribed_symbols:
            polygon_manager.unsubscribe(subscribed_symbols, queue)
        forward_task.cancel()
