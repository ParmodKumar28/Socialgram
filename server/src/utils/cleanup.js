import PostModel from "../features/posts/model/posts.schema.js";
import CommentModel from "../features/comments/model/comment.schema.js";
import LikeModel from "../features/likes/model/likes.schema.js";
import UserModel from "../features/user/model/user.schema.js";
import FollowerModel from "../features/followers/model/follower.schema.js";
import StoryModel from "../features/stories/model/story.schema.js";
import { ConversationModel, MessageModel } from "../features/chat/model/chat.schema.js";

const idsOf = async (Model, filter) => (await Model.find(filter).select("_id")).map((doc) => doc._id);

// Removes comments with all their nested replies and likes, and every reference to them
export const deleteComments = async (commentIds) => {
  const ids = [...commentIds];
  let parents = ids;
  while (parents.length) {
    parents = await idsOf(CommentModel, { parentComment: { $in: parents }, _id: { $nin: ids } });
    ids.push(...parents);
  }
  if (!ids.length) return;

  await LikeModel.deleteMany({ on_model: "Comment", likeable: { $in: ids } });
  await PostModel.updateMany({ comments: { $in: ids } }, { $pull: { comments: { $in: ids } } });
  await CommentModel.updateMany({ replies: { $in: ids } }, { $pull: { replies: { $in: ids } } });
  await CommentModel.deleteMany({ _id: { $in: ids } });
};

export const deletePosts = async (postIds) => {
  if (!postIds.length) return;

  await deleteComments(await idsOf(CommentModel, { post: { $in: postIds } }));
  await LikeModel.deleteMany({ on_model: "Post", likeable: { $in: postIds } });
  await UserModel.updateMany(
    { $or: [{ posts: { $in: postIds } }, { savedPosts: { $in: postIds } }] },
    { $pull: { posts: { $in: postIds }, savedPosts: { $in: postIds } } }
  );
  await PostModel.deleteMany({ _id: { $in: postIds } });
};

// Removes everything a user created or appears in. The user document is deleted
// last by the caller, so a failed cleanup can simply be retried.
export const deleteUserContent = async (userId) => {
  await deletePosts(await idsOf(PostModel, { user: userId }));
  await deleteComments(await idsOf(CommentModel, { user: userId }));

  const likeIds = await idsOf(LikeModel, { user: userId });
  await PostModel.updateMany({ likes: { $in: likeIds } }, { $pull: { likes: { $in: likeIds } } });
  await CommentModel.updateMany({ likes: { $in: likeIds } }, { $pull: { likes: { $in: likeIds } } });
  await LikeModel.deleteMany({ _id: { $in: likeIds } });

  await StoryModel.deleteMany({ user: userId });
  await StoryModel.updateMany(
    {},
    { $pull: { viewers: { user: userId }, likes: { user: userId }, replies: { user: userId } } }
  );
  await PostModel.updateMany({ tags: userId }, { $pull: { tags: userId } });

  await FollowerModel.deleteMany({ $or: [{ follower: userId }, { following: userId }] });
  await UserModel.updateMany(
    { $or: [{ followers: userId }, { following: userId }, { requests: userId }] },
    { $pull: { followers: userId, following: userId, requests: userId } }
  );

  const conversationIds = await idsOf(ConversationModel, { participants: userId });
  await MessageModel.deleteMany({
    $or: [{ conversation: { $in: conversationIds } }, { sender: userId }, { recipient: userId }],
  });
  await ConversationModel.deleteMany({ _id: { $in: conversationIds } });
};
