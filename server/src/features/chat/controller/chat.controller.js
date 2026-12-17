import { ErrorHandler } from "../../../utils/errorHandler.js";
import { isNonEmptyString, isObjectId } from "../../../utils/request.js";
import { uploadMedia } from "../../../utils/imagekit.js";
import {
  getUserConversationsDb,
  getOrCreateConversationDb,
  getConversationMessagesDb,
  sendMessageDb,
  markMessagesSeenDb,
  deleteMessageDb,
} from "../model/chat.repository.js";
import { emitToUser } from "../../../socket/index.js";

export const getConversations = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const conversations = await getUserConversationsDb(userId);

    return res.status(200).json({
      success: true,
      conversations,
    });
  } catch (error) {
    return next(error);
  }
};

export const getOrCreateConversation = async (req, res, next) => {
  try {
    const senderId = req.user._id;
    const { recipientId } = req.params;

    const conversation = await getOrCreateConversationDb(senderId, recipientId);

    return res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    return next(error);
  }
};

export const getMessages = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { conversationId } = req.params;

    const messages = await getConversationMessagesDb(conversationId, userId);

    return res.status(200).json({
      success: true,
      messages,
    });
  } catch (error) {
    return next(error);
  }
};

export const sendMessage = async (req, res, next) => {
  try {
    const senderId = req.user._id;
    const { recipientId } = req.body;
    const text = typeof req.body.text === "string" ? req.body.text : "";
    let mediaUrl = "";
    let mediaType = "text";

    if (!isNonEmptyString(recipientId) || !isObjectId(recipientId)) {
      return next(new ErrorHandler(400, "Recipient ID is required"));
    }

    if (req.file) {
      mediaUrl = await uploadMedia(req.file);
      mediaType = req.file.mimetype.startsWith("video") ? "video" : "image";
    }

    if (!text && !mediaUrl) {
      return next(new ErrorHandler(400, "Message cannot be empty"));
    }

    const result = await sendMessageDb(
      senderId,
      recipientId,
      text,
      mediaUrl,
      mediaType
    );

    emitToUser(recipientId, "receive_message", {
      message: result.message,
      conversationId: result.conversationId,
    });
    emitToUser(senderId, "message_sent", {
      message: result.message,
      conversationId: result.conversationId,
    });

    return res.status(201).json({
      success: true,
      msg: "Message sent",
      message: result.message,
      conversationId: result.conversationId,
    });
  } catch (error) {
    return next(error);
  }
};

export const markSeen = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { conversationId } = req.params;

    if (!conversationId) {
      return next(new ErrorHandler(400, "Conversation ID is required"));
    }

    const conversation = await markMessagesSeenDb(conversationId, userId);

    const otherParticipant = conversation.participants.find(
      (p) => p.toString() !== userId.toString()
    );
    if (otherParticipant) {
      emitToUser(otherParticipant, "messages_seen", {
        conversationId,
        seenBy: userId,
      });
    }

    return res.status(200).json({
      success: true,
      msg: "Messages marked as seen",
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteMessage = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { messageId } = req.params;

    if (!messageId) {
      return next(new ErrorHandler(400, "Message ID is required"));
    }

    const result = await deleteMessageDb(messageId, userId);

    if (result?.conversationId) {
      emitToUser(userId, "message_deleted", {
        messageId,
        conversationId: result.conversationId,
      });
    }

    return res.status(200).json({
      success: true,
      msg: "Message unsent",
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};
