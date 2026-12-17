import mongoose from "mongoose";
import { ErrorHandler } from "../../../utils/errorHandler.js";
import { MessageModel, ConversationModel } from "./chat.schema.js";
import UserModel from "../../user/model/user.schema.js";

const toId = (id) => (id?._id ? id._id.toString() : id?.toString());

export const getUserConversationsDb = async (userId) => {
  const uid = toId(userId);

  const conversations = await ConversationModel.find({
    participants: uid,
  })
    .sort({ updatedAt: -1 })
    .populate("participants", "name username profilePic gender accountType")
    .populate("lastMessage.sender", "name username profilePic");

  const unreadAgg = await MessageModel.aggregate([
    {
      $match: {
        recipient: new mongoose.Types.ObjectId(uid),
        seen: false,
      },
    },
    {
      $group: {
        _id: "$conversation",
        count: { $sum: 1 },
      },
    },
  ]);

  const unreadMap = new Map();
  unreadAgg.forEach((item) => {
    if (item._id) {
      unreadMap.set(item._id.toString(), item.count);
    }
  });

  return conversations.map((conv) => {
    const otherParticipant = conv.participants.find(
      (p) => toId(p) !== uid
    );
    const isLastMsgMine =
      conv.lastMessage?.sender &&
      toId(conv.lastMessage.sender) === uid;
    const unreadCount = isLastMsgMine
      ? 0
      : unreadMap.get(conv._id.toString()) || 0;

    return {
      _id: conv._id,
      participant: otherParticipant || null,
      participants: conv.participants,
      lastMessage: conv.lastMessage,
      unreadCount,
      updatedAt: conv.updatedAt,
      createdAt: conv.createdAt,
    };
  });
};

export const getOrCreateConversationDb = async (senderId, recipientId) => {
  const sId = toId(senderId);
  const rId = toId(recipientId);

  if (!rId) {
    throw new ErrorHandler(400, "Invalid recipient ID");
  }

  if (sId === rId) {
    throw new ErrorHandler(400, "Cannot create a conversation with yourself");
  }

  const recipient = await UserModel.findById(rId);
  if (!recipient) {
    throw new ErrorHandler(404, "Recipient user not found");
  }

  let conversation = await ConversationModel.findOne({
    participants: { $all: [sId, rId] },
  })
    .populate("participants", "name username profilePic gender accountType")
    .populate("lastMessage.sender", "name username profilePic");

  if (!conversation) {
    conversation = await ConversationModel.create({
      participants: [sId, rId],
      unreadCounts: new Map([
        [sId, 0],
        [rId, 0],
      ]),
      lastMessage: {
        text: "",
        sender: sId,
        createdAt: new Date(),
      },
    });

    conversation = await ConversationModel.findById(conversation._id).populate(
      "participants",
      "name username profilePic gender accountType"
    );
  }

  const otherParticipant = conversation.participants.find(
    (p) => toId(p) !== sId
  );

  return {
    _id: conversation._id,
    participant: otherParticipant || null,
    participants: conversation.participants,
    lastMessage: conversation.lastMessage,
    unreadCount: 0,
    updatedAt: conversation.updatedAt,
    createdAt: conversation.createdAt,
  };
};

export const getConversationMessagesDb = async (conversationId, userId) => {
  const convId = toId(conversationId);
  const uid = toId(userId);

  const conversation = await ConversationModel.findOne({
    _id: convId,
    participants: uid,
  });

  if (!conversation) {
    throw new ErrorHandler(404, "Conversation not found or unauthorized");
  }

  await MessageModel.updateMany(
    {
      conversation: convId,
      recipient: uid,
      seen: false,
    },
    {
      $set: { seen: true, seenAt: new Date() },
    }
  );

  if (conversation.unreadCounts) {
    conversation.unreadCounts.set(uid, 0);
    await conversation.save();
  }

  const messages = await MessageModel.find({
    conversation: convId,
  })
    .sort({ createdAt: 1 })
    .populate("sender", "name username profilePic gender")
    .populate("recipient", "name username profilePic gender");

  return messages;
};

export const sendMessageDb = async (
  senderId,
  recipientId,
  text = "",
  media = "",
  mediaType = "text"
) => {
  const sId = toId(senderId);
  const rId = toId(recipientId);

  if (sId === rId || !(await UserModel.exists({ _id: rId }))) {
    throw new ErrorHandler(400, "Invalid recipient");
  }

  let conversation = await ConversationModel.findOne({
    participants: { $all: [sId, rId] },
  });

  if (!conversation) {
    conversation = await ConversationModel.create({
      participants: [sId, rId],
      unreadCounts: new Map([
        [sId, 0],
        [rId, 0],
      ]),
    });
  }

  const message = await MessageModel.create({
    conversation: conversation._id,
    sender: sId,
    recipient: rId,
    text,
    media,
    mediaType: media ? mediaType : "text",
    seen: false,
  });

  const currentUnread = conversation.unreadCounts?.get?.(rId) || 0;
  if (!conversation.unreadCounts) {
    conversation.unreadCounts = new Map();
  }
  conversation.unreadCounts.set(rId, currentUnread + 1);

  conversation.lastMessage = {
    text: text || (mediaType === "image" ? "📷 Photo" : "🎥 Video"),
    sender: sId,
    media,
    mediaType: media ? mediaType : "text",
    createdAt: new Date(),
  };
  conversation.updatedAt = new Date();
  await conversation.save();

  const populatedMessage = await MessageModel.findById(message._id)
    .populate("sender", "name username profilePic gender")
    .populate("recipient", "name username profilePic gender");

  return {
    message: populatedMessage,
    conversationId: conversation._id,
  };
};

export const markMessagesSeenDb = async (conversationId, userId) => {
  const uid = toId(userId);
  const conversation = await ConversationModel.findOne({
    _id: toId(conversationId),
    participants: uid,
  });
  if (!conversation) {
    throw new ErrorHandler(404, "Conversation not found or unauthorized");
  }

  await MessageModel.updateMany(
    { conversation: conversation._id, recipient: uid, seen: false },
    { $set: { seen: true, seenAt: new Date() } }
  );
  conversation.unreadCounts?.set(uid, 0);
  await conversation.save();

  return conversation;
};

export const deleteMessageDb = async (messageId, userId) => {
  const msgId = toId(messageId);
  const uid = toId(userId);

  const message = await MessageModel.findOne({
    _id: msgId,
    sender: uid,
  });

  if (!message) {
    throw new ErrorHandler(404, "Message not found or not authorized to delete");
  }

  const conversationId = message.conversation;
  await MessageModel.findByIdAndDelete(msgId);

  const lastMsg = await MessageModel.findOne({ conversation: conversationId }).sort({
    createdAt: -1,
  });

  const conversation = await ConversationModel.findById(conversationId);
  if (conversation) {
    if (lastMsg) {
      conversation.lastMessage = {
        text: lastMsg.text || (lastMsg.mediaType === "image" ? "📷 Photo" : "🎥 Video"),
        sender: lastMsg.sender,
        media: lastMsg.media,
        mediaType: lastMsg.mediaType,
        createdAt: lastMsg.createdAt,
      };
    } else {
      conversation.lastMessage = {
        text: "",
        sender: null,
        media: "",
        mediaType: "text",
        createdAt: new Date(),
      };
    }
    await conversation.save();
  }

  return { success: true, messageId, conversationId };
};
