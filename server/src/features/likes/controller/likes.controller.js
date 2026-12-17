import { ErrorHandler } from "../../../utils/errorHandler.js";
import { getLikesDb, toggleLikeDb } from "../model/likes.repository.js";
import PostModel from "../../posts/model/posts.schema.js";
import CommentModel from "../../comments/model/comment.schema.js";
import { notifyUser, truncate } from "../../../utils/notify.js";

export const getLikes = async (req, res, next) => {
  try {
    const id = req.params.id;
    const type = req.query.type;
    if (type != "Post" && type != "Comment") {
      return next(
        new ErrorHandler(
          400,
          "Enter a valid type ie 'Post' or 'Comment' in body!"
        )
      );
    }
    if (!id) {
      return next(
        new ErrorHandler(400, "Enter id of post or comment in params!")
      );
    }

    const likes = await getLikesDb(id, type, req.user._id);
    if (!likes) {
      return next(
        new ErrorHandler(400, "Likes not received something went wrong!")
      );
    }
    return res.status(200).json({
      success: true,
      likes: likes,
      msg: "Likes retrieved!",
    });
  } catch (error) {
    return next(error);
  }
};

export const toggleLike = async (req, res, next) => {
  try {
    const { user } = req;
    const userId = user._id;
    const id = req.params.id;
    const type = req.query.type;
    if (!userId) {
      return next(new ErrorHandler(400, "Enter userId or Login!"));
    }
    if (type != "Post" && type != "Comment") {
      return next(
        new ErrorHandler(
          400,
          "Enter a valid type ie 'Post' or 'Comment' in query!"
        )
      );
    }
    if (!id) {
      return next(
        new ErrorHandler(400, "Enter id of post or comment in params!")
      );
    }
    const response = await toggleLikeDb(userId, id, type);
    if (!response) {
      return next(
        new ErrorHandler(400, "Like not toggled something went wrong!")
      );
    }

    if (response.message === "Like added") {
      try {
        const Model = type === "Post" ? PostModel : CommentModel;
        const target = await Model.findById(id);
        if (target?.user && target.user.toString() !== userId.toString()) {
          notifyUser(
            target.user,
            user,
            type === "Post"
              ? { type: "like", message: `${user.username} liked your post.`, postId: id }
              : {
                  type: "liked_comment",
                  message: `${user.username} liked your comment: "${truncate(target.content)}"`,
                  commentId: id,
                  postId: target.post?.toString(),
                }
          );
        }
      } catch (e) {
        console.error("Failed to emit like notification:", e);
      }
    }

    return res.status(200).json({
      success: true,
      msg: response.message,
    });
  } catch (error) {
    return next(error);
  }
};
