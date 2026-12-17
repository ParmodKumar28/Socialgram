import express from "express";
import { contentCreationLimiter } from "../../../middlewares/security.js";
import { auth } from "../../../middlewares/auth.js";
import upload from "../../../middlewares/file-upload.js";
import {
  getConversations,
  getOrCreateConversation,
  getMessages,
  sendMessage,
  markSeen,
  deleteMessage,
} from "../controller/chat.controller.js";

const chatRouter = express.Router();

chatRouter.get("/conversations", auth, getConversations);

chatRouter.get("/user/:recipientId", auth, getOrCreateConversation);

chatRouter.get("/messages/:conversationId", auth, getMessages);

chatRouter.post("/send", auth, contentCreationLimiter, upload.single("media"), sendMessage);

chatRouter.post("/seen/:conversationId", auth, markSeen);

chatRouter.delete("/message/:messageId", auth, deleteMessage);

export default chatRouter;
