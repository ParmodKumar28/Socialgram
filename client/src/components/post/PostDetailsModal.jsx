import { useState, useEffect, useCallback } from "react";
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
import { postService } from "../../services";
import { usersSelector } from "../../redux/slices/usersSlice";
import {
  deletePostAsync,
  toggleSavePostAsync,
  postsSelector,
} from "../../redux/slices/postsSlice";
import { usePostComments } from "../../hooks/usePostComments";
import { usePostEditor } from "../../hooks/usePostEditor";
import { usePostLikes } from "../../hooks/usePostLikes";
import { countTree } from "../../utils/commentTree";
import { formatTimeAgo } from "../../utils";
import toast from "react-hot-toast";

function ProfileLink({ authorId, onClose, className, children }) {
  return (
    <Link
      to={authorId ? `/profile/${authorId}` : "#"}
      onClick={authorId ? onClose : undefined}
      className={className}
    >
      {children}
    </Link>
  );
}

export function PostDetailsModal({ post: initialPost, isOpen = true, onClose }) {
  const [post, setPost] = useState(initialPost);
  const [showLikes, setShowLikes] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showTags, setShowTags] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const dispatch = useDispatch();
  const { userId: currentUserId } = useSelector(usersSelector);
  const { savedPostIds = [] } = useSelector(postsSelector);

  const currentPostId = post?._id || initialPost?._id;
  const isSaved = savedPostIds.includes(currentPostId);

  const likes = usePostLikes(initialPost?._id);
  const comments = usePostComments(initialPost?._id, { enabled: isOpen });
  const editor = usePostEditor(post, setPost);

  const handleToggleSave = () => {
    if (currentPostId) {
      dispatch(toggleSavePostAsync(currentPostId));
    }
  };

  useEffect(() => {
    setPost(initialPost);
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

  useEffect(() => {
    if (isOpen) fetchFullPost();
  }, [isOpen, fetchFullPost]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !showLikes && !showOptions) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, showLikes, showOptions]);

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
    setShowOptions(false);
    editor.startEditing();
  };

  if (!isOpen || !post) return null;

  const author = post?.user || {};
  const authorId = author._id || author.id;
  const username = author.username || author.name || "user";
  const isAuthor = currentUserId && authorId === currentUserId;
  const timeAgo = formatTimeAgo(post?.createdAt);

  const totalCommentsCount = countTree(comments.comments);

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

      <div
        className="relative z-10 w-full max-w-5xl h-[92vh] max-h-[850px] bg-white rounded-xl md:rounded-2xl overflow-hidden shadow-2xl flex flex-col md:flex-row border border-gray-200 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex md:hidden items-center justify-between p-3 border-b border-gray-100 bg-white flex-shrink-0">
          <div className="flex items-center space-x-3">
            <ProfileLink
              authorId={authorId}
              onClose={onClose}
              className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0"
            >
              <Avatar
                src={author.profilePic}
                alt={username}
                gender={author.gender}
                username={username}
                className="w-full h-full object-cover"
              />
            </ProfileLink>
            <ProfileLink
              authorId={authorId}
              onClose={onClose}
              className="text-xs font-semibold text-gray-900 hover:underline"
            >
              {username}
            </ProfileLink>
          </div>

          <button
            onClick={() => setShowOptions(!showOptions)}
            className="text-gray-500 hover:text-gray-800 p-1 cursor-pointer"
            aria-label="Post options"
          >
            <IoEllipsisHorizontal className="text-lg" />
          </button>
        </div>

        <PostMedia
          media={post?.media}
          mediaType={post?.mediaType}
          tags={post?.tags}
          showHeart={likes.showHeart}
          showTags={showTags}
          setShowTags={setShowTags}
          onTap={likes.likeWithHeart}
          onDoubleTap={likes.likeWithHeart}
          onTagClick={onClose}
          className="w-full md:w-3/5 bg-black flex items-center justify-center relative overflow-hidden flex-shrink-0 min-h-[300px] max-h-[50vh] md:max-h-none md:h-full select-none cursor-pointer"
        />

        <div className="w-full md:w-2/5 flex flex-col justify-between bg-white flex-1 min-h-0 overflow-hidden">
          <div className="hidden md:flex items-center justify-between p-4 border-b border-gray-100 flex-shrink-0">
            <div className="flex items-center space-x-3">
              <ProfileLink
                authorId={authorId}
                onClose={onClose}
                className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0"
              >
                <Avatar
                  src={author.profilePic}
                  alt={username}
                  gender={author.gender}
                  username={username}
                  className="w-full h-full object-cover"
                />
              </ProfileLink>
              <ProfileLink
                authorId={authorId}
                onClose={onClose}
                className="text-sm font-semibold text-gray-900 hover:underline"
              >
                {username}
              </ProfileLink>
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

          <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 text-xs sm:text-sm text-gray-900 scrollbar-none min-h-0">
            {editor.isEditing ? (
              <PostEditForm {...editor.formProps} />
            ) : (
              post?.caption && (
                <div className="flex items-start space-x-3 pb-3 border-b border-gray-50">
                  <ProfileLink
                    authorId={authorId}
                    onClose={onClose}
                    className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 mt-0.5"
                  >
                    <Avatar
                      src={author.profilePic}
                      alt={username}
                      gender={author.gender}
                      username={username}
                      className="w-full h-full object-cover"
                    />
                  </ProfileLink>
                  <div className="leading-snug flex-1">
                    <p>
                      <ProfileLink
                        authorId={authorId}
                        onClose={onClose}
                        className="font-semibold mr-1.5 hover:underline"
                      >
                        {username}
                      </ProfileLink>
                      <span>{post.caption}</span>
                    </p>
                    <span className="text-gray-400 text-xs mt-1 block">{timeAgo}</span>
                  </div>
                </div>
              )
            )}

            <CommentList
              comments={comments.comments}
              commentsLoading={comments.loading}
              onReply={comments.reply}
              onCommentDeleted={comments.remove}
            />
          </div>

          <div className="border-t border-gray-100">
            <PostActions
              isLiked={likes.isLiked}
              likesCount={likes.likes.length}
              onToggleLike={likes.toggleLike}
              commentsCount={totalCommentsCount}
              onToggleComments={() => {
                comments.inputRef.current?.focus();
              }}
              onOpenShare={() => setShowShareModal(true)}
              isSaved={isSaved}
              onToggleSave={handleToggleSave}
            />

            {likes.likes.length > 0 && (
              <div className="px-4 pb-1">
                <button
                  type="button"
                  onClick={() => setShowLikes(true)}
                  className="font-semibold text-xs text-gray-900 hover:text-gray-600 focus:outline-none cursor-pointer"
                >
                  {likes.likes.length} {likes.likes.length === 1 ? "like" : "likes"}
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

            <div className="px-4 py-2 border-t border-gray-100">
              <PostCommentInput
                commentText={comments.commentText}
                setCommentText={comments.setCommentText}
                onSubmit={comments.submit}
                replyingTo={comments.replyingTo}
                onCancelReply={comments.cancelReply}
                showEmojiPicker={comments.showEmoji}
                setShowEmojiPicker={comments.setShowEmoji}
                inputRef={comments.inputRef}
                className="relative flex items-center justify-between"
              />
            </div>
          </div>
        </div>
      </div>

      {showOptions && (
        <OptionsList
          isAuthor={isAuthor}
          post={post}
          onDelete={handleDeletePost}
          onEdit={handleEditPost}
          onClose={() => setShowOptions(false)}
        />
      )}

      {showLikes && (
        <LikeList likes={likes.likes} onClose={() => setShowLikes(false)} />
      )}

      <SharePostModal
        post={post}
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
      />
    </div>
  );
}

export default PostDetailsModal;
