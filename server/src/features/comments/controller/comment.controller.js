import { ErrorHandler } from "../../../utils/errorHandler.js";
import {
  addCommentDb,
  getCommentsDb,
  removeCommentDb,
  updateCommentDb,
} from "../model/comment.repository.js";
import PostModel from "../../posts/model/posts.schema.js";
import CommentModel from "../model/comment.schema.js";
import { notifyUser, truncate } from "../../../utils/notify.js";
import { isNonEmptyString } from "../../../utils/request.js";

export const addComment = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { postId } = req.params;
    const { comment, parentCommentId } = req.body;
    if (!userId) {
      return next(
        new ErrorHandler(
          400,
          "Please login! userId not received in request here!"
        )
      );
    }
    if (!postId) {
      return next(
        new ErrorHandler(400, "Enter postId in params to add comment!")
      );
    }
    if (!isNonEmptyString(comment)) {
      return next(
        new ErrorHandler(400, "Enter comment in req body comment not received!")
      );
    }
    const newComment = await addCommentDb(postId, userId, comment, parentCommentId);
    if (!newComment) {
      return next(
        new ErrorHandler(400, "Comment not added something went wrong!")
      );
    }

    try {
      const post = await PostModel.findById(postId);
      let parentAuthorId = null;

      if (parentCommentId) {
        const parentComment = await CommentModel.findById(parentCommentId);
        parentAuthorId = parentComment?.user?.toString();
        if (parentAuthorId && parentAuthorId !== userId.toString()) {
          notifyUser(parentAuthorId, req.user, {
            type: "reply_comment",
            message: `${req.user.username} replied to your comment: "${truncate(comment)}"`,
            postId,
            commentId: newComment._id,
            parentCommentId,
          });
        }
      }

      const postAuthorId = post?.user?.toString();
      if (postAuthorId && postAuthorId !== userId.toString() && postAuthorId !== parentAuthorId) {
        notifyUser(postAuthorId, req.user, {
          type: "comment",
          message: `${req.user.username} commented on your post: "${truncate(comment)}"`,
          postId,
          commentId: newComment._id,
        });
      }
    } catch (e) {
      console.error("Failed to emit comment notification:", e);
    }

    return res.status(201).json({
      success: true,
      msg: "Comment added!",
      comment: newComment,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateComment = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { commentId } = req.params;
    const { comment } = req.body;
    if (!userId) {
      return next(
        new ErrorHandler(
          400,
          "Please login! userId not received in request here!"
        )
      );
    }
    if (!commentId) {
      return next(new ErrorHandler(400, "Please enter commentId in params!"));
    }
    if (!isNonEmptyString(comment)) {
      return next(
        new ErrorHandler(400, "Enter comment in req body comment not received!")
      );
    }
    const updatedComment = await updateCommentDb(commentId, userId, comment);
    if (!updatedComment) {
      return next(
        new ErrorHandler(400, "Comment not updated something went wrong!")
      );
    }
    return res.status(200).json({
      success: true,
      msg: "Comment updated!",
      comment: updatedComment,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteComment = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { commentId } = req.params;
    if (!userId) {
      return next(
        new ErrorHandler(
          400,
          "Please login! userId not received in request here!"
        )
      );
    }
    if (!commentId) {
      return next(new ErrorHandler(400, "Please enter commentId in params!"));
    }
    const deletedComment = await removeCommentDb(commentId, userId);
    if (!deletedComment) {
      return next(
        new ErrorHandler(400, "Comment not deleted something went wrong!")
      );
    }
    return res.status(200).json({
      success: true,
      msg: "Comment deleted!",
    });
  } catch (error) {
    return next(error);
  }
};

export const getComments = async (req, res, next) => {
  try {
    const { postId } = req.params;
    if (!postId) {
      return next(
        new ErrorHandler(400, "Enter postId in params to add comment!")
      );
    }
    const comments = await getCommentsDb(postId, req.user._id);
    res.status(200).json({
      success: true,
      msg: "Comment's retrieved",
      comments: comments,
    });
  } catch (error) {
    return next(error);
  }
};
