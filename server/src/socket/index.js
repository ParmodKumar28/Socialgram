import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { corsOrigin } from "../config/cors.js";
import UserModel from "../features/user/model/user.schema.js";
import { ConversationModel } from "../features/chat/model/chat.schema.js";
import { isObjectId } from "../utils/request.js";

let io = null;

// userId -> Set of socket ids (one per open tab or device)
const userSockets = new Map();

const onlineUsers = () => Array.from(userSockets.keys());

// Returns the other members of a conversation, or null if the user is not in it
const getPeers = async (socket, conversationId) => {
  if (!isObjectId(conversationId)) return null;

  const cache = socket.data.peers;
  if (!cache.has(conversationId)) {
    const conversation = await ConversationModel.findOne({
      _id: conversationId,
      participants: socket.data.userId,
    }).select("participants");
    if (!conversation) return null;
    cache.set(
      conversationId,
      conversation.participants.map(String).filter((id) => id !== socket.data.userId)
    );
  }
  return cache.get(conversationId);
};

export const emitToUser = (userId, event, data) => {
  if (!io || !userId) return;
  io.to(`user_${userId.toString()}`).emit(event, data);
};

export const disconnectUser = (userId) => {
  io?.in(`user_${userId.toString()}`).disconnectSockets(true);
};

// Forwards a chat event to the other members, only if the sender belongs to the conversation
const relay = (socket, clientEvent, serverEvent, buildPayload) => {
  socket.on(clientEvent, async (data) => {
    try {
      const conversationId = data?.conversationId;
      const peers = await getPeers(socket, conversationId);
      if (!peers) return;

      const payload = { conversationId, ...buildPayload(socket.data.userId, data) };
      peers.forEach((peerId) => emitToUser(peerId, serverEvent, payload));
    } catch (error) {
      console.error(`Socket ${clientEvent} failed:`, error.message);
    }
  });
};

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: corsOrigin, credentials: true, methods: ["GET", "POST"] },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // The user id comes only from a verified token, never from the client's messages
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const decoded = jwt.verify(token, process.env.JWT_Secret);
      const user = await UserModel.findById(decoded.id).select("passwordChangedAt");
      if (!user || user.isTokenStale(decoded.iat)) throw new Error("Unauthorized");

      socket.data.userId = user._id.toString();
      socket.data.peers = new Map();
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const { userId } = socket.data;

    if (!userSockets.has(userId)) userSockets.set(userId, new Set());
    userSockets.get(userId).add(socket.id);
    socket.join(`user_${userId}`);

    socket.on("register_user", () => {
      io.emit("user_status_changed", {
        userId,
        status: "online",
        onlineUsers: onlineUsers(),
      });
      socket.emit("online_users_list", { onlineUsers: onlineUsers() });
    });

    relay(socket, "typing", "user_typing", (senderId, data) => ({
      senderId,
      username: String(data.username || "").slice(0, 50),
    }));
    relay(socket, "stop_typing", "user_stop_typing", (senderId) => ({ senderId }));
    relay(socket, "mark_seen", "messages_seen", (seenBy) => ({ seenBy }));

    socket.on("disconnect", () => {
      const sockets = userSockets.get(userId);
      if (!sockets) return;
      sockets.delete(socket.id);

      // Offline only once every tab and device has disconnected
      if (sockets.size === 0) {
        userSockets.delete(userId);
        io.emit("user_status_changed", {
          userId,
          status: "offline",
          onlineUsers: onlineUsers(),
        });
      }
    });
  });

  return io;
};
