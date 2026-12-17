import express from "express";
import { contentCreationLimiter } from "../../../middlewares/security.js";
import { auth } from "../../../middlewares/auth.js";
import upload from "../../../middlewares/file-upload.js";
import {
  createStory,
  getFeedStories,
  getUserStories,
  markStoryViewed,
  toggleLikeStory,
  replyStory,
  deleteStory,
} from "../controller/story.controller.js";

const storyRouter = express.Router();

storyRouter.post("/create", auth, contentCreationLimiter, upload.single("media"), createStory);

storyRouter.get("/feed", auth, getFeedStories);

storyRouter.get("/user/:userId", auth, getUserStories);

storyRouter.post("/:storyId/view", auth, markStoryViewed);

storyRouter.post("/:storyId/like", auth, toggleLikeStory);

storyRouter.post("/:storyId/reply", auth, replyStory);

storyRouter.delete("/:storyId", auth, deleteStory);

export default storyRouter;
