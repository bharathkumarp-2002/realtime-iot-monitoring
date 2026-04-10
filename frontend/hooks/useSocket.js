import { useEffect, useRef, useState } from "react";
import socketService from "../services/socketService.js";

const useSocket = ({ onSensorUpdate } = {}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [lastError, setLastError] = useState(null);
  const onSensorUpdateRef = useRef(onSensorUpdate);

  useEffect(() => {
    onSensorUpdateRef.current = onSensorUpdate;
  }, [onSensorUpdate]);

  useEffect(() => {
    const socket = socketService.connect();

    const handleConnect = () => {
      setIsConnected(true);
      setLastError(null);
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    const handleConnectError = (error) => {
      setIsConnected(false);
      setLastError(error?.message ?? "WebSocket connection failed.");
    };

    const handleSensorUpdate = (payload) => {
      if (onSensorUpdateRef.current) {
        onSensorUpdateRef.current(payload);
      }
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("sensor:update", handleSensorUpdate);

    setIsConnected(socket.connected);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off("sensor:update", handleSensorUpdate);
    };
  }, []);

  return {
    isConnected,
    lastError
  };
};

export default useSocket;
