import { useRef } from "react";
import { IoClose } from "react-icons/io5";
import { BsEmojiSmile } from "react-icons/bs";
import Avatar from "../common/Avatar";
import CommentList from "../post/CommentList";
import EmojiDrawer from "../common/EmojiDrawer";

export function ReelCommentsDrawer({
  isOpen,
  onClose,
  comments,
  commentsLoading,
  onReply,
  onCommentDeleted,
  replyingTo,
  onCancelReply,
  commentText,
  setCommentText,
  onAddComment,
  showEmoji,
  setShowEmoji,
  signedUser,
}) {
  const commentInputRef = useRef(null);

  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-40 bg-black/75 backdrop-blur-md flex flex-col justify-end animate-in slide-in-from-bottom duration-200">
      {/* Backdrop tap to close */}
      <div className="flex-1" onClick={onClose} />

      {/* Drawer Container */}
      <div className="bg-neutral-900 border-t border-white/15 rounded-t-3xl max-h-[75%] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="p-3.5 border-b border-white/10 flex items-center justify-between">
          <div className="w-6" />
          <span className="text-white text-xs font-bold tracking-wide">
            Comments ({comments.length})
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-white/70 hover:text-white p-1 cursor-pointer transition active:scale-90"
            aria-label="Close comments"
          >
            <IoClose className="text-xl" />
          </button>
        </div>

        {/* Replying Banner */}
        {replyingTo && (
          <div className="bg-white/10 px-4 py-1.5 flex items-center justify-between text-xs text-white/90 border-b border-white/10">
            <span>Replying to @{replyingTo.username}</span>
            <button
              type="button"
              onClick={onCancelReply}
              className="text-white/60 hover:text-white text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Comments List */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 scrollbar-none">
          {commentsLoading ? (
            <div className="py-16 text-center text-white/50 text-xs">
              Loading comments...
            </div>
          ) : comments.length > 0 ? (
            <CommentList
              comments={comments}
              onReply={onReply}
              onCommentDeleted={onCommentDeleted}
              isDark={true}
            />
          ) : (
            <div className="py-16 text-center text-white/50 text-xs">
              No comments yet. Be the first to comment!
            </div>
          )}
        </div>

        {/* Comment Input */}
        <form
          onSubmit={onAddComment}
          className="relative p-3 border-t border-white/10 flex items-center space-x-2 bg-black/90 pb-safe"
        >
          <Avatar
            src={signedUser?.profilePic}
            alt={signedUser?.username}
            gender={signedUser?.gender}
            username={signedUser?.username}
            className="w-7 h-7 rounded-full object-cover flex-shrink-0"
          />
          <input
            ref={commentInputRef}
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder={
              replyingTo
                ? `Reply to @${replyingTo.username}...`
                : "Add a comment..."
            }
            className="flex-1 bg-white/10 text-white placeholder-white/50 text-xs rounded-full px-3.5 py-2 outline-none border border-transparent focus:border-white/30 transition"
          />
          <button
            type="button"
            data-emoji-trigger="true"
            onClick={(e) => {
              e.stopPropagation();
              setShowEmoji((prev) => !prev);
            }}
            className="text-white/70 hover:text-white text-lg p-1 cursor-pointer transition active:scale-90"
            title="Choose an emoji"
            aria-label="Choose an emoji"
          >
            <BsEmojiSmile />
          </button>
          {commentText.trim() && (
            <button
              type="submit"
              className="text-[#0095F6] hover:text-[#1877F2] font-bold text-xs cursor-pointer px-2"
            >
              Post
            </button>
          )}

          {/* Emoji Picker Drawer */}
          <EmojiDrawer
            isOpen={showEmoji}
            onClose={() => setShowEmoji(false)}
            onEmojiSelect={(emoji) => {
              setCommentText((prev) => prev + emoji);
              commentInputRef.current?.focus();
            }}
            position="top-right"
            width={280}
            height={300}
            className="shadow-2xl border-white/20"
          />
        </form>
      </div>
    </div>
  );
}

export default ReelCommentsDrawer;
