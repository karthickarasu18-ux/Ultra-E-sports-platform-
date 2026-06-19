const socket = new WebSocket(
  "ws://127.0.0.1:8000/ws"
);

socket.onopen = () => {
  console.log("WebSocket Connected");
};

socket.onmessage = (event) => {
  console.log("Message:", event.data);
};

socket.onclose = () => {
  console.log("WebSocket Disconnected");
};

export default socket;