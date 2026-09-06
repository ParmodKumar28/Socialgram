import apiClient from "./apiClient";

/**
 * Service for Chat and Direct Messaging API interactions.
 * Maps 1:1 to the server's /api/chat endpoints.
 */
export const chatService = {
  // Fetch user's conversation list (GET /api/chat/conversations)
  getConversations: () => apiClient.get("/chat/conversations"),

  // Fetch or create conversation with a recipient user (GET /api/chat/user/:recipientId)
  getOrCreateConversation: (recipientId) =>
    apiClient.get(`/chat/user/${recipientId}`),

  // Fetch message history for a conversation (GET /api/chat/messages/:conversationId)
  getMessages: (conversationId) =>
    apiClient.get(`/chat/messages/${conversationId}`),

  // Send a message with optional text or media attachment (POST /api/chat/send)
  sendMessage: (data) => apiClient.post("/chat/send", data),

  // Mark all unread messages in a conversation as seen (POST /api/chat/seen/:conversationId)
  markSeen: (conversationId) =>
    apiClient.post(`/chat/seen/${conversationId}`),

  // Unsend / Delete message by ID (DELETE /api/chat/message/:messageId)
  deleteMessage: (messageId) =>
    apiClient.delete(`/chat/message/${messageId}`),
};

export default chatService;

