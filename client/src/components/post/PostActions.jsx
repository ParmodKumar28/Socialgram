import {
  IoHeartOutline,
  IoHeartSharp,
  IoChatbubbleOutline,
  IoPaperPlaneOutline,
  IoBookmarkOutline,
  IoBookmarkSharp,
} from "react-icons/io5";

export function PostActions({
  isLiked,
  likesCount = 0,
  onToggleLike,
  onOpenLikes,
  commentsCount = 0,
  onToggleComments,
  onOpenShare,
  isSaved,
  onToggleSave,
  className = "flex justify-between items-center px-4 pt-3 pb-1",
}) {
  return (
    <div className={className}>
      <div className="flex items-center space-x-4">
        {/* Like */}
        <div className="flex items-center space-x-1.5">
          <button
            type="button"
            onClick={onToggleLike}
            className="focus:outline-none transition active:scale-125 cursor-pointer"
            aria-label={isLiked ? "Unlike post" : "Like post"}
          >
            {isLiked ? (
              <IoHeartSharp className="text-[27px] text-[#FF3040] transition-colors" />
            ) : (
              <IoHeartOutline className="text-[27px] text-gray-900 hover:text-gray-500 transition-colors" />
            )}
          </button>
          {likesCount > 0 && onOpenLikes && (
            <button
              type="button"
              onClick={onOpenLikes}
              className="text-[13px] font-semibold text-gray-900 hover:text-gray-600 focus:outline-none cursor-pointer"
              aria-label="View likes"
            >
              {likesCount}
            </button>
          )}
        </div>

        {/* Comment */}
        <button
          type="button"
          onClick={onToggleComments}
          className="flex items-center space-x-1.5 text-gray-900 hover:text-gray-500 focus:outline-none transition cursor-pointer"
          aria-label="Comments"
        >
          <IoChatbubbleOutline className="text-[25px]" />
          {commentsCount > 0 && (
            <span className="text-[13px] font-semibold text-gray-900">
              {commentsCount}
            </span>
          )}
        </button>

        {/* Share */}
        <button
          type="button"
          onClick={onOpenShare}
          className="flex items-center text-gray-900 hover:text-gray-500 focus:outline-none transition active:scale-110 cursor-pointer"
          aria-label="Share post"
        >
          <IoPaperPlaneOutline className="text-[25px]" />
        </button>
      </div>

      {/* Save / Bookmark */}
      <button
        type="button"
        onClick={onToggleSave}
        className="text-gray-900 hover:text-gray-500 focus:outline-none transition cursor-pointer"
        aria-label={isSaved ? "Remove from saved" : "Save post"}
      >
        {isSaved ? (
          <IoBookmarkSharp className="text-[25px] text-black" />
        ) : (
          <IoBookmarkOutline className="text-[25px] text-gray-900" />
        )}
      </button>
    </div>
  );
}

export default PostActions;
