import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { IoEllipsisHorizontal, IoClose } from "react-icons/io5";
import Avatar from "../common/Avatar";
import CommentList from "./CommentList";
import LikeList from "./LikeList";
import OptionsList from "./OptionsList";
import SharePostModal from "./SharePostModal";
import PostMedia from "./PostMedia";
import PostActions from "./PostActions";
import PostEditForm from "./PostEditForm";
import PostCommentInput from "./PostCommentInput";
import { commentService, likeService, postService, userService } from "../../services";
import { usersSelector } from "../../redux/slices/usersSlice";
import {
  deletePostAsync,
  toggleSavePostAsync,
  updatePostAsync,
  postsSelector,
} from "../../redux/slices/postsSlice";
import { formatTimeAgo } from "../../utils";
import toast from "react-hot-toast";

export function PostDetailsModal({ post: initialPost, isOpen = true, onClose }) {
  const commentInputRef = useRef(null);
  const editTextareaRef = useRef(null);
  const [post, setPost] = useState(initialPost);
  const [comments, setComments] = useState([]);
  const [likeList, setLikeList] = useState([]);
  const [showLikes, setShowLikes] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [showHeart, setShowHeart] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showTags, setShowTags] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedCaption, setEditedCaption] = useState(initialPost?.caption || "");
  const [editedTags, setEditedTags] = useState(initialPost?.tags || []);
  const [editTagQuery, setEditTagQuery] = useState("");
  const [editSearchResults, setEditSearchResults] = useState([]);
  const [isSearchingEditTags, setIsSearchingEditTags] = useState(false);
  const [showEditTagInput, setShowEditTagInput] = useState(false);
  const [showEditEmojiPicker, setShowEditEmojiPicker] = useState(false);
  const [isSavingPost, setIsSavingPost] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const dispatch = useDispatch();
  const { userId: currentUserId, signedUser } = useSelector(usersSelector);
  const { savedPostIds = [] } = useSelector(postsSelector);

  const currentPostId = post?._id || initialPost?._id;
  const isSaved = savedPostIds.includes(currentPostId);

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
    if (currentPostId) {
      dispatch(toggleSavePostAsync(currentPostId));
    }
  };

  useEffect(() => {
    setPost(initialPost);
    setEditedCaption(initialPost?.caption || "");
  }, [initialPost]);

  const fetchFullPost = useCallback(async () => {
    const postId = initialPost?._id || post?._id;
    if (!postId) return;
    try {
      const response = await postService.getPostById(postId);
      if (response?.data?.post) {
        setPost(response.data.post);
      }
    } catch (error) {
      console.error("Error fetching full post details:", error);
    }
  }, [initialPost?._id, post?._id]);

  const fetchLikes = useCallback(async () => {
    if (!initialPost?._id) return;
    try {
      const response = await likeService.getLikes(initialPost._id, "Post");
      setLikeList(response.data?.likes || []);
    } catch (error) {
      console.error("Error fetching likes:", error);
    }
  }, [initialPost?._id]);

  const fetchComments = useCallback(async () => {
    if (!initialPost?._id) return;
    setCommentsLoading(true);
    try {
      const response = await commentService.getComments(initialPost._id);
      setComments(response.data?.comments || []);
    } catch (error) {
      console.error("Error fetching comments:", error);
    } finally {
      setCommentsLoading(false);
    }
  }, [initialPost?._id]);

  useEffect(() => {
    if (isOpen) {
      fetchFullPost();
      fetchLikes();
      fetchComments();
    }
  }, [isOpen, fetchFullPost, fetchLikes, fetchComments]);

  useEffect(() => {
    if (likeList && currentUserId) {
      setIsLiked(
        likeList.some(
          (like) => (like.user?._id || like.user) === currentUserId
        )
      );
    }
  }, [likeList, currentUserId]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !showLikes && !showOptions) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, showLikes, showOptions]);

  const handleReply = ({ commentId, username }) => {
    setReplyingTo({ commentId, username });
    setCommentText(`@${username} `);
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
      } else {
        return prevComments
          .filter((c) => c._id !== deletedCommentId)
          .map((c) => ({
            ...c,
            replies: (c.replies || []).filter((r) => r._id !== deletedCommentId),
          }));
      }
    });
  };

  const handleAddComment = async () => {
    if (!commentText.trim()) return;
    const textToAdd = commentText;
    const parentId = replyingTo?.commentId || null;

    setCommentText("");
    setReplyingTo(null);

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
          } else {
            return [...prevComments, newComment];
          }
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

  const handleDeletePost = async () => {
    try {
      await dispatch(deletePostAsync(post._id)).unwrap();
      toast.success("Post deleted successfully");
      onClose();
    } catch (error) {
      console.error("Error deleting post:", error);
      toast.error("Failed to delete post");
    }
  };

  const handleEditPost = () => {
    setIsEditing(true);
    setEditedCaption(currentPostData?.caption || "");
    setEditedTags(currentPostData?.tags || []);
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
        setPost(res.post);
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

  if (!isOpen || !post) return null;

  const currentPostData = post;
  const author = currentPostData?.user || {};
  const authorId = author._id || author.id;
  const username = author.username || author.name || "user";
  const isAuthor = currentUserId && authorId === currentUserId;
  const timeAgo = formatTimeAgo(currentPostData?.createdAt);

  const totalCommentsCount = comments.reduce((acc, comment) => {
    const repliesCount = Array.isArray(comment.replies) ? comment.replies.length : 0;
    return acc + 1 + repliesCount;
  }, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <button
        onClick={onClose}
        className="fixed top-4 right-4 z-50 text-white hover:text-gray-300 p-2 text-2xl transition cursor-pointer"
        aria-label="Close modal"
      >
        <IoClose />
      </button>

      {/* Main Card Modal Container */}
      <div
        className="relative z-10 w-full max-w-5xl h-[92vh] max-h-[850px] bg-white rounded-xl md:rounded-2xl overflow-hidden shadow-2xl flex flex-col md:flex-row border border-gray-200 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Header */}
        <div className="flex md:hidden items-center justify-between p-3 border-b border-gray-100 bg-white flex-shrink-0">
          <div className="flex items-center space-x-3">
            <Link
              to={authorId ? `/profile/${authorId}` : "#"}
              onClick={authorId ? onClose : undefined}
              className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0"
            >
              <Avatar
                src={author.profilePic}
                alt={username}
                gender={author.gender}
                username={username}
                className="w-full h-full object-cover"
              />
            </Link>
            <Link
              to={authorId ? `/profile/${authorId}` : "#"}
              onClick={authorId ? onClose : undefined}
              className="text-xs font-semibold text-gray-900 hover:underline"
            >
              {username}
            </Link>
          </div>

          <button
            onClick={() => setShowOptions(!showOptions)}
            className="text-gray-500 hover:text-gray-800 p-1 cursor-pointer"
            aria-label="Post options"
          >
            <IoEllipsisHorizontal className="text-lg" />
          </button>
        </div>

        {/* Left Side: Media */}
        <PostMedia
          media={currentPostData?.media}
          mediaType={currentPostData?.mediaType}
          tags={currentPostData?.tags}
          showHeart={showHeart}
          showTags={showTags}
          setShowTags={setShowTags}
          onTap={handleDoubleTap}
          onDoubleTap={handleDoubleTap}
          onTagClick={onClose}
          className="w-full md:w-3/5 bg-black flex items-center justify-center relative overflow-hidden flex-shrink-0 min-h-[300px] max-h-[50vh] md:max-h-none md:h-full select-none cursor-pointer"
        />

        {/* Right Side: Header, Comments, Actions, Input */}
        <div className="w-full md:w-2/5 flex flex-col justify-between bg-white flex-1 min-h-0 overflow-hidden">
          {/* Desktop Post Header */}
          <div className="hidden md:flex items-center justify-between p-4 border-b border-gray-100 flex-shrink-0">
            <div className="flex items-center space-x-3">
              <Link
                to={authorId ? `/profile/${authorId}` : "#"}
                onClick={authorId ? onClose : undefined}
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
              <Link
                to={authorId ? `/profile/${authorId}` : "#"}
                onClick={authorId ? onClose : undefined}
                className="text-sm font-semibold text-gray-900 hover:underline"
              >
                {username}
              </Link>
            </div>

            <div className="relative">
              <button
                onClick={() => setShowOptions(!showOptions)}
                className="text-gray-700 hover:text-black p-1.5 rounded-full hover:bg-gray-50 transition cursor-pointer"
                aria-label="Post options"
              >
                <IoEllipsisHorizontal className="text-lg" />
              </button>
            </div>
          </div>

          {/* Scrollable Caption & Comments Area */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 text-xs sm:text-sm text-gray-900 scrollbar-none min-h-0">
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
                  setIsEditing(false);
                  setShowEditEmojiPicker(false);
                  setShowEditTagInput(false);
                }}
              />
            ) : (
              currentPostData?.caption && (
                <div className="flex items-start space-x-3 pb-3 border-b border-gray-50">
                  <Link
                    to={authorId ? `/profile/${authorId}` : "#"}
                    onClick={authorId ? onClose : undefined}
                    className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 mt-0.5"
                  >
                    <Avatar
                      src={author.profilePic}
                      alt={username}
                      gender={author.gender}
                      username={username}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="leading-snug flex-1">
                    <p>
                      <Link
                        to={authorId ? `/profile/${authorId}` : "#"}
                        onClick={authorId ? onClose : undefined}
                        className="font-semibold mr-1.5 hover:underline"
                      >
                        {username}
                      </Link>
                      <span>{currentPostData.caption}</span>
                    </p>
                    <span className="text-gray-400 text-xs mt-1 block">{timeAgo}</span>
                  </div>
                </div>
              )
            )}

            {/* Comments List */}
            <CommentList
              comments={comments}
              commentsLoading={commentsLoading}
              onReply={handleReply}
              onCommentDeleted={handleCommentDeleted}
            />
          </div>

          {/* Bottom Actions & Input */}
          <div className="border-t border-gray-100">
            <PostActions
              isLiked={isLiked}
              likesCount={likeList.length}
              onToggleLike={handleToggleLike}
              commentsCount={totalCommentsCount}
              onToggleComments={() => {
                commentInputRef.current?.focus();
              }}
              onOpenShare={() => setShowShareModal(true)}
              isSaved={isSaved}
              onToggleSave={handleToggleSave}
            />

            {likeList.length > 0 && (
              <div className="px-4 pb-1">
                <button
                  type="button"
                  onClick={() => setShowLikes(true)}
                  className="font-semibold text-xs text-gray-900 hover:text-gray-600 focus:outline-none cursor-pointer"
                >
                  {likeList.length} {likeList.length === 1 ? "like" : "likes"}
                </button>
              </div>
            )}

            {timeAgo && (
              <div className="px-4 pb-2">
                <span className="text-[10px] text-gray-400 uppercase tracking-wide">
                  {timeAgo}
                </span>
              </div>
            )}

            {/* Comment Input */}
            <div className="px-4 py-2 border-t border-gray-100">
              <PostCommentInput
                commentText={commentText}
                setCommentText={setCommentText}
                onSubmit={handleAddComment}
                replyingTo={replyingTo}
                onCancelReply={handleCancelReply}
                showEmojiPicker={showEmojiPicker}
                setShowEmojiPicker={setShowEmojiPicker}
                inputRef={commentInputRef}
                className="relative flex items-center justify-between"
              />
            </div>
          </div>
        </div>
      </div>

      {showOptions && (
        <OptionsList
          isAuthor={isAuthor}
          post={currentPostData}
          onDelete={handleDeletePost}
          onEdit={handleEditPost}
          onClose={() => setShowOptions(false)}
        />
      )}

      {showLikes && (
        <LikeList likes={likeList} onClose={() => setShowLikes(false)} />
      )}

      <SharePostModal
        post={currentPostData}
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
      />
    </div>
  );
}

export default PostDetailsModal;
