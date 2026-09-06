import {
  IoHeartOutline,
  IoHeartSharp,
  IoChatbubbleOutline,
  IoPaperPlaneOutline,
  IoBookmarkOutline,
  IoBookmarkSharp,
} from "react-icons/io5";
import Avatar from "../common/Avatar";

export function ReelActions({
  isLiked,
  likesCount,
  onToggleLike,
  onOpenLikes,
  commentsCount,
  onOpenComments,
  onOpenShare,
  isSaved,
  onToggleSave,
  author,
  username,
}) {
  return (
    <div className="absolute right-2.5 sm:right-3 bottom-20 z-20 flex flex-col items-center space-y-4 select-none">
      {/* Like */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={onToggleLike}
          className="w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 active:scale-90 backdrop-blur-md flex items-center justify-center text-white border border-white/15 shadow-xl transition cursor-pointer"
          aria-label={isLiked ? "Unlike reel" : "Like reel"}
        >
          {isLiked ? (
            <IoHeartSharp className="text-2xl text-[#FF3040] animate-in zoom-in-50 duration-150" />
          ) : (
            <IoHeartOutline className="text-2xl text-white hover:text-red-400 transition-colors" />
          )}
        </button>
        <button
          type="button"
          onClick={onOpenLikes}
          className="text-[11px] font-bold mt-1 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] cursor-pointer"
        >
          {likesCount}
        </button>
      </div>

      {/* Comment */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={onOpenComments}
          className="w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 active:scale-90 backdrop-blur-md flex items-center justify-center text-white border border-white/15 shadow-xl transition cursor-pointer"
          aria-label="Comment on reel"
        >
          <IoChatbubbleOutline className="text-2xl text-white" />
        </button>
        <span className="text-[11px] font-bold mt-1 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          {commentsCount}
        </span>
      </div>

      {/* Share */}
      <button
        type="button"
        onClick={onOpenShare}
        className="w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 active:scale-90 backdrop-blur-md flex items-center justify-center text-white border border-white/15 shadow-xl transition cursor-pointer"
        aria-label="Share reel"
      >
        <IoPaperPlaneOutline className="text-2xl text-white" />
      </button>

      {/* Bookmark */}
      <button
        type="button"
        onClick={onToggleSave}
        className="w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 active:scale-90 backdrop-blur-md flex items-center justify-center text-white border border-white/15 shadow-xl transition cursor-pointer"
        aria-label="Save reel"
      >
        {isSaved ? (
          <IoBookmarkSharp className="text-2xl text-[#0095F6]" />
        ) : (
          <IoBookmarkOutline className="text-2xl text-white" />
        )}
      </button>

      {/* Rotating Vinyl Disc */}
      <div className="pt-1">
        <div className="w-8 h-8 rounded-full border-2 border-white/90 bg-black flex items-center justify-center shadow-2xl animate-spin [animation-duration:5s]">
          <Avatar
            src={author?.profilePic}
            alt={username}
            gender={author?.gender}
            username={username}
            className="w-4 h-4 rounded-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}

export default ReelActions;
