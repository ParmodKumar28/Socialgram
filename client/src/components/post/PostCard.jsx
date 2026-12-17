import { useState, useEffect, useRef } from "react";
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
import { useStoryGroups } from "../../hooks/useStoryGroups";

export function PostCard({ post }) {
  const [currentPost, setCurrentPost] = useState(post);
  const [showComments, setShowComments] = useState(false);
  const [showStoryViewer, setShowStoryViewer] = useState(false);
  const [showLikes, setShowLikes] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showTags, setShowTags] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const lastTapRef = useRef(0);

  const dispatch = useDispatch();
  const { userId: currentUserId } = useSelector(usersSelector);
  const { savedPostIds = [] } = useSelector(postsSelector);
  const { findStoryGroup } = useStoryGroups();
  const isSaved = savedPostIds.includes(currentPost?._id);

  const likes = usePostLikes(post?._id);
  const comments = usePostComments(post?._id);
  const editor = usePostEditor(currentPost, setCurrentPost);

  useEffect(() => {
    setCurrentPost(post);
  }, [post]);

  const handleToggleSave = () => {
    if (post?._id) {
      dispatch(toggleSavePostAsync(post._id));
    }
  };

  // Replying or posting opens the comment list
  const handleReply = (target) => {
    setShowComments(true);
    comments.reply(target);
  };

  const handleAddComment = () => {
    if (comments.commentText.trim()) setShowComments(true);
    comments.submit();
  };

  const handleImageTap = () => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      likes.likeWithHeart();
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
    setShowOptions(false);
    editor.startEditing();
  };

  const author = currentPost?.user || {};
  const authorId = author._id || author.id;
  const username = author.username || author.name || "user";
  const isAuthor = currentUserId && authorId === currentUserId;
  const timeAgo = formatTimeAgo(currentPost?.createdAt);

  const authorStoryGroup = findStoryGroup(authorId);
  const totalCommentsCount = countTree(comments.comments);

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden mb-4 transition duration-200">
      <div className="flex items-center justify-between p-3">
        <div className="flex items-center space-x-3">
          {authorStoryGroup ? (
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

      <PostMedia
        media={currentPost?.media}
        mediaType={currentPost?.mediaType}
        tags={currentPost?.tags}
        showHeart={likes.showHeart}
        showTags={showTags}
        setShowTags={setShowTags}
        onTap={handleImageTap}
        onDoubleTap={likes.likeWithHeart}
      />

      <PostActions
        isLiked={likes.isLiked}
        likesCount={likes.likes.length}
        onToggleLike={likes.toggleLike}
        onOpenLikes={() => setShowLikes(true)}
        commentsCount={totalCommentsCount}
        onToggleComments={() => setShowComments(!showComments)}
        onOpenShare={() => setShowShareModal(true)}
        isSaved={isSaved}
        onToggleSave={handleToggleSave}
      />

      <div className="px-4 pt-1.5 pb-3.5 space-y-2 text-sm text-gray-900">
        {editor.isEditing ? (
          <PostEditForm {...editor.formProps} />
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
            {comments.loading ? (
              <p className="text-xs text-gray-400 text-center py-2">Loading comments...</p>
            ) : (
              <CommentList
                comments={comments.comments}
                onReply={handleReply}
                onCommentDeleted={comments.remove}
              />
            )}
          </div>
        )}

        <PostCommentInput
          commentText={comments.commentText}
          setCommentText={comments.setCommentText}
          onSubmit={handleAddComment}
          replyingTo={comments.replyingTo}
          onCancelReply={comments.cancelReply}
          showEmojiPicker={comments.showEmoji}
          setShowEmojiPicker={comments.setShowEmoji}
          inputRef={comments.inputRef}
        />
      </div>

      {showLikes && (
        <LikeList likes={likes.likes} onClose={() => setShowLikes(false)} />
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
