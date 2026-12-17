import mongoose from "mongoose";
import { ErrorHandler } from "../../../utils/errorHandler.js";
import StoryModel from "./story.schema.js";
import UserModel from "../../user/model/user.schema.js";
import FollowerModel from "../../followers/model/follower.schema.js";
import { assertCanView } from "../../../utils/access.js";

const { ObjectId } = mongoose.Types;

const idOf = (entry) => (entry.user?._id || entry.user)?.toString();

// Viewers, likes and replies are private to the story's author
const serializeStory = (story, viewerId) => {
  const id = viewerId.toString();
  const isAuthor = (story.user._id || story.user).toString() === id;
  const viewers = story.viewers || [];
  const likes = story.likes || [];
  const uniqueViewers = [...new Map(viewers.map((v) => [idOf(v), v])).values()];

  return {
    _id: story._id,
    media: story.media,
    mediaType: story.mediaType,
    caption: story.caption,
    createdAt: story.createdAt,
    expiresAt: story.expiresAt,
    viewers: isAuthor ? uniqueViewers : [],
    likes: isAuthor ? likes : likes.filter((l) => idOf(l) === id),
    replies: isAuthor ? story.replies || [] : [],
    isViewedByMe: viewers.some((v) => idOf(v) === id),
    isLikedByMe: likes.some((l) => idOf(l) === id),
  };
};

// Loads a story the user is allowed to see
const findVisibleStory = async (storyId, userId) => {
  const story = await StoryModel.findById(storyId);
  if (!story) throw new ErrorHandler(404, "Story not found");
  await assertCanView(userId, story.user);
  return story;
};

export const createStoryDb = async (userId, media, mediaType = "image", caption = "") => {
  const newStory = new StoryModel({
    user: new ObjectId(userId),
    media,
    mediaType,
    caption,
  });
  await newStory.save();
  return await newStory.populate("user", "name username profilePic gender accountType");
};

export const getFeedStoriesDb = async (viewerId) => {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const viewerObjId = new ObjectId(viewerId);
  const acceptedFollows = await FollowerModel.find({
    follower: viewerObjId,
    status: "accepted",
  }).select("following");
  const followedUserIds = acceptedFollows.map((f) => f.following.toString());

  const publicUsers = await UserModel.find({ accountType: "public" }).select("_id");
  const publicUserIds = publicUsers.map((u) => u._id.toString());

  const allowedUserIds = Array.from(
    new Set([viewerId.toString(), ...followedUserIds, ...publicUserIds])
  ).map((id) => new ObjectId(id));

  const stories = await StoryModel.find({
    user: { $in: allowedUserIds },
    createdAt: { $gte: cutoff },
  })
    .sort({ createdAt: 1 })
    .populate("user", "name username profilePic gender accountType")
    .populate("viewers.user", "name username profilePic gender")
    .populate("likes.user", "name username profilePic gender")
    .populate("replies.user", "name username profilePic gender");

  const userMap = new Map();

  stories.forEach((story) => {
    if (!story.user) return;
    const uId = (story.user._id || story.user).toString();
    if (!userMap.has(uId)) {
      userMap.set(uId, {
        user: story.user,
        stories: [],
        hasUnviewed: false,
        isSelf: uId === viewerId.toString(),
        latestCreatedAt: story.createdAt,
      });
    }

    const group = userMap.get(uId);
    const serialized = serializeStory(story, viewerId);
    group.stories.push(serialized);

    if (!serialized.isViewedByMe && !group.isSelf) {
      group.hasUnviewed = true;
    }
    group.latestCreatedAt = story.createdAt;
  });

  const userStoriesList = Array.from(userMap.values());

  userStoriesList.sort((a, b) => {
    if (a.isSelf) return -1;
    if (b.isSelf) return 1;
    if (a.hasUnviewed && !b.hasUnviewed) return -1;
    if (!a.hasUnviewed && b.hasUnviewed) return 1;
    return new Date(b.latestCreatedAt) - new Date(a.latestCreatedAt);
  });

  return userStoriesList;
};

export const getUserStoriesDb = async (targetUserId, viewerId) => {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const targetUser = await UserModel.findById(targetUserId).select(
    "name username profilePic gender accountType"
  );
  if (!targetUser) throw new ErrorHandler(404, "User not found");

  await assertCanView(viewerId, targetUser._id);

  const stories = await StoryModel.find({
    user: new ObjectId(targetUserId),
    createdAt: { $gte: cutoff },
  })
    .sort({ createdAt: 1 })
    .populate("user", "name username profilePic gender accountType")
    .populate("viewers.user", "name username profilePic gender")
    .populate("likes.user", "name username profilePic gender")
    .populate("replies.user", "name username profilePic gender");

  return stories.map((story) => serializeStory(story, viewerId));
};

export const markStoryViewedDb = async (storyId, viewerId) => {
  const story = await findVisibleStory(storyId, viewerId);

  const existingIndex = story.viewers.findIndex(
    (v) => (v.user?._id || v.user)?.toString() === viewerId.toString()
  );

  if (existingIndex !== -1) {
    story.viewers[existingIndex].viewedAt = new Date();
  } else {
    story.viewers.push({
      user: new ObjectId(viewerId),
      viewedAt: new Date(),
    });
  }

  await story.save();
  return serializeStory(story, viewerId);
};

export const toggleLikeStoryDb = async (storyId, userId) => {
  const story = await findVisibleStory(storyId, userId);

  if (!story.likes) story.likes = [];

  const existingIndex = story.likes.findIndex(
    (l) => (l.user?._id || l.user)?.toString() === userId.toString()
  );

  let isLiked = false;
  if (existingIndex !== -1) {
    story.likes.splice(existingIndex, 1);
    isLiked = false;
  } else {
    story.likes.push({
      user: new ObjectId(userId),
      createdAt: new Date(),
    });
    isLiked = true;
  }

  await story.save();
  return {
    isLiked,
    likesCount: story.likes.length,
    storyAuthorId: story.user.toString(),
  };
};

export const replyStoryDb = async (storyId, userId, text) => {
  const story = await findVisibleStory(storyId, userId);

  if (!story.replies) story.replies = [];

  const newReply = {
    user: new ObjectId(userId),
    text: text.trim(),
    createdAt: new Date(),
  };

  story.replies.push(newReply);
  await story.save();

  return {
    reply: newReply,
    storyAuthorId: story.user.toString(),
    storyMedia: story.media,
  };
};

export const deleteStoryDb = async (storyId, userId) => {
  const story = await StoryModel.findById(storyId);
  if (!story) throw new ErrorHandler(404, "Story not found");

  if (story.user.toString() !== userId.toString()) {
    throw new ErrorHandler(403, "You are not authorized to delete this story");
  }

  await StoryModel.findByIdAndDelete(storyId);
  return story;
};
