import { Link } from "react-router-dom";
import { IoChevronBack, IoChevronDown } from "react-icons/io5";
import { FiMaximize2 } from "react-icons/fi";
import Avatar from "../common/Avatar";
import { useSocket } from "../../context/useSocket";

export function DrawerThreadHeader({ conversationId, participant, username, onBack, onMaximize, onMinimize }) {
  const { isOnline, typingUsers } = useSocket();
  const participantId = participant?._id || participant?.id;
  const isTyping = String(typingUsers[conversationId]?.senderId) === String(participantId);

  return (
    <div className="flex items-center justify-between px-3.5 py-3 border-b border-gray-200 bg-white">
      <div className="flex items-center space-x-2.5 min-w-0">
        <button
          type="button"
          onClick={onBack}
          className="p-1 text-gray-700 transition rounded-full cursor-pointer hover:text-black"
          title="Back to all messages"
        >
          <IoChevronBack className="text-xl" />
        </button>

        <div className="flex-shrink-0 w-8 h-8 overflow-hidden rounded-full">
          <Avatar
            src={participant?.profilePic}
            alt={username}
            gender={participant?.gender}
            username={username}
            className="object-cover w-full h-full rounded-full"
          />
        </div>

        <div className="flex flex-col min-w-0">
          <Link
            to={`/profile/${participant?._id || ""}`}
            className="font-bold text-xs text-gray-900 hover:underline truncate max-w-[140px]"
          >
            {username}
          </Link>
          <span className="text-xs leading-normal min-h-[16px] flex items-center space-x-1">
            {isTyping ? (
              <span className="text-[#0095F6] font-semibold flex items-center space-x-1 animate-pulse">
                <span>typing...</span>
              </span>
            ) : isOnline(participantId) ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block flex-shrink-0" />
                <span className="font-medium text-emerald-600">Active</span>
              </>
            ) : (
              <span className="text-gray-400">Offline</span>
            )}
          </span>
        </div>
      </div>

      <div className="flex items-center space-x-1 text-gray-600">
        <button
          type="button"
          onClick={onMaximize}
          className="p-1.5 hover:text-black rounded-lg hover:bg-gray-100 transition cursor-pointer"
          title="Open in full screen"
        >
          <FiMaximize2 className="text-[17px]" />
        </button>
        <button
          type="button"
          onClick={onMinimize}
          className="p-1.5 hover:text-black rounded-lg hover:bg-gray-100 transition cursor-pointer"
          title="Minimize"
        >
          <IoChevronDown className="text-xl" />
        </button>
      </div>
    </div>
  );
}

export default DrawerThreadHeader;
