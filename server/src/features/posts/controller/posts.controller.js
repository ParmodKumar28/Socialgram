import { ErrorHandler } from "../../../utils/errorHandler.js";
import { uploadMedia } from "../../../utils/imagekit.js";
import { notifyUser } from "../../../utils/notify.js";
import { parseTags, pick } from "../../../utils/request.js";
import {
  createPostDb,
  deletePostDb,
  getAllPostsDb,
  getPostDb,
  getTaggedPostsDb,
  getUserPostsDb,
  updatePostDb,
  toggleSavePostDb,
  getSavedPostsDb,
  getReelsDb,
} from "../model/posts.repository.js";

const EDITABLE_FIELDS = ["caption", "location", "tags"];

const notifyTaggedUsers = (post, author) => {
  (post.tags || []).forEach((tag) => {
    const taggedId = (tag?._id || tag)?.toString();
    if (taggedId && taggedId !== author._id.toString()) {
      notifyUser(taggedId, author, {
        type: "tag",
        postId: post._id,
        message: `${author.username} tagged you in a post.`,
      });
    }
  });
};

export const createPost = async (req, res, next) => {
  try {
    const postData = pick(req.body, EDITABLE_FIELDS);

    if (!postData.caption && !postData.location && !req.file) {
      return next(
        new ErrorHandler(400, "Please add post data to create a new post!")
      );
    }

    postData.user = req.user._id;
    if (postData.tags) postData.tags = parseTags(postData.tags);
    if (req.file) postData.media = await uploadMedia(req.file);

    const newPost = await createPostDb(postData, req.user);

    if (!newPost) {
      return next(
        new ErrorHandler(400, "Post not created, something went wrong!")
      );
    }

    notifyTaggedUsers(newPost, req.user);

    res.status(201).json({
      success: true,
      msg: "Post created!",
      newPost: newPost,
    });
  } catch (error) {
    return next(error);
  }
};

export const deletePost = async (req, res, next) => {
  try {
    const postId = req.params.postId;
    if (!postId) {
      return next(new ErrorHandler(400, "Please, enter post id in params!"));
    }
    const deletedPost = await deletePostDb(postId, req.user);
    if (!deletedPost) {
      return next(
        new ErrorHandler(400, "Post not deleted something went wrong!")
      );
    }

    return res.status(200).json({
      success: true,
      msg: "Post deleted!",
      deletedPost: deletedPost,
    });
  } catch (error) {
    return next(error);
  }
};

export const updatePost = async (req, res, next) => {
  try {
    const postId = req.params.postId;
    if (!postId) {
      return next(new ErrorHandler(400, "Enter postId in the params!"));
    }
    const postData = pick(req.body, EDITABLE_FIELDS);
    if (Object.keys(postData).length === 0) {
      return next(new ErrorHandler(400, "Provide fields you want to update!"));
    }
    if (postData.tags) postData.tags = parseTags(postData.tags);

    const updatedPost = await updatePostDb(postId, req.user._id, postData);
    if (!updatedPost) {
      return next(
        new ErrorHandler(400, "Post not updated something went wrong!")
      );
    }

    notifyTaggedUsers(updatedPost, req.user);

    return res.status(200).json({
      success: true,
      msg: "Post updated!",
      updatedPost: updatedPost,
    });
  } catch (error) {
    return next(error);
  }
};

export const getPost = async (req, res, next) => {
  try {
    const postId = req.params.postId;
    const viewerId = req.user?._id;
    if (!postId) {
      return next(new ErrorHandler(400, "Enter postId in the params!"));
    }
    const post = await getPostDb(postId, viewerId);
    if (!post) {
      return next(new ErrorHandler(400, "No post found by this id!"));
    }
    return res.status(200).json({
      success: true,
      msg: "Post found by id!",
      post: post,
    });
  } catch (error) {
    return next(error);
  }
};

export const getUserPosts = async (req, res, next) => {
  try {
    const userId = req.params.userId;
    const viewerId = req.user?._id;
    if (!userId) {
      return next(new ErrorHandler(400, "Enter userId in the params!"));
    }
    const posts = await getUserPostsDb(userId, viewerId);
    return res.status(200).json({
      success: true,
      msg: "Posts found successfully!",
      posts: posts || [],
    });
  } catch (error) {
    return next(error);
  }
};

export const getTaggedPosts = async (req, res, next) => {
  try {
    const userId = req.params.userId;
    const viewerId = req.user?._id;
    if (!userId) {
      return next(new ErrorHandler(400, "Enter userId in the params!"));
    }
    const posts = await getTaggedPostsDb(userId, viewerId);
    return res.status(200).json({
      success: true,
      msg: "Tagged posts found successfully!",
      posts: posts || [],
    });
  } catch (error) {
    return next(error);
  }
};

export const getAllPosts = async (req, res, next) => {
  try {
    const viewerId = req.user?._id;
    const posts = await getAllPostsDb(viewerId);
    return res.status(200).json({
      success: true,
      msg: "Posts found successfully!",
      posts: posts || [],
    });
  } catch (error) {
    return next(error);
  }
};

export const toggleSavePost = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { postId } = req.params;
    if (!postId) {
      return next(new ErrorHandler(400, "Enter postId in params!"));
    }
    const result = await toggleSavePostDb(postId, userId);
    return res.status(200).json({
      success: true,
      msg: result.isSaved ? "Post saved!" : "Post removed from saved!",
      isSaved: result.isSaved,
      savedPosts: result.savedPosts,
    });
  } catch (error) {
    return next(error);
  }
};

export const getSavedPosts = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const savedPosts = await getSavedPostsDb(userId);
    return res.status(200).json({
      success: true,
      savedPosts: savedPosts || [],
    });
  } catch (error) {
    return next(error);
  }
};

export const getReels = async (req, res, next) => {
  try {
    const viewerId = req.user?._id;
    const reels = await getReelsDb(viewerId);
    return res.status(200).json({
      success: true,
      reels: reels || [],
    });
  } catch (error) {
    return next(error);
  }
};
