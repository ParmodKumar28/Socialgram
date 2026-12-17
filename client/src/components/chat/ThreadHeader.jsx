import { Link } from "react-router-dom";
import {
  IoCallOutline,
  IoChevronBack,
  IoInformationCircleOutline,
  IoVideocamOutline,
} from "react-icons/io5";
import toast from "react-hot-toast";
import Avatar from "../common/Avatar";
import { useSocket } from "../../context/useSocket";

export function ThreadHeader({ conversationId, participant, username, storyGroup, onOpenStory, onBack }) {
  const { isOnline, typingUsers } = useSocket();
  const participantId = participant?._id || participant?.id;
  const isTyping = String(typingUsers[conversationId]?.senderId) === String(participantId);

  return (
    <div className="flex items-center justify-between px-3 sm:px-5 py-2.5 sm:py-3.5 border-b border-gray-200 bg-white flex-shrink-0 z-20">
      <div className="flex items-center space-x-2 sm:space-x-3.5 min-w-0">
        <button
          type="button"
          onClick={onBack}
          className="md:hidden p-1.5 -ml-1 text-gray-800 hover:text-black cursor-pointer rounded-full hover:bg-gray-100 transition flex items-center justify-center flex-shrink-0"
          aria-label="Back to conversations"
        >
          <IoChevronBack className="text-2xl" />
        </button>

        {storyGroup ? (
          <div
            onClick={() => onOpenStory(storyGroup)}
            className="w-11 h-11 rounded-full p-[2px] ig-story-ring flex-shrink-0 cursor-pointer hover:scale-105 transition-transform"
            title={`View ${username}'s story`}
          >
            <Avatar
              src={participant?.profilePic}
              alt={username}
              gender={participant?.gender}
              username={username}
              className="w-full h-full rounded-full object-cover border border-white bg-white"
            />
          </div>
        ) : (
          <Link
            to={`/profile/${participant?._id || ""}`}
            className="w-11 h-11 rounded-full overflow-hidden flex-shrink-0"
          >
            <Avatar
              src={participant?.profilePic}
              alt={username}
              gender={participant?.gender}
              username={username}
              className="w-full h-full rounded-full object-cover"
            />
          </Link>
        )}

        <Link
          to={`/profile/${participant?._id || ""}`}
          className="flex flex-col min-w-0 py-0.5 justify-center"
        >
          <span className="font-bold text-sm text-gray-900 hover:underline truncate leading-tight">
            {username}
          </span>
          <span className="text-xs leading-normal flex items-center space-x-1.5 min-h-[18px]">
            {isTyping ? (
              <span className="text-[#0095F6] font-semibold flex items-center space-x-1 animate-pulse">
                <span>typing...</span>
              </span>
            ) : isOnline(participantId) ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block shadow-2xs flex-shrink-0" />
                <span className="text-emerald-600 font-semibold truncate">Active now</span>
              </>
            ) : (
              <span className="text-gray-400 truncate">
                {participant?.name || "Offline"}
              </span>
            )}
          </span>
        </Link>
      </div>

      <div className="flex items-center space-x-3 text-gray-800">
        <button
          type="button"
          onClick={() => toast("Audio calling coming soon!", { icon: "📞" })}
          className="p-2 hover:text-gray-500 rounded-full transition cursor-pointer"
          title="Audio call"
          aria-label="Audio call"
        >
          <IoCallOutline className="text-2xl" />
        </button>
        <button
          type="button"
          onClick={() => toast("Video calling coming soon!", { icon: "📹" })}
          className="p-2 hover:text-gray-500 rounded-full transition cursor-pointer"
          title="Video call"
          aria-label="Video call"
        >
          <IoVideocamOutline className="text-2xl" />
        </button>
        <Link
          to={`/profile/${participant?._id || ""}`}
          className="p-2 hover:text-gray-500 rounded-full transition"
          title="Details"
          aria-label="Details"
        >
          <IoInformationCircleOutline className="text-2xl" />
        </Link>
      </div>
    </div>
  );
}

export default ThreadHeader;
