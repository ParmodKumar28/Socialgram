import mongoose from "mongoose";
import { ErrorHandler } from "../../../utils/errorHandler.js";
import PostModel from "../../posts/model/posts.schema.js";
import CommentModel from "./comment.schema.js";
import { assertCanView } from "../../../utils/access.js";
import { deleteComments } from "../../../utils/cleanup.js";

const { ObjectId } = mongoose.Types;

export const addCommentDb = async (postId, userId, comment, parentCommentId = null) => {
  const post = await PostModel.findById(postId);
  if (!post) {
    throw new ErrorHandler(400, "No post found by this id to add comment!");
  }
  await assertCanView(userId, post.user);

  let parentComment = null;
  if (parentCommentId) {
    parentComment = await CommentModel.findOne({ _id: parentCommentId, post: postId });
    if (!parentComment) {
      throw new ErrorHandler(400, "Parent comment not found on this post!");
    }
  }

  const newComment = new CommentModel({
    user: new ObjectId(userId),
    post: new ObjectId(postId),
    content: comment,
    parentComment: parentComment ? new ObjectId(parentComment._id) : null,
  });

  await newComment.save();

  if (parentComment) {
    if (!parentComment.replies) parentComment.replies = [];
    parentComment.replies.push(newComment._id);
    await parentComment.save();
  } else {
    post.comments.push(new ObjectId(newComment._id));
    await post.save();
  }

  await newComment.populate([
    { path: "user", select: "name username profilePic gender _id" },
    { path: "likes" },
  ]);
  return newComment;
};

export const removeCommentDb = async (commentId, user) => {
  const comment = await CommentModel.findById(commentId);
  if (!comment) {
    throw new ErrorHandler(400, "No comment found by this id!");
  }
  if (!comment.user.equals(user)) {
    throw new ErrorHandler(400, "You cannot delete other's comment!");
  }

  await deleteComments([comment._id]);
  return comment;
};

export const updateCommentDb = async (commentId, user, updatedComment) => {
  const comment = await CommentModel.findById(commentId);
  if (!comment) {
    throw new ErrorHandler(400, "No comment found by this id!");
  }
  if (!comment.user.equals(user)) {
    throw new ErrorHandler(400, "You cannot update other's comment!");
  }
  return await CommentModel.findByIdAndUpdate(
    commentId,
    { content: updatedComment },
    {
      runValidators: true,
      new: true,
    }
  );
};

export const getCommentsDb = async (postId, viewerId) => {
  const post = await PostModel.findById(postId);
  if (!post) {
    throw new ErrorHandler(400, "No post found by this id to get comments!");
  }
  await assertCanView(viewerId, post.user);
  const comments = await CommentModel.find({
    post: new ObjectId(postId),
    parentComment: null, // Only fetch root comments; replies are nested
  })
    .populate("user", "name username profilePic gender _id")
    .populate("likes")
    .populate({
      path: "replies",
      populate: [
        { path: "user", select: "name username profilePic gender _id" },
        { path: "likes" },
      ],
    })
    .sort({ createdAt: 1 });
  return comments;
};
