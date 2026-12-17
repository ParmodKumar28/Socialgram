import { Link } from "react-router-dom";
import { IoMusicalNotes } from "react-icons/io5";
import ReelAuthorAvatar from "./ReelAuthorAvatar";

// Author and caption laid over the video on phones
export function ReelOverlay({
  user,
  username,
  caption,
  isAuthor,
  isFollowed,
  onToggleFollow,
  storyGroup,
  onOpenStory,
  isExpanded,
  onToggleCaption,
}) {
  return (
    <div className="md:hidden absolute inset-x-0 bottom-0 pt-28 pb-16 pl-3.5 sm:pl-4 pr-16 bg-gradient-to-t from-black/95 via-black/50 to-transparent z-10 text-white flex flex-col space-y-2 pointer-events-none">
      <div className="flex items-center space-x-2.5 pointer-events-auto">
        <ReelAuthorAvatar user={user} username={username} storyGroup={storyGroup} onOpenStory={onOpenStory} />

        <Link
          to={`/profile/${user?._id || ""}`}
          className="font-bold text-xs sm:text-sm text-white hover:underline tracking-tight flex items-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]"
        >
          {username}
        </Link>

        {!isAuthor && (
          <button
            type="button"
            onClick={onToggleFollow}
            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border transition cursor-pointer active:scale-95 ${
              isFollowed
                ? "bg-white/15 text-white/90 border-white/20 hover:bg-white/25"
                : "bg-white text-black border-transparent hover:bg-white/90"
            }`}
          >
            {isFollowed ? "Following" : "Follow"}
          </button>
        )}
      </div>

      {caption && (
        <div className="pointer-events-auto">
          <p
            className={`text-xs text-white/95 leading-relaxed drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
              !isExpanded && "line-clamp-2"
            }`}
          >
            {caption}
          </p>
          {caption.length > 80 && (
            <button
              type="button"
              onClick={() => onToggleCaption()}
              className="text-[11px] font-semibold text-white/70 hover:text-white mt-0.5 cursor-pointer"
            >
              {isExpanded ? "less" : "...more"}
            </button>
          )}
        </div>
      )}

      <div className="flex items-center space-x-2 text-white/80 text-[11px] pointer-events-auto pt-0.5">
        <IoMusicalNotes className="text-xs flex-shrink-0" />
        <span className="truncate max-w-[200px]">
          {username} • Original audio
        </span>
      </div>
    </div>
  );
}

export default ReelOverlay;
