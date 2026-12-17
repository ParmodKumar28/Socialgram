import mongoose from "mongoose";
import { ErrorHandler } from "../../../utils/errorHandler.js";
import PostModel from "./posts.schema.js";
import UserModel from "../../user/model/user.schema.js";
import FollowerModel from "../../followers/model/follower.schema.js";
import { assertCanView } from "../../../utils/access.js";
import { deletePosts } from "../../../utils/cleanup.js";

const { ObjectId } = mongoose.Types;

const getBlockedPrivateUserIds = async (viewerId) => {
  const privateUsers = await UserModel.find({ accountType: "private" }).select("_id");
  const privateUserIds = privateUsers.map((u) => u._id.toString());

  if (privateUserIds.length === 0) return [];

  const allowedUserIds = new Set();
  if (viewerId) {
    allowedUserIds.add(viewerId.toString());
    const acceptedFollows = await FollowerModel.find({
      follower: new ObjectId(viewerId),
      status: "accepted",
    }).select("following");
    acceptedFollows.forEach((f) => {
      if (f.following) allowedUserIds.add(f.following.toString());
    });
  }

  return privateUserIds
    .filter((id) => !allowedUserIds.has(id))
    .map((id) => new ObjectId(id));
};

export const createPostDb = async (post, user) => {
  const newPost = await new PostModel(post).save();
  user.posts.push(newPost._id);
  await user.save();
  return newPost;
};

export const deletePostDb = async (postId, user) => {
  const post = await PostModel.findById(postId);
  if (!post) {
    throw new ErrorHandler(400, "No post found by this id!");
  }
  if (!post.user.equals(user._id)) {
    throw new ErrorHandler(400, "You are not allowed to delete this post!");
  }
  await deletePosts([post._id]);
  // Keeps the in-memory user in step with the database
  user.posts.pull(post._id);
  return post;
};

export const updatePostDb = async (postId, user, postData) => {
  const post = await PostModel.findById(postId);
  if (!post) {
    throw new ErrorHandler(400, "No post found by this id!");
  }
  if (!post.user.equals(user)) {
    throw new ErrorHandler(400, "You cannot update other's post!");
  }
  return await PostModel.findByIdAndUpdate(postId, postData, {
    runValidators: true,
    new: true,
  })
    .populate("user", "name username profilePic gender accountType")
    .populate({
      path: "tags",
      select: "name username profilePic gender",
      model: "User",
    })
    .populate({
      path: "likes",
      select: "user",
    })
    .populate({
      path: "comments",
      select: "user content likes replies",
      populate: {
        path: "user",
        select: "name username profilePic gender",
        model: "User",
      },
    });
};

export const getPostDb = async (postId, viewerId = null) => {
  const post = await PostModel.findById(postId)
    .populate("user", "name username profilePic gender accountType")
    .populate({
      path: "tags",
      select: "name username profilePic gender",
      model: "User",
    })
    .populate({
      path: "likes",
      select: "user",
      populate: {
        path: "user",
        select: "name username profilePic gender",
        model: "User",
      },
    })
    .populate({
      path: "comments",
      select: "user content likes replies",
      populate: {
        path: "user",
        select: "name username profilePic gender",
        model: "User",
      },
    });

  if (!post) {
    throw new ErrorHandler(404, "No post found by this id!");
  }

  await assertCanView(viewerId, post.user);

  return post;
};

export const getUserPostsDb = async (targetUserId, viewerId = null) => {
  const targetUser = await UserModel.findById(targetUserId).select("accountType");
  if (!targetUser) throw new ErrorHandler(404, "User not found");

  if (targetUser.accountType === "private") {
    const isSelf = viewerId && targetUserId.toString() === viewerId.toString();
    if (!isSelf) {
      const isFollowing = viewerId
        ? await FollowerModel.findOne({
            follower: new ObjectId(viewerId),
            following: new ObjectId(targetUserId),
            status: "accepted",
          })
        : null;
      if (!isFollowing) {
        return [];
      }
    }
  }

  return await PostModel.find({ user: targetUserId })
    .sort({ createdAt: -1 })
    .populate("user", "name username profilePic gender accountType")
    .populate({
      path: "tags",
      select: "name username profilePic gender",
      model: "User",
    })
    .populate({
      path: "likes",
      select: "user",
    })
    .populate({
      path: "comments",
      select: "user content likes replies",
      populate: {
        path: "user",
        select: "name username profilePic gender",
        model: "User",
      },
    });
};

export const getTaggedPostsDb = async (targetUserId, viewerId = null) => {
  const targetUser = await UserModel.findById(targetUserId).select("accountType");
  if (!targetUser) throw new ErrorHandler(404, "User not found");

  if (targetUser.accountType === "private") {
    const isSelf = viewerId && targetUserId.toString() === viewerId.toString();
    if (!isSelf) {
      const isFollowing = viewerId
        ? await FollowerModel.findOne({
            follower: new ObjectId(viewerId),
            following: new ObjectId(targetUserId),
            status: "accepted",
          })
        : null;
      if (!isFollowing) {
        return [];
      }
    }
  }

  const blockedPrivateUserIds = await getBlockedPrivateUserIds(viewerId);
  const query = { tags: targetUserId };
  if (blockedPrivateUserIds.length > 0) {
    query.user = { $nin: blockedPrivateUserIds };
  }

  return await PostModel.find(query)
    .sort({ createdAt: -1 })
    .populate("user", "name username profilePic gender accountType")
    .populate({
      path: "tags",
      select: "name username profilePic gender",
      model: "User",
    })
    .populate({
      path: "likes",
      select: "user",
    })
    .populate({
      path: "comments",
      select: "user content likes replies",
      populate: {
        path: "user",
        select: "name username profilePic gender",
        model: "User",
      },
    });
};

export const getAllPostsDb = async (viewerId = null) => {
  const blockedPrivateUserIds = await getBlockedPrivateUserIds(viewerId);
  const query = blockedPrivateUserIds.length > 0 ? { user: { $nin: blockedPrivateUserIds } } : {};

  return await PostModel.find(query)
    .sort({ createdAt: -1 })
    .populate("user", "name username profilePic gender accountType")
    .populate({
      path: "tags",
      select: "name username profilePic gender",
      model: "User",
    })
    .populate({
      path: "likes",
      select: "user",
      populate: {
        path: "user",
        select: "name username profilePic gender",
        model: "User",
      },
    })
    .populate({
      path: "comments",
      select: "user content likes replies",
      populate: {
        path: "user",
        select: "name username profilePic gender",
        model: "User",
      },
    });
};

export const toggleSavePostDb = async (postId, userId) => {
  const user = await UserModel.findById(userId);
  if (!user) throw new ErrorHandler(404, "User not found");
  const post = await PostModel.findById(postId).select("user");
  if (!post) throw new ErrorHandler(404, "No post found by this id!");
  if (!user.savedPosts) user.savedPosts = [];

  const strPostId = postId.toString();
  const isSaved = user.savedPosts.some((id) => id.toString() === strPostId);

  if (isSaved) {
    user.savedPosts = user.savedPosts.filter((id) => id.toString() !== strPostId);
  } else {
    await assertCanView(userId, post.user);
    user.savedPosts.push(post._id);
  }
  await user.save();
  return { isSaved: !isSaved, savedPosts: user.savedPosts };
};

export const getSavedPostsDb = async (userId) => {
  const user = await UserModel.findById(userId).populate({
    path: "savedPosts",
    populate: [
      { path: "user", select: "name username profilePic" },
      { path: "likes", select: "user" },
      { path: "comments", select: "user content likes" },
    ],
  });
  if (!user) throw new ErrorHandler(404, "User not found");
  // Hide saved posts whose author has since become private
  const blocked = new Set((await getBlockedPrivateUserIds(userId)).map(String));
  return user.savedPosts.filter((post) => !blocked.has(String(post.user?._id)));
};

export const getReelsDb = async (viewerId = null) => {
  const blockedPrivateUserIds = await getBlockedPrivateUserIds(viewerId);
  const query = {
    $or: [
      { mediaType: "video" },
      { media: { $regex: /\.(mp4|webm|mov|ogg|m4v)(\?.*)?$/i } },
    ],
  };
  if (blockedPrivateUserIds.length > 0) {
    query.user = { $nin: blockedPrivateUserIds };
  }

  return await PostModel.find(query)
    .sort({ createdAt: -1 })
    .populate("user", "name username profilePic gender accountType")
    .populate({
      path: "tags",
      select: "name username profilePic gender",
      model: "User",
    })
    .populate({
      path: "likes",
      select: "user",
      populate: {
        path: "user",
        select: "name username profilePic gender",
        model: "User",
      },
    })
    .populate({
      path: "comments",
      select: "user content likes replies createdAt",
      populate: {
        path: "user",
        select: "name username profilePic gender",
        model: "User",
      },
    });
};
