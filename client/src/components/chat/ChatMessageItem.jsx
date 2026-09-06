import { IoTrashOutline } from "react-icons/io5";
import { formatTimeAgo } from "../../utils";

// Helper to check if message contains only emojis
function isEmojiOnly(text) {
  if (!text || typeof text !== "string") return false;
  const trimmed = text.trim();
  if (!trimmed) return false;
  const nonEmoji = trimmed.replace(
    /(\p{Extended_Pictographic}|\p{Emoji_Presentation}|\p{Emoji_Modifier}|\p{Emoji_Component}|\uFE0F|\u200D|\s)/gu,
    ""
  );
  return nonEmoji.length === 0;
}

// Helper to render message text with clickable URLs
function renderMessageContent(text, isMine) {
  if (!text) return null;

  const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
  const parts = text.split(urlRegex);

  return parts.map((part, index) => {
    if (part.match(urlRegex)) {
      const href = part.startsWith("http") ? part : `https://${part}`;
      return (
        <a
          key={index}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={`underline break-all font-medium transition ${
            isMine
              ? "text-white underline hover:text-white/80"
              : "text-[#0095F6] hover:text-[#1877F2]"
          }`}
        >
          {part}
        </a>
      );
    }
    return part;
  });
}

export function ChatMessageItem({
  msg,
  isMine,
  isLatestSent,
  onDeleteMessage,
}) {
  const emojiOnly = isEmojiOnly(msg.text);

  return (
    <div
      className={`flex flex-col group ${
        isMine ? "items-end" : "items-start"
      } animate-in fade-in duration-150`}
    >
      <div
        className={`relative flex items-center space-x-1.5 max-w-[85%] sm:max-w-[70%] ${
          isMine ? "flex-row-reverse space-x-reverse" : "flex-row"
        }`}
      >
        {/* Message Bubble */}
        <div
          className={`px-4 py-2.5 text-sm leading-relaxed break-words shadow-2xs ${
            isMine
              ? "bg-gradient-to-r from-[#7000FF] via-[#A800E0] to-[#E1306C] text-white rounded-[22px] rounded-br-[4px]"
              : "bg-[#EFEFEF] text-gray-900 rounded-[22px] rounded-bl-[4px]"
          } ${emojiOnly && !msg.media ? "bg-none! bg-transparent! shadow-none! px-1! py-0.5!" : ""}`}
        >
          {/* Media Attachment */}
          {msg.media && (
            <div className="mb-1.5 rounded-xl overflow-hidden max-h-72">
              {msg.mediaType === "video" ? (
                <video
                  src={msg.media}
                  controls
                  className="rounded-xl max-h-72 w-full object-cover"
                />
              ) : (
                <img
                  src={msg.media}
                  alt="Attachment"
                  className="rounded-xl max-h-72 w-full object-cover cursor-pointer hover:opacity-95 transition"
                  onClick={() => window.open(msg.media, "_blank")}
                />
              )}
            </div>
          )}

          {/* Text */}
          {msg.text && (
            <p
              className={`leading-relaxed ${
                emojiOnly
                  ? "text-3xl sm:text-4xl py-1"
                  : "text-xs sm:text-sm"
              }`}
            >
              {renderMessageContent(msg.text, isMine)}
            </p>
          )}
        </div>

        {/* Hover Delete Action (for sender only) */}
        {isMine && onDeleteMessage && (
          <button
            type="button"
            onClick={() => onDeleteMessage(msg._id)}
            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 p-1 transition cursor-pointer"
            title="Unsend message"
            aria-label="Unsend message"
          >
            <IoTrashOutline className="text-base" />
          </button>
        )}
      </div>

      {/* Timestamp & Read Receipt */}
      <div
        className={`text-[10px] text-gray-400 mt-1 flex items-center space-x-1 ${
          isMine ? "pr-1" : "pl-1"
        }`}
      >
        <span>{formatTimeAgo(msg.createdAt)}</span>
        {isLatestSent && msg.seen && (
          <span className="text-gray-500 font-medium ml-1">
            • Seen
          </span>
        )}
      </div>
    </div>
  );
}

export default ChatMessageItem;
