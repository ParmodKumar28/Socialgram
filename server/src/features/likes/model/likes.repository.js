import mongoose from "mongoose";
import PostModel from "../../posts/model/posts.schema.js";
import LikeModel from "./likes.schema.js";
import { ErrorHandler } from "../../../utils/errorHandler.js";
import CommentModel from "../../comments/model/comment.schema.js";
import { assertCanView } from "../../../utils/access.js";

const { ObjectId } = mongoose.Types;

// Loads the post or comment and checks the user is allowed to see the post it belongs to
const findLikeable = async (id, type, userId) => {
  const Model = type === "Post" ? PostModel : CommentModel;
  const likeable = await Model.findById(id);
  if (!likeable) {
    throw new ErrorHandler(400, `No ${type.toLowerCase()} found with this ID`);
  }

  const post = type === "Post" ? likeable : await PostModel.findById(likeable.post);
  await assertCanView(userId, post?.user);
  return likeable;
};

export const getLikesDb = async (id, type, userId) => {
  await findLikeable(id, type, userId);

  const likes = await LikeModel.find({
    likeable: new ObjectId(id),
    on_model: type,
  }).populate({ path: "user", select: "name username profilePic gender _id" });

  return likes || [];
};

export const toggleLikeDb = async (userId, likeableId, type) => {
  const likeable = await findLikeable(likeableId, type, userId);

  const existingLike = await LikeModel.findOne({
    user: userId,
    likeable: likeableId,
    on_model: type,
  });

  if (existingLike) {
    await LikeModel.findByIdAndDelete(existingLike._id);
    const index = likeable.likes.indexOf(existingLike._id);
    if (index !== -1) {
      likeable.likes.splice(index, 1);
      await likeable.save();
    }
    return { message: "Like removed" };
  } else {
    const newLike = new LikeModel({
      user: new ObjectId(userId),
      likeable: new ObjectId(likeableId),
      on_model: type,
    });

    const liked = await newLike.save();
    if (liked) {
      if (!likeable.likes) likeable.likes = [];
      likeable.likes.push(newLike._id);
      await likeable.save();
      return { message: "Like added" };
    }
  }
};
