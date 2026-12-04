import { useEffect, useRef, useState } from "react";
import { getSocket } from "@hotelos/socket";

import { SOCKET_ORIGIN } from "../services/deviceApi.js";

const useDeviceSocket = ({ onEvent, onCommand }) => {
  const [connected, setConnected] = useState(false);
  const handlers = useRef({ onEvent, onCommand });

  useEffect(() => {
    handlers.current = { onEvent, onCommand };
  });

  useEffect(() => {
    const socket = getSocket(`${SOCKET_ORIGIN}/admin`);

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("device:event", (event) => handlers.current.onEvent?.(event));
    socket.on("device:command", (command) =>
      handlers.current.onCommand?.(command),
    );

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("device:event");
      socket.off("device:command");
    };
  }, []);

  return { connected };
};

export default useDeviceSocket;
