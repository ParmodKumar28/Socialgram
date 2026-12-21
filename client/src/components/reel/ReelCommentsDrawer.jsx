import { useRef } from "react";
import { createPortal } from "react-dom";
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

  return createPortal(
    <div className="fixed inset-0 z-[70] bg-black/50 flex flex-col justify-end animate-in slide-in-from-bottom duration-200">
      <div className="flex-1" onClick={onClose} />

      <div className="bg-white border-t border-gray-200 rounded-t-3xl h-[75dvh] max-h-[85dvh] md:h-[75%] md:max-w-[510px] md:mx-auto md:w-full flex flex-col shadow-2xl relative">
        <div className="p-3.5 border-b border-gray-100 flex items-center justify-between bg-white rounded-t-3xl">
          <div className="w-6" />
          <span className="text-gray-900 text-xs font-bold tracking-wide">
            Comments ({comments.length})
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-500 hover:text-black p-2 cursor-pointer transition active:scale-90"
            aria-label="Close comments"
          >
            <IoClose className="text-2xl" />
          </button>
        </div>

        {replyingTo && (
          <div className="bg-gray-50 px-4 py-1.5 flex items-center justify-between text-xs text-gray-700 border-b border-gray-100">
            <span>Replying to @{replyingTo.username}</span>
            <button
              type="button"
              onClick={onCancelReply}
              className="text-gray-500 hover:text-black text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 scrollbar-none bg-white">
          {commentsLoading ? (
            <div className="py-16 text-center text-gray-400 text-xs">
              Loading comments...
            </div>
          ) : comments.length > 0 ? (
            <CommentList
              comments={comments}
              onReply={onReply}
              onCommentDeleted={onCommentDeleted}
              isDark={false}
            />
          ) : (
            <div className="py-16 text-center text-gray-400 text-xs">
              No comments yet. Be the first to comment!
            </div>
          )}
        </div>

        <form
          onSubmit={onAddComment}
          className="relative px-3 pt-3 border-t border-gray-100 flex items-center space-x-2 bg-white pb-safe flex-shrink-0"
        >
          <Avatar
            src={signedUser?.profilePic}
            alt={signedUser?.username}
            gender={signedUser?.gender}
            username={signedUser?.username}
            className="w-8 h-8 rounded-full object-cover flex-shrink-0"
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
            className="flex-1 bg-[#EFEFEF] text-gray-900 placeholder-gray-500 text-base md:text-sm rounded-full px-4 py-2.5 outline-none min-w-0 border border-transparent focus:border-gray-300 transition"
          />
          <button
            type="button"
            data-emoji-trigger="true"
            onClick={(e) => {
              e.stopPropagation();
              setShowEmoji((prev) => !prev);
            }}
            className="text-gray-500 hover:text-black text-2xl p-2 cursor-pointer transition active:scale-90"
            title="Choose an emoji"
            aria-label="Choose an emoji"
          >
            <BsEmojiSmile />
          </button>
          {commentText.trim() && (
            <button
              type="submit"
              className="text-[#0095F6] hover:text-[#1877F2] font-bold text-sm cursor-pointer px-3 py-2"
            >
              Post
            </button>
          )}

          <EmojiDrawer
            isOpen={showEmoji}
            onClose={() => setShowEmoji(false)}
            onEmojiSelect={(emoji) => {
              setCommentText((prev) => prev + emoji);
              commentInputRef.current?.focus();
            }}
            position="top-right"
            width={280}
            height={280}
            className="shadow-2xl border-gray-200 !right-2 !left-auto max-sm:!right-2 max-sm:!left-auto mb-2 max-w-[calc(100%-16px)]"
          />
        </form>
      </div>
    </div>,
    document.body
  );
}

export default ReelCommentsDrawer;
