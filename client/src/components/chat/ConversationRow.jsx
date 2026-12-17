import { useSelector } from "react-redux";
import Avatar from "../common/Avatar";
import { usersSelector } from "../../redux/slices/usersSlice";
import { useSocket } from "../../context/useSocket";
import { formatTimeAgo } from "../../utils";

const STYLES = {
  regular: {
    row: "px-5 py-3.5",
    gap: "space-x-3.5",
    avatar: "w-14 h-14",
    online: "bottom-0.5 right-0.5 w-3.5 h-3.5",
    name: "text-sm",
    readName: "font-medium text-gray-900",
    meta: "space-x-1.5",
    preview: "text-xs max-w-[170px]",
    unreadPreview: "font-semibold text-black",
    time: "text-[11px]",
    typing: "text-xs",
    dot: "w-2.5 h-2.5",
  },
  compact: {
    row: "px-3.5 py-3",
    gap: "space-x-3",
    avatar: "w-12 h-12",
    online: "bottom-0 right-0 w-3 h-3",
    name: "text-xs",
    readName: "font-semibold text-gray-800",
    meta: "space-x-1",
    preview: "text-[11px] max-w-[150px]",
    unreadPreview: "font-bold text-black",
    time: "text-[10px]",
    typing: "text-[11px]",
    dot: "w-2 h-2",
  },
};

const previewText = ({ text, media, mediaType } = {}) => {
  if (text) return text;
  if (!media) return "Started a chat";
  return mediaType === "video" ? "Sent a video" : "Sent a photo";
};

export function ConversationRow({
  conversation,
  onClick,
  compact = false,
  isSelected = false,
  storyGroup,
  onOpenStory,
}) {
  const { userId: currentUserId } = useSelector(usersSelector);
  const { isOnline, typingUsers } = useSocket();
  const style = STYLES[compact ? "compact" : "regular"];

  const participant = conversation.participant;
  const participantId = participant?._id || participant?.id;
  const username = participant?.username || participant?.name || "User";
  const sender = conversation.lastMessage?.sender;
  const hasUnread =
    String(sender?._id || sender) !== String(currentUserId) && (conversation.unreadCount || 0) > 0;
  const isTyping = String(typingUsers[conversation._id]?.senderId) === String(participantId);

  const avatar = (
    <Avatar
      src={participant?.profilePic}
      alt={username}
      gender={participant?.gender}
      username={username}
      className={`w-full h-full rounded-full object-cover ${
        storyGroup ? "border-2 border-white bg-white" : ""
      }`}
    />
  );

  return (
    <div
      onClick={onClick}
      className={`flex items-center justify-between ${style.row} hover:bg-[#FAFAFA] transition cursor-pointer ${
        isSelected ? "bg-[#EFEFEF]/80" : ""
      }`}
    >
      <div className={`flex items-center flex-1 min-w-0 ${style.gap}`}>
        <div className="relative flex-shrink-0">
          {storyGroup ? (
            <div
              onClick={(e) => {
                e.stopPropagation();
                onOpenStory(storyGroup);
              }}
              className={`${style.avatar} rounded-full p-[2px] ig-story-ring cursor-pointer hover:scale-105 transition-transform`}
            >
              {avatar}
            </div>
          ) : (
            <div className={`${style.avatar} rounded-full overflow-hidden`}>{avatar}</div>
          )}
          {isOnline(participantId) && (
            <span
              className={`absolute ${style.online} bg-[#10B981] border-2 border-white rounded-full shadow-xs ring-1 ring-black/5`}
              title="Active now"
            />
          )}
        </div>

        <div className="flex flex-col flex-1 min-w-0 leading-snug">
          <span
            className={`truncate ${style.name} ${hasUnread ? "font-bold text-gray-900" : style.readName}`}
          >
            {username}
          </span>
          <div className={`flex items-center mt-0.5 ${style.meta}`}>
            {isTyping ? (
              <span className={`${style.typing} text-[#0095F6] font-semibold animate-pulse`}>
                Typing...
              </span>
            ) : (
              <>
                <span
                  className={`truncate ${style.preview} ${hasUnread ? style.unreadPreview : "text-gray-500"}`}
                >
                  {previewText(conversation.lastMessage)}
                </span>
                <span className={`${style.time} text-gray-400 flex-shrink-0`}>
                  • {formatTimeAgo(conversation.updatedAt || conversation.createdAt)}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {hasUnread && <div className={`${style.dot} rounded-full bg-[#0095F6] ml-2 flex-shrink-0`} />}
    </div>
  );
}

export default ConversationRow;
