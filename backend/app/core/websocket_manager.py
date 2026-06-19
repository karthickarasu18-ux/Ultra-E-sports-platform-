from fastapi import WebSocket


class ConnectionManager:

    def __init__(self):
        self.active_connections = []
        self.rooms = {}  # room_name -> list of WebSocket

    async def connect(
        self,
        websocket: WebSocket
    ):
        await websocket.accept()
        self.active_connections.append(
            websocket
        )

    def disconnect(
        self,
        websocket: WebSocket
    ):
        if websocket in self.active_connections:
            self.active_connections.remove(
                websocket
            )
        # Clean up rooms
        for room_name in list(self.rooms.keys()):
            if websocket in self.rooms[room_name]:
                self.rooms[room_name].remove(websocket)
                if not self.rooms[room_name]:
                    del self.rooms[room_name]

    async def connect_to_room(
        self,
        websocket: WebSocket,
        room_name: str
    ):
        if room_name not in self.rooms:
            self.rooms[room_name] = []
        if websocket not in self.rooms[room_name]:
            self.rooms[room_name].append(websocket)

    def disconnect_from_room(
        self,
        websocket: WebSocket,
        room_name: str
    ):
        if room_name in self.rooms and websocket in self.rooms[room_name]:
            self.rooms[room_name].remove(websocket)
            if not self.rooms[room_name]:
                del self.rooms[room_name]

    async def broadcast(
        self,
        message: str
    ):
        for connection in self.active_connections:
            try:
                await connection.send_text(
                    message
                )
            except Exception:
                pass

    async def broadcast_to_room(
        self,
        room_name: str,
        message: str,
        exclude: WebSocket = None
    ):
        if room_name in self.rooms:
            for connection in self.rooms[room_name]:
                if connection == exclude:
                    continue
                try:
                    await connection.send_text(
                        message
                    )
                except Exception:
                    pass


manager = ConnectionManager()