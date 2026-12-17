import { io } from "socket.io-client";
import { SOCKET_URL } from "../redux/baseUrl";

let socket = null;

export const getSocket = () => socket;

export const connectSocket = (userId) => {
  if (!userId) return null;

  const token = localStorage.getItem("auth-token");

  if (socket && socket.connected) {
    socket.emit("register_user", { userId });
    return socket;
  }

  if (socket) {
    socket.disconnect();
    socket = null;
  }

  const targetUrl = SOCKET_URL || (typeof window !== "undefined" ? window.location.origin : "");

  socket = io(targetUrl, {
    path: "/socket.io",
    auth: {
      token,
      userId,
    },
    withCredentials: true,
    transports: ["polling", "websocket"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  socket.on("connect", () => {
    socket.emit("register_user", { userId });
  });

  socket.on("reconnect", () => {
    socket.emit("register_user", { userId });
  });

  socket.on("connect_error", (err) => {
    console.debug("Socket.IO notice:", err?.message || err);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const sendTypingNotification = ({ conversationId, recipientId, username }) => {
  if (socket && (conversationId || recipientId)) {
    socket.emit("typing", { conversationId, recipientId, username });
  }
};

export const sendStopTypingNotification = ({ conversationId, recipientId }) => {
  if (socket && (conversationId || recipientId)) {
    socket.emit("stop_typing", { conversationId, recipientId });
  }
};

export const sendMarkSeenNotification = ({ conversationId, recipientId }) => {
  if (socket && conversationId) {
    socket.emit("mark_seen", { conversationId, recipientId });
  }
};

export default {
  getSocket,
  connectSocket,
  disconnectSocket,
  sendTypingNotification,
  sendStopTypingNotification,
  sendMarkSeenNotification,
};
