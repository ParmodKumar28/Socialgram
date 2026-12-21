import { IoClose } from "react-icons/io5";
import { BsEmojiSmile } from "react-icons/bs";
import EmojiDrawer from "../common/EmojiDrawer";

export function PostCommentInput({
  commentText,
  setCommentText,
  onSubmit,
  replyingTo,
  onCancelReply,
  showEmojiPicker,
  setShowEmojiPicker,
  inputRef,
  className = "relative pt-2 flex items-center justify-between border-t border-gray-100",
}) {
  return (
    <div className="space-y-1.5">
      {replyingTo && (
        <div className="flex items-center justify-between text-xs bg-blue-50/80 border border-blue-100 px-3 py-1.5 rounded-lg text-gray-700 animate-in fade-in duration-150">
          <span className="truncate">
            Replying to{" "}
            <span className="font-semibold text-[#0095F6]">
              @{replyingTo.username}
            </span>
          </span>
          <button
            type="button"
            onClick={onCancelReply}
            className="text-gray-400 hover:text-gray-700 p-0.5 transition cursor-pointer"
            aria-label="Cancel reply"
          >
            <IoClose className="text-base" />
          </button>
        </div>
      )}

      <div className={className}>
        <input
          ref={inputRef}
          type="text"
          placeholder={
            replyingTo
              ? `Reply to @${replyingTo.username}...`
              : "Add a comment..."
          }
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onSubmit();
            }
          }}
          className="flex-1 text-base md:text-xs text-gray-900 placeholder-gray-400 bg-transparent focus:outline-none py-2 md:py-1 mr-2 min-w-0"
        />

        <div className="flex items-center space-x-2">
          <button
            type="button"
            data-emoji-trigger="true"
            onClick={(e) => {
              e.stopPropagation();
              setShowEmojiPicker((prev) => !prev);
            }}
            className={`text-gray-500 hover:text-gray-600 text-xl md:text-sm cursor-pointer p-1.5 md:p-0.5 transition ${
              showEmojiPicker ? "text-[#0095F6]" : ""
            }`}
            aria-label="Add emoji"
            title="Add emoji"
          >
            <BsEmojiSmile />
          </button>

          {commentText.trim() && (
            <button
              type="button"
              onClick={onSubmit}
              className="text-[#0095F6] hover:text-[#1877F2] text-sm md:text-xs font-semibold cursor-pointer px-2 py-1.5 md:p-0"
            >
              Post
            </button>
          )}
        </div>

        <EmojiDrawer
          isOpen={showEmojiPicker}
          onClose={() => setShowEmojiPicker(false)}
          onEmojiSelect={(emoji) => setCommentText((prev) => prev + emoji)}
          position="top-right"
          width={300}
          height={340}
        />
      </div>
    </div>
  );
}

export default PostCommentInput;
