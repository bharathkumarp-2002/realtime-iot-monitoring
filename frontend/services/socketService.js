import { io } from "socket.io-client";

const socketUrl = import.meta.env.VITE_SOCKET_URL ?? "http://localhost:5000";

class SocketService {
  socket = null;

  connect() {
    if (this.socket) {
      return this.socket;
    }

    this.socket = io(socketUrl, {
      autoConnect: true,
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 10000,
      randomizationFactor: 0.4,
      timeout: 3000
    });

    return this.socket;
  }

  disconnect() {
    if (!this.socket) {
      return;
    }

    this.socket.removeAllListeners();
    this.socket.disconnect();
    this.socket = null;
  }

  getSocket() {
    return this.socket;
  }
}

const socketService = new SocketService();

export default socketService;
