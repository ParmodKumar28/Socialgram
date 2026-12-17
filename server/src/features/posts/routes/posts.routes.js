import express from "express";
import { contentCreationLimiter } from "../../../middlewares/security.js";
import { auth } from "../../../middlewares/auth.js";
import upload from "../../../middlewares/file-upload.js";
import {
  createPost,
  deletePost,
  getAllPosts,
  getPost,
  getTaggedPosts,
  getUserPosts,
  updatePost,
  toggleSavePost,
  getSavedPosts,
  getReels,
} from "../controller/posts.controller.js";

const postsRouter = express.Router();

postsRouter.get("/reels", auth, getReels);

postsRouter.post("/create-post", auth, contentCreationLimiter, upload.single("media"), createPost);

postsRouter.delete("/delete-post/:postId", auth, deletePost);

postsRouter.put("/update-post/:postId", auth, upload.none(), updatePost);

postsRouter.post("/save/:postId", auth, toggleSavePost);

postsRouter.get("/saved/all", auth, getSavedPosts);

postsRouter.get("/tagged-posts/:userId", auth, getTaggedPosts);

postsRouter.get("/user-posts/:userId", auth, getUserPosts);

postsRouter.get("/all-posts", auth, getAllPosts);

postsRouter.get("/:postId", auth, getPost);

export default postsRouter;
