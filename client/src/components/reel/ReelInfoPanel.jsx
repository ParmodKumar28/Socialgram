import { Link } from "react-router-dom";
import { IoMusicalNotes } from "react-icons/io5";
import ReelAuthorAvatar from "./ReelAuthorAvatar";

// Author and caption card shown beside the video on desktop
export function ReelInfoPanel({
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
      <div className="hidden md:flex flex-col justify-end w-[255px] lg:w-[285px] absolute right-[calc(100%+16px)] bottom-4 z-20">
      <div className="bg-white/95 backdrop-blur-md rounded-2xl p-4 border border-gray-200/90 shadow-sm flex flex-col space-y-3">
        <div className="flex items-center justify-between space-x-2">
          <div className="flex items-center space-x-2.5 min-w-0">
            <ReelAuthorAvatar user={user} username={username} storyGroup={storyGroup} onOpenStory={onOpenStory} size="lg"/>

            <div className="flex flex-col min-w-0">
              <Link
                to={`/profile/${user?._id || ""}`}
                className="font-bold text-sm text-gray-900 hover:underline truncate"
              >
                {username}
              </Link>
              {user?.name && (
                <span className="text-[11px] text-gray-400 truncate">
                  {user.name}
                </span>
              )}
            </div>
          </div>

          {!isAuthor && (
            <button
              type="button"
              onClick={onToggleFollow}
              className={`text-xs font-semibold px-3 py-1 rounded-lg transition cursor-pointer active:scale-95 flex-shrink-0 ${
                isFollowed
                  ? "bg-gray-100 hover:bg-gray-200 text-gray-800"
                  : "bg-[#0095F6] hover:bg-[#1877F2] text-white"
              }`}
            >
              {isFollowed ? "Following" : "Follow"}
            </button>
          )}
        </div>

        {caption && (
          <div className="pt-1">
            <p
              className={`text-xs text-gray-800 leading-relaxed whitespace-pre-wrap ${
                !isExpanded && "line-clamp-3"
              }`}
            >
              {caption}
            </p>
            {caption.length > 90 && (
              <button
                type="button"
                onClick={() => onToggleCaption()}
                className="text-[11px] font-semibold text-gray-500 hover:text-black mt-1 cursor-pointer"
              >
                {isExpanded ? "Show less" : "...more"}
              </button>
            )}
          </div>
        )}

        <div className="flex items-center space-x-2 text-gray-500 text-xs pt-1 border-t border-gray-100">
          <IoMusicalNotes className="text-sm text-gray-600 flex-shrink-0" />
          <span className="truncate">
            {username} • Original audio
          </span>
        </div>
      </div>
    </div>
  );
}

export default ReelInfoPanel;
