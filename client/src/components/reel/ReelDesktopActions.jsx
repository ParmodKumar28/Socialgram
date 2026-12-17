import {
  IoBookmarkOutline,
  IoBookmarkSharp,
  IoChatbubbleOutline,
  IoHeartOutline,
  IoHeartSharp,
  IoPaperPlaneOutline,
} from "react-icons/io5";
import Avatar from "../common/Avatar";

// Action column shown beside the video on desktop
export function ReelDesktopActions({
  user,
  username,
  isLiked,
  likesCount,
  onToggleLike,
  onOpenLikes,
  commentsCount,
  onOpenComments,
  onOpenShare,
  isSaved,
  onToggleSave,
}) {
  return (
    <div className="hidden md:flex flex-col items-center space-y-4 absolute left-[calc(100%+16px)] bottom-4 text-gray-800 flex-shrink-0 z-20">
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={onToggleLike}
          className="w-11 h-11 rounded-full bg-white/85 hover:bg-white active:scale-90 backdrop-blur-xl border border-gray-200/80 flex items-center justify-center text-gray-800 transition hover:scale-105 cursor-pointer shadow-md hover:shadow-lg"
          aria-label="Like reel"
        >
          {isLiked ? (
            <IoHeartSharp className="text-2xl text-[#FF3040] animate-in zoom-in-75 duration-150" />
          ) : (
            <IoHeartOutline className="text-2xl text-gray-800" />
          )}
        </button>
        <button
          type="button"
          onClick={onOpenLikes}
          className="text-xs font-bold mt-1 text-gray-700 hover:text-black hover:underline cursor-pointer"
          title="View likes"
        >
          {likesCount}
        </button>
      </div>

      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={onOpenComments}
          className="w-11 h-11 rounded-full bg-white/85 hover:bg-white active:scale-90 backdrop-blur-xl border border-gray-200/80 flex items-center justify-center text-gray-800 transition hover:scale-105 cursor-pointer shadow-md hover:shadow-lg"
          aria-label="Comment on reel"
        >
          <IoChatbubbleOutline className="text-2xl text-gray-800" />
        </button>
        <span className="text-xs font-bold mt-1 text-gray-700">
          {commentsCount}
        </span>
      </div>

      <button
        type="button"
        onClick={onOpenShare}
        className="w-11 h-11 rounded-full bg-white/85 hover:bg-white active:scale-90 backdrop-blur-xl border border-gray-200/80 flex items-center justify-center text-gray-800 transition hover:scale-105 cursor-pointer shadow-md hover:shadow-lg"
        aria-label="Share reel"
      >
        <IoPaperPlaneOutline className="text-2xl text-gray-800" />
      </button>

      <button
        type="button"
        onClick={onToggleSave}
        className="w-11 h-11 rounded-full bg-white/85 hover:bg-white active:scale-90 backdrop-blur-xl border border-gray-200/80 flex items-center justify-center text-gray-800 transition hover:scale-105 cursor-pointer shadow-md hover:shadow-lg"
        aria-label="Save reel"
      >
        {isSaved ? (
          <IoBookmarkSharp className="text-2xl text-[#0095F6]" />
        ) : (
          <IoBookmarkOutline className="text-2xl text-gray-800" />
        )}
      </button>

      <div className="pt-2">
        <div className="w-10 h-10 rounded-full border-2 border-white bg-black flex items-center justify-center shadow-lg animate-spin [animation-duration:5s]">
          <Avatar
            src={user?.profilePic}
            alt={username}
            gender={user?.gender}
            username={username}
            className="w-6 h-6 rounded-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}

export default ReelDesktopActions;
