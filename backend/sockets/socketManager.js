import { Server } from "socket.io";
import logger from "../utils/logger.js";

let ioInstance;

const toSocketPayload = (reading) => {
  if (!reading) {
    return null;
  }

  const source = typeof reading.toObject === "function" ? reading.toObject() : reading;

  return {
    _id: source._id,
    voltage: source.voltage,
    current: source.current,
    rpm: source.rpm,
    force: source.force,
    torque: source.torque,
    inputPower: source.inputPower,
    outputPower: source.outputPower,
    efficiency: source.efficiency,
    timestamp: source.timestamp
  };
};

export const initSocketServer = (httpServer) => {
  if (ioInstance) {
    return ioInstance;
  }

  const allowedOrigins = (process.env.CORS_ORIGIN ?? "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  ioInstance = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true
    },
    transports: ["websocket"]
  });

  ioInstance.on("connection", (socket) => {
    logger.info({ socketId: socket.id }, "WebSocket client connected.");

    socket.on("disconnect", (reason) => {
      logger.info({ socketId: socket.id, reason }, "WebSocket client disconnected.");
    });
  });

  return ioInstance;
};

export const emitSensorUpdate = (reading) => {
  if (!ioInstance) {
    return;
  }

  const payload = toSocketPayload(reading);
  if (!payload) {
    return;
  }

  ioInstance.emit("sensor:update", payload);
};

export const getSocketServer = () => ioInstance;
