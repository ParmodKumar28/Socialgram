import mongoose from "mongoose";
import { ErrorHandler } from "../../../utils/errorHandler.js";
import UserModel from "../../user/model/user.schema.js";
import FollowerModel from "./follower.schema.js";
import PostModel from "../../posts/model/posts.schema.js";
import LikeModel from "../../likes/model/likes.schema.js";
import CommentModel from "../../comments/model/comment.schema.js";
import StoryModel from "../../stories/model/story.schema.js";

const { ObjectId } = mongoose.Types;

export const toggleSendRequestDb = async (user, following) => {
  if (following.toString() === user._id.toString()) {
    throw new ErrorHandler(400, "User cannot follow itself!");
  }

  const targetUser = await UserModel.findById(following);
  if (!targetUser) {
    throw new ErrorHandler(404, "No user found by this id!");
  }

  const currentUser = await UserModel.findById(user._id);

  const existingFollow = await FollowerModel.findOne({
    follower: user._id,
    following: following,
  });

  const isAcceptedInModel = existingFollow && existingFollow.status === "accepted";
  const isPendingInModel = existingFollow && existingFollow.status === "pending";
  const isInFollowersArray = targetUser.followers && targetUser.followers.some(
    (f) => f.toString() === user._id.toString()
  );

  if (isAcceptedInModel || isInFollowersArray) {
    await FollowerModel.deleteMany({
      follower: user._id,
      following: following,
    });

    targetUser.followers = (targetUser.followers || []).filter(
      (f) => f.toString() !== user._id.toString()
    );
    if (currentUser) {
      currentUser.following = (currentUser.following || []).filter(
        (f) => f.toString() !== following.toString()
      );
      await currentUser.save();
    }
    targetUser.requests = (targetUser.requests || []).filter(
      (r) => r.toString() !== user._id.toString()
    );
    await targetUser.save();

    return {
      status: "not-following",
      isFollowing: false,
      isPending: false,
      msg: "Unfollowed successfully!",
    };
  }

  if (isPendingInModel || (targetUser.requests && targetUser.requests.some((r) => r.toString() === user._id.toString()))) {
    await FollowerModel.deleteMany({
      follower: user._id,
      following: following,
    });

    targetUser.requests = (targetUser.requests || []).filter(
      (r) => r.toString() !== user._id.toString()
    );
    await targetUser.save();

    return {
      status: "not-following",
      isFollowing: false,
      isPending: false,
      msg: "Follow request cancelled!",
    };
  }

  if (targetUser.accountType === "private") {
    const sendRequest = new FollowerModel({
      follower: user._id,
      following: following,
      status: "pending",
    });
    await sendRequest.save();

    if (!targetUser.requests) targetUser.requests = [];
    if (!targetUser.requests.some((r) => r.toString() === user._id.toString())) {
      targetUser.requests.push(user._id);
      await targetUser.save();
    }

    return {
      status: "pending",
      isFollowing: false,
      isPending: true,
      msg: "Follow request sent!",
    };
  } else {
    const sendRequest = new FollowerModel({
      follower: user._id,
      following: following,
      status: "accepted",
    });
    await sendRequest.save();

    if (!targetUser.followers) targetUser.followers = [];
    if (!targetUser.followers.some((f) => f.toString() === user._id.toString())) {
      targetUser.followers.push(user._id);
      await targetUser.save();
    }

    if (currentUser) {
      if (!currentUser.following) currentUser.following = [];
      if (!currentUser.following.some((f) => f.toString() === following.toString())) {
        currentUser.following.push(following);
        await currentUser.save();
      }
    }

    return {
      status: "accepted",
      isFollowing: true,
      isPending: false,
      msg: "Followed successfully!",
    };
  }
};

export const acceptRequestDb = async (user, follower) => {
  const followerUser = await UserModel.findById(follower);
  if (!followerUser) {
    throw new ErrorHandler(400, "No user found by this id!");
  }

  const updatedFollower = await FollowerModel.findOneAndUpdate(
    {
      follower: follower,
      following: user._id,
      status: "pending",
    },
    { $set: { status: "accepted", isApprovedRequest: true } },
    { new: true }
  );

  if (!updatedFollower) {
    throw new ErrorHandler(
      400,
      "No pending request found for this user and follower."
    );
  }

  if (!user.followers.some((f) => f.toString() === follower.toString())) {
    user.followers.push(follower);
  }
  user.requests = user.requests.filter(
    (r) => r.toString() !== follower.toString()
  );
  await user.save();

  if (!followerUser.following.some((f) => f.toString() === user._id.toString())) {
    followerUser.following.push(user._id);
    await followerUser.save();
  }

  return "Request accepted!";
};

export const rejectRequestDb = async (user, follower) => {
  const followerUser = await UserModel.findById(follower);
  if (!followerUser) {
    throw new ErrorHandler(400, "No user found by this id!");
  }

  const rejectedRequest = await FollowerModel.findOneAndDelete({
    follower: follower,
    following: user._id,
    status: "pending",
  });

  if (!rejectedRequest) {
    throw new ErrorHandler(400, "No request found by this follower id!");
  }

  user.requests = user.requests.filter(
    (r) => r.toString() !== follower.toString()
  );
  await user.save();

  return "Request rejected!";
};

export const unfollowDb = async (user, following) => {
  const followingUser = await UserModel.findById(following);
  if (!followingUser) {
    throw new ErrorHandler(400, "No user found by this id!");
  }

  await FollowerModel.findOneAndDelete({
    follower: user._id,
    following: following,
  });

  user.following = user.following.filter(
    (f) => f.toString() !== following.toString()
  );
  await user.save();

  followingUser.followers = followingUser.followers.filter(
    (f) => f.toString() !== user._id.toString()
  );
  await followingUser.save();

  return "User unfollowed!";
};

export const removeFollowerDb = async (user, follower) => {
  const followerUser = await UserModel.findById(follower);
  if (!followerUser) {
    throw new ErrorHandler(400, "No user found by this id!");
  }

  await FollowerModel.findOneAndDelete({
    follower: follower,
    following: user._id,
    status: "accepted",
  });

  user.followers = user.followers.filter(
    (f) => f.toString() !== follower.toString()
  );
  await user.save();

  followerUser.following = followerUser.following.filter(
    (f) => f.toString() !== user._id.toString()
  );
  await followerUser.save();

  return "Follower removed!";
};

export const getRequestsDb = async (userId) => {
  const requests = await FollowerModel.find({
    following: userId,
    status: "pending",
  })
    .select("follower createdAt status")
    .populate("follower", "name username profilePic");
  return requests || [];
};

export const getFollowersDb = async (userId) => {
  const followers = await FollowerModel.find({
    following: userId,
    status: "accepted",
  })
    .select("follower createdAt")
    .populate({
      path: "follower",
      select: "profilePic username name",
    });
  return followers || [];
};

export const getfollowingDb = async (userId) => {
  const following = await FollowerModel.find({
    follower: userId,
    status: "accepted",
  })
    .select("following createdAt")
    .populate({
      path: "following",
      select: "profilePic username name",
    });
  return following || [];
};

export const getFollowStatusDb = async (userId, followingId) => {
  const followStatus = await FollowerModel.findOne({
    follower: userId,
    following: followingId,
  }).select("status");

  if (!followStatus) {
    return "not-following";
  }
  return followStatus;
};

export const getActivityDb = async (userId) => {
  const userObjectId = new ObjectId(userId);

  const taggedPosts = await PostModel.find({
    tags: userObjectId,
    user: { $ne: userObjectId },
  })
    .select("_id user media mediaType caption createdAt")
    .populate("user", "name username profilePic gender")
    .sort({ createdAt: -1 })
    .limit(15);

  const myPosts = await PostModel.find({ user: userObjectId })
    .select("_id user media mediaType caption createdAt")
    .populate("user", "name username profilePic gender");
  const myPostIds = myPosts.map((p) => p._id);
  const postMap = new Map();
  myPosts.forEach((p) => postMap.set(p._id.toString(), p));

  let postLikes = [];
  if (myPostIds.length > 0) {
    postLikes = await LikeModel.find({
      likeable: { $in: myPostIds },
      on_model: "Post",
      user: { $ne: userObjectId },
    })
      .select("_id user likeable createdAt")
      .populate("user", "name username profilePic gender")
      .sort({ createdAt: -1 })
      .limit(15);
  }

  let postComments = [];
  if (myPostIds.length > 0) {
    postComments = await CommentModel.find({
      post: { $in: myPostIds },
      user: { $ne: userObjectId },
    })
      .select("_id user post content createdAt")
      .populate("user", "name username profilePic gender")
      .sort({ createdAt: -1 })
      .limit(15);
  }

  const myComments = await CommentModel.find({ user: userObjectId })
    .select("_id post content createdAt");
  const myCommentIds = myComments.map((c) => c._id);
  const myCommentMap = new Map();
  myComments.forEach((c) => myCommentMap.set(c._id.toString(), c));

  let commentReplies = [];
  if (myCommentIds.length > 0) {
    commentReplies = await CommentModel.find({
      parentComment: { $in: myCommentIds },
      user: { $ne: userObjectId },
    })
      .select("_id user post parentComment content createdAt")
      .populate("user", "name username profilePic gender")
      .populate("post", "_id media mediaType caption user createdAt")
      .sort({ createdAt: -1 })
      .limit(15);
  }

  let commentLikes = [];
  if (myCommentIds.length > 0) {
    commentLikes = await LikeModel.find({
      likeable: { $in: myCommentIds },
      on_model: "Comment",
      user: { $ne: userObjectId },
    })
      .select("_id user likeable createdAt")
      .populate("user", "name username profilePic gender")
      .sort({ createdAt: -1 })
      .limit(15);
  }

  const acceptedRequests = await FollowerModel.find({
    follower: userObjectId,
    status: "accepted",
    isApprovedRequest: true,
  })
    .select("following createdAt updatedAt")
    .populate("following", "name username profilePic gender")
    .sort({ updatedAt: -1 })
    .limit(15);

  const newFollowers = await FollowerModel.find({
    following: userObjectId,
    status: "accepted",
  })
    .select("follower createdAt updatedAt")
    .populate("follower", "name username profilePic gender")
    .sort({ createdAt: -1 })
    .limit(15);

  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const myStories = await StoryModel.find({
    user: userObjectId,
    createdAt: { $gte: cutoff },
  })
    .select("_id media mediaType likes replies createdAt")
    .populate("likes.user", "name username profilePic gender")
    .populate("replies.user", "name username profilePic gender");

  const storyLikes = [];
  const storyReplies = [];

  myStories.forEach((story) => {
    (story.likes || []).forEach((like) => {
      if (
        like.user &&
        (like.user._id || like.user).toString() !== userObjectId.toString()
      ) {
        storyLikes.push({
          _id: `story_like_${story._id}_${like.user._id || like.user}`,
          user: like.user,
          type: "liked_story",
          text: "liked your story.",
          story: { _id: story._id, media: story.media, mediaType: story.mediaType },
          createdAt: like.createdAt || story.createdAt,
        });
      }
    });

    (story.replies || []).forEach((reply) => {
      if (
        reply.user &&
        (reply.user._id || reply.user).toString() !== userObjectId.toString()
      ) {
        storyReplies.push({
          _id: `story_reply_${story._id}_${reply._id || reply.createdAt}`,
          user: reply.user,
          type: "replied_story",
          text: `replied to your story: "${reply.text?.slice(0, 35)}${
            (reply.text?.length || 0) > 35 ? "..." : ""
          }"`,
          story: { _id: story._id, media: story.media, mediaType: story.mediaType },
          createdAt: reply.createdAt || story.createdAt,
        });
      }
    });
  });

  const activities = [
    ...storyLikes,
    ...storyReplies,
    ...taggedPosts.map((item) => ({
      _id: `tag_${item._id}`,
      user: item.user,
      type: "tagged_post",
      text: "tagged you in a post.",
      post: {
        _id: item._id,
        media: item.media,
        mediaType: item.mediaType,
        caption: item.caption,
        user: item.user,
        createdAt: item.createdAt,
      },
      createdAt: item.createdAt,
    })),
    ...postLikes.map((item) => {
      const post = postMap.get(item.likeable?.toString());
      return {
        _id: `like_${item._id}`,
        user: item.user,
        type: "liked_post",
        text: "liked your post.",
        post: post
          ? {
              _id: post._id,
              media: post.media,
              mediaType: post.mediaType,
              caption: post.caption,
              user: post.user,
              createdAt: post.createdAt,
            }
          : null,
        createdAt: item.createdAt,
      };
    }),
    ...postComments.map((item) => {
      const post = postMap.get(item.post?.toString());
      return {
        _id: `comment_${item._id}`,
        user: item.user,
        type: "commented_post",
        text: `commented: "${item.content?.slice(0, 35)}${
          (item.content?.length || 0) > 35 ? "..." : ""
        }"`,
        post: post
          ? {
              _id: post._id,
              media: post.media,
              mediaType: post.mediaType,
              caption: post.caption,
              user: post.user,
              createdAt: post.createdAt,
            }
          : null,
        createdAt: item.createdAt,
      };
    }),
    ...commentReplies.map((item) => ({
      _id: `reply_${item._id}`,
      user: item.user,
      type: "reply_comment",
      text: `replied to your comment: "${item.content?.slice(0, 35)}${
        (item.content?.length || 0) > 35 ? "..." : ""
      }"`,
      post: item.post
        ? {
            _id: item.post._id,
            media: item.post.media,
            mediaType: item.post.mediaType,
            caption: item.post.caption,
            user: item.post.user,
            createdAt: item.post.createdAt,
          }
        : null,
      createdAt: item.createdAt,
    })),
    ...commentLikes.map((item) => {
      const comm = myCommentMap.get(item.likeable?.toString());
      const post = comm?.post ? postMap.get(comm.post.toString()) : null;
      return {
        _id: `comment_like_${item._id}`,
        user: item.user,
        type: "liked_comment",
        text: `liked your comment${
          comm?.content
            ? `: "${comm.content.slice(0, 30)}${comm.content.length > 30 ? "..." : ""}"`
            : "."
        }`,
        post: post
          ? {
              _id: post._id,
              media: post.media,
              mediaType: post.mediaType,
              caption: post.caption,
              user: post.user,
              createdAt: post.createdAt,
            }
          : null,
        createdAt: item.createdAt,
      };
    }),
    ...acceptedRequests.map((item) => ({
      _id: `accept_${item._id}`,
      user: item.following,
      type: "accepted_request",
      text: "accepted your follow request.",
      createdAt: item.updatedAt || item.createdAt,
    })),
    ...newFollowers.map((item) => ({
      _id: `follow_${item._id}`,
      user: item.follower,
      type: "new_follower",
      text: "started following you.",
      createdAt: item.createdAt,
    })),
  ].filter((item) => item.user && (item.user._id || item.user.id));

  activities.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return activities.slice(0, 35);
};
