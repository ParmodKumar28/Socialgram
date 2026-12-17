import express from "express";
import { auth } from "../../../middlewares/auth.js";
import {
  acceptRequest,
  getFollowers,
  getFollowing,
  getFollowStatus,
  getRequests,
  rejectRequest,
  removeFollower,
  toggleFollow,
  unfollowUser,
  getActivity,
} from "../controller/follower.controller.js";

const followersRouter = express.Router();

followersRouter.get("/follow/:following", auth, toggleFollow);

followersRouter.get("/accept-request/:follower", auth, acceptRequest);

followersRouter.get("/reject-request/:follower", auth, rejectRequest);

followersRouter.get("/unfollow/:following", auth, unfollowUser);

followersRouter.get("/remove-follower/:follower", auth, removeFollower);

followersRouter.get("/requests", auth, getRequests);

followersRouter.get("/activity", auth, getActivity);

followersRouter.get("/followers/:userId", auth, getFollowers);

followersRouter.get("/following/:userId", auth, getFollowing);

followersRouter.get("/follow-status/:userId", auth, getFollowStatus);

export default followersRouter;
