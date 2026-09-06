import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { IoEllipsisHorizontal } from "react-icons/io5";
import Avatar from "../common/Avatar";
import CommentList from "./CommentList";
import LikeList from "./LikeList";
import OptionsList from "./OptionsList";
import SharePostModal from "./SharePostModal";
import StoryViewerModal from "../story/StoryViewerModal";
import PostMedia from "./PostMedia";
import PostActions from "./PostActions";
import PostEditForm from "./PostEditForm";
import PostCommentInput from "./PostCommentInput";
import { commentService, likeService, userService } from "../../services";
import { usersSelector } from "../../redux/slices/usersSlice";
import {
  deletePostAsync,
  toggleSavePostAsync,
  updatePostAsync,
  postsSelector,
} from "../../redux/slices/postsSlice";
import { storiesSelector } from "../../redux/slices/storiesSlice";
import { formatTimeAgo } from "../../utils";
import toast from "react-hot-toast";

export function PostCard({ post }) {
  const commentInputRef = useRef(null);
  const editTextareaRef = useRef(null);
  const [currentPost, setCurrentPost] = useState(post);
  const [commentText, setCommentText] = useState("");
  const [showComments, setShowComments] = useState(false);
  const [showStoryViewer, setShowStoryViewer] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [likeList, setLikeList] = useState([]);
  const [showLikes, setShowLikes] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [showHeart, setShowHeart] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showTags, setShowTags] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedCaption, setEditedCaption] = useState(post?.caption || "");
  const [editedTags, setEditedTags] = useState(post?.tags || []);
  const [editTagQuery, setEditTagQuery] = useState("");
  const [editSearchResults, setEditSearchResults] = useState([]);
  const [isSearchingEditTags, setIsSearchingEditTags] = useState(false);
  const [showEditTagInput, setShowEditTagInput] = useState(false);
  const [showEditEmojiPicker, setShowEditEmojiPicker] = useState(false);
  const [isSavingPost, setIsSavingPost] = useState(false);
  const lastTapRef = useRef(0);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const dispatch = useDispatch();
  const { userId: currentUserId, signedUser } = useSelector(usersSelector);
  const { savedPostIds = [] } = useSelector(postsSelector);
  const { feedStories = [] } = useSelector(storiesSelector);
  const isSaved = savedPostIds.includes(currentPost?._id);

  useEffect(() => {
    setCurrentPost(post);
    setEditedCaption(post?.caption || "");
    setEditedTags(post?.tags || []);
  }, [post]);

  useEffect(() => {
    if (!editTagQuery.trim()) {
      setEditSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearchingEditTags(true);
      try {
        const res = await userService.searchUsers(editTagQuery);
        if (res.data?.users) {
          const filtered = res.data.users.filter(
            (u) =>
              u._id !== signedUser?._id &&
              !editedTags.some((tagged) => (tagged._id || tagged) === u._id)
          );
          setEditSearchResults(filtered);
        }
      } catch (err) {
        console.error("Failed to search users:", err);
      } finally {
        setIsSearchingEditTags(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [editTagQuery, signedUser?._id, editedTags]);

  useEffect(() => {
    if (isEditing) {
      setTimeout(() => {
        if (editTextareaRef.current) {
          editTextareaRef.current.focus();
          const len = editTextareaRef.current.value.length;
          editTextareaRef.current.setSelectionRange(len, len);
        }
      }, 50);
    }
  }, [isEditing]);

  const handleToggleSave = () => {
    if (post?._id) {
      dispatch(toggleSavePostAsync(post._id));
    }
  };

  const fetchLikes = useCallback(async () => {
    if (!post?._id) return;
    try {
      const response = await likeService.getLikes(post._id, "Post");
      setLikeList(response.data?.likes || []);
    } catch (error) {
      console.error("Error fetching likes:", error);
    }
  }, [post?._id]);

  const fetchComments = useCallback(async () => {
    if (!post?._id) return;
    setCommentsLoading(true);
    try {
      const response = await commentService.getComments(post._id);
      setComments(response.data?.comments || []);
    } catch (error) {
      console.error("Error fetching comments:", error);
    } finally {
      setCommentsLoading(false);
    }
  }, [post?._id]);

  useEffect(() => {
    fetchLikes();
    fetchComments();
  }, [fetchLikes, fetchComments]);

  useEffect(() => {
    if (likeList && currentUserId) {
      setIsLiked(
        likeList.some(
          (like) => (like.user?._id || like.user) === currentUserId
        )
      );
    }
  }, [likeList, currentUserId]);

  const handleReply = ({ commentId, username }) => {
    setReplyingTo({ commentId, username });
    setCommentText(`@${username} `);
    setShowComments(true);
    setTimeout(() => {
      if (commentInputRef.current) {
        commentInputRef.current.focus();
        const len = commentInputRef.current.value.length;
        commentInputRef.current.setSelectionRange(len, len);
      }
    }, 50);
  };

  const handleCancelReply = () => {
    setReplyingTo(null);
    setCommentText("");
  };

  const handleCommentDeleted = (deletedCommentId, parentCommentId) => {
    setComments((prevComments) => {
      if (parentCommentId) {
        return prevComments.map((c) => {
          if (c._id === parentCommentId) {
            return {
              ...c,
              replies: (c.replies || []).filter((r) => r._id !== deletedCommentId),
            };
          }
          return c;
        });
      }
      return prevComments
        .filter((c) => c._id !== deletedCommentId)
        .map((c) => ({
          ...c,
          replies: (c.replies || []).filter((r) => r._id !== deletedCommentId),
        }));
    });
  };

  const handleAddComment = async () => {
    if (!commentText.trim()) return;
    const textToAdd = commentText;
    const parentId = replyingTo?.commentId || null;

    setCommentText("");
    setReplyingTo(null);
    setShowComments(true);

    try {
      const response = await commentService.addComment(
        post._id,
        textToAdd,
        parentId
      );
      if (response.status === 201 && response.data?.comment) {
        const newComment = response.data.comment;
        setComments((prevComments) => {
          if (parentId) {
            return prevComments.map((c) => {
              if (c._id === parentId) {
                const existingReplies = Array.isArray(c.replies) ? c.replies : [];
                return {
                  ...c,
                  replies: [...existingReplies, newComment],
                };
              }
              return c;
            });
          }
          return [...prevComments, newComment];
        });
      }
    } catch (error) {
      console.error("Error adding comment:", error);
      toast.error("Failed to post comment");
    }
  };

  const handleToggleLike = async () => {
    const nextLiked = !isLiked;
    setIsLiked(nextLiked);
    setLikeList((prev) => {
      if (nextLiked) {
        return [...prev, { user: signedUser || { _id: currentUserId } }];
      }
      return prev.filter(
        (like) => (like.user?._id || like.user) !== currentUserId
      );
    });

    try {
      const res = await likeService.toggleLike(post._id, "Post");
      if (res.status === 200) {
        fetchLikes();
      } else {
        setIsLiked(!nextLiked);
        fetchLikes();
      }
    } catch (error) {
      console.error("Error toggling like:", error);
      setIsLiked(!nextLiked);
      fetchLikes();
    }
  };

  const handleDoubleTap = () => {
    setShowHeart(true);
    setTimeout(() => setShowHeart(false), 800);
    if (!isLiked) {
      handleToggleLike();
    }
  };

  const handleImageTap = () => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      handleDoubleTap();
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  };

  const handleDeletePost = async () => {
    try {
      await dispatch(deletePostAsync(post._id)).unwrap();
      toast.success("Post deleted successfully");
    } catch (error) {
      console.error("Error deleting post:", error);
      toast.error("Failed to delete post");
    }
  };

  const handleEditPost = () => {
    setIsEditing(true);
    setEditedCaption(currentPost?.caption || "");
    setEditedTags(currentPost?.tags || []);
    setShowOptions(false);
  };

  const handleEditAddTag = (user) => {
    if (!editedTags.some((t) => (t._id || t) === user._id)) {
      setEditedTags((prev) => [...prev, user]);
    }
    setEditTagQuery("");
    setEditSearchResults([]);
  };

  const handleEditRemoveTag = (userId) => {
    setEditedTags((prev) => prev.filter((t) => (t._id || t) !== userId));
  };

  const handleUpdatePost = async () => {
    setIsSavingPost(true);
    try {
      const tagIds = editedTags.map((t) => t._id || t);
      const res = await dispatch(
        updatePostAsync({
          postId: post._id,
          postData: {
            caption: editedCaption,
            tags: JSON.stringify(tagIds),
          },
        })
      ).unwrap();

      if (res.post) {
        setCurrentPost(res.post);
        setEditedCaption(res.post.caption || "");
        setEditedTags(res.post.tags || []);
      }
      setIsEditing(false);
      setShowEditEmojiPicker(false);
      setShowEditTagInput(false);
      toast.success("Post updated");
    } catch (error) {
      console.error("Error updating post:", error);
      toast.error("Failed to update post");
    } finally {
      setIsSavingPost(false);
    }
  };

  const author = currentPost?.user || {};
  const authorId = author._id || author.id;
  const username = author.username || author.name || "user";
  const isAuthor = currentUserId && authorId === currentUserId;
  const timeAgo = formatTimeAgo(currentPost?.createdAt);

  const authorStoryGroup = feedStories.find(
    (group) =>
      (group.user?._id || group.user?.id)?.toString() === authorId?.toString()
  );
  const authorHasStories = Boolean(
    authorStoryGroup && authorStoryGroup.stories?.length > 0
  );

  const totalCommentsCount = comments.reduce((acc, comment) => {
    const repliesCount = Array.isArray(comment.replies) ? comment.replies.length : 0;
    return acc + 1 + repliesCount;
  }, 0);

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden mb-4 transition duration-200">
      {/* Header */}
      <div className="flex items-center justify-between p-3">
        <div className="flex items-center space-x-3">
          {authorHasStories ? (
            <div
              onClick={() => setShowStoryViewer(true)}
              className="w-10 h-10 rounded-full p-[2px] ig-story-ring cursor-pointer flex-shrink-0"
              title={`View ${username}'s story`}
            >
              <Avatar
                src={author.profilePic}
                alt={username}
                gender={author.gender}
                username={username}
                className="w-full h-full object-cover rounded-full border border-white bg-white"
              />
            </div>
          ) : (
            <Link
              to={`/profile/${authorId}`}
              className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0"
            >
              <Avatar
                src={author.profilePic}
                alt={username}
                gender={author.gender}
                username={username}
                className="w-full h-full object-cover"
              />
            </Link>
          )}

          <div className="flex items-center space-x-1.5 leading-none">
            <Link
              to={`/profile/${authorId}`}
              className="text-xs font-semibold text-gray-900 hover:underline"
            >
              {username}
            </Link>
            {timeAgo && (
              <>
                <span className="text-gray-400 text-xs">•</span>
                <span className="text-gray-500 text-xs">{timeAgo}</span>
              </>
            )}
          </div>
        </div>

        <button
          onClick={() => setShowOptions(!showOptions)}
          className="text-gray-500 hover:text-gray-800 p-1 cursor-pointer"
          aria-label="Options"
        >
          <IoEllipsisHorizontal className="text-lg" />
        </button>
      </div>

      {showOptions && (
        <OptionsList
          isAuthor={isAuthor}
          post={currentPost}
          onDelete={handleDeletePost}
          onEdit={handleEditPost}
          onClose={() => setShowOptions(false)}
        />
      )}

      {/* Media Section */}
      <PostMedia
        media={currentPost?.media}
        mediaType={currentPost?.mediaType}
        tags={currentPost?.tags}
        showHeart={showHeart}
        showTags={showTags}
        setShowTags={setShowTags}
        onTap={handleImageTap}
        onDoubleTap={handleDoubleTap}
      />

      {/* Action Buttons Bar */}
      <PostActions
        isLiked={isLiked}
        likesCount={likeList.length}
        onToggleLike={handleToggleLike}
        onOpenLikes={() => setShowLikes(true)}
        commentsCount={totalCommentsCount}
        onToggleComments={() => setShowComments(!showComments)}
        onOpenShare={() => setShowShareModal(true)}
        isSaved={isSaved}
        onToggleSave={handleToggleSave}
      />

      {/* Caption & Comments Section */}
      <div className="px-4 pt-1.5 pb-3.5 space-y-2 text-sm text-gray-900">
        {isEditing ? (
          <PostEditForm
            editedCaption={editedCaption}
            setEditedCaption={setEditedCaption}
            editedTags={editedTags}
            editTextareaRef={editTextareaRef}
            showEditEmojiPicker={showEditEmojiPicker}
            setShowEditEmojiPicker={setShowEditEmojiPicker}
            showEditTagInput={showEditTagInput}
            setShowEditTagInput={setShowEditTagInput}
            editTagQuery={editTagQuery}
            setEditTagQuery={setEditTagQuery}
            editSearchResults={editSearchResults}
            isSearchingEditTags={isSearchingEditTags}
            onEditAddTag={handleEditAddTag}
            onEditRemoveTag={handleEditRemoveTag}
            isSavingPost={isSavingPost}
            onSave={handleUpdatePost}
            onCancel={() => {
              setEditedCaption(post?.caption || "");
              setEditedTags(post?.tags || []);
              setIsEditing(false);
              setShowEditEmojiPicker(false);
              setShowEditTagInput(false);
            }}
          />
        ) : (
          currentPost?.caption && (
            <div className="leading-snug">
              <Link
                to={`/profile/${authorId}`}
                className="font-semibold mr-1.5 text-xs text-gray-900 hover:underline"
              >
                {username}
              </Link>
              <span className="text-xs text-gray-800 break-words whitespace-pre-line">
                {currentPost.caption}
              </span>
            </div>
          )
        )}

        {totalCommentsCount > 0 && !showComments && (
          <button
            onClick={() => setShowComments(true)}
            className="text-xs text-gray-500 hover:text-gray-700 cursor-pointer block"
          >
            View all {totalCommentsCount} comments
          </button>
        )}

        {showComments && (
          <div className="mt-3 pt-3 border-t border-gray-100 max-h-60 overflow-y-auto space-y-2">
            {commentsLoading ? (
              <p className="text-xs text-gray-400 text-center py-2">Loading comments...</p>
            ) : (
              <CommentList
                comments={comments}
                onReply={handleReply}
                onCommentDeleted={handleCommentDeleted}
              />
            )}
          </div>
        )}

        {/* Comment input bar */}
        <PostCommentInput
          commentText={commentText}
          setCommentText={setCommentText}
          onSubmit={handleAddComment}
          replyingTo={replyingTo}
          onCancelReply={handleCancelReply}
          showEmojiPicker={showEmojiPicker}
          setShowEmojiPicker={setShowEmojiPicker}
          inputRef={commentInputRef}
        />
      </div>

      {showLikes && (
        <LikeList likes={likeList} onClose={() => setShowLikes(false)} />
      )}

      {showStoryViewer && authorStoryGroup && (
        <StoryViewerModal
          storyGroups={[authorStoryGroup]}
          initialUserIndex={0}
          isOpen={true}
          onClose={() => setShowStoryViewer(false)}
        />
      )}

      <SharePostModal
        post={currentPost}
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
      />
    </div>
  );
}

export default PostCard;
