import express from "express";
import { contentCreationLimiter } from "../../../middlewares/security.js";
import { auth } from "../../../middlewares/auth.js";
import {
  addComment,
  deleteComment,
  getComments,
  updateComment,
} from "../controller/comment.controller.js";

const commentsRouter = express.Router();

commentsRouter.get("/:postId", auth, getComments);

commentsRouter.post("/add/:postId", auth, contentCreationLimiter, addComment);

commentsRouter.delete("/delete/:commentId", auth, deleteComment);

commentsRouter.put("/update/:commentId", auth, updateComment);

export default commentsRouter;
