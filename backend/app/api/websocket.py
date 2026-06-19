import json
from fastapi import APIRouter
from fastapi import WebSocket
from fastapi import WebSocketDisconnect

from app.core.websocket_manager import manager

router = APIRouter()


@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket
):

    await manager.connect(
        websocket
    )

    try:

        while True:

            raw_data = await websocket.receive_text()
            try:
                data = json.loads(raw_data)
                action = data.get("action")
                room = data.get("room")

                if action == "join" and room:
                    await manager.connect_to_room(
                        websocket,
                        room
                    )
                elif action in ["offer", "answer", "ice-candidate"] and room:
                    # WebRTC Peer-to-Peer Signaling Routing
                    await manager.broadcast_to_room(
                        room,
                        raw_data,
                        exclude=websocket
                    )
                elif action == "message" and room:
                    await manager.broadcast_to_room(
                        room,
                        raw_data
                    )
                else:
                    await manager.broadcast(
                        f"User Message: {raw_data}"
                    )
            except json.JSONDecodeError:
                await manager.broadcast(
                    f"User Message: {raw_data}"
                )

    except WebSocketDisconnect:

        manager.disconnect(
            websocket
        )