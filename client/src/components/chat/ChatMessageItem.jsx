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
  const hasMedia = Boolean(msg.media);
  const emojiOnly = !hasMedia && isEmojiOnly(msg.text);

  return (
    <div
      className={`flex flex-col group ${
        isMine ? "items-end" : "items-start"
      } animate-in fade-in duration-150`}
    >
      <div
        className={`relative flex items-end space-x-1.5 max-w-[85%] sm:max-w-[70%] ${
          isMine ? "flex-row-reverse space-x-reverse" : "flex-row"
        }`}
      >
        {/* MEDIA MESSAGE: Clean rounded media without enclosing bubble */}
        {hasMedia ? (
          <div className="flex flex-col space-y-1.5">
            <div className="rounded-2xl overflow-hidden max-h-80 shadow-xs border border-black/5 bg-gray-50">
              {msg.mediaType === "video" ? (
                <video
                  src={msg.media}
                  controls
                  playsInline
                  className="rounded-2xl max-h-80 w-full object-cover"
                />
              ) : (
                <img
                  src={msg.media}
                  alt="Attachment"
                  className="rounded-2xl max-h-80 w-full object-cover cursor-pointer hover:opacity-95 transition"
                  onClick={() => window.open(msg.media, "_blank")}
                />
              )}
            </div>

            {/* Optional caption if media has text */}
            {msg.text && (
              <div
                className={`px-4 py-2.5 text-sm leading-relaxed break-words shadow-2xs ${
                  isMine
                    ? "bg-gradient-to-r from-[#7000FF] via-[#A800E0] to-[#E1306C] text-white rounded-[22px] rounded-br-[4px]"
                    : "bg-[#EFEFEF] text-gray-900 rounded-[22px] rounded-bl-[4px]"
                }`}
              >
                <p className="text-xs sm:text-sm">{renderMessageContent(msg.text, isMine)}</p>
              </div>
            )}
          </div>
        ) : emojiOnly ? (
          /* EMOJI-ONLY MESSAGE: Floating large emojis with zero bubble background */
          <div className="py-1 px-1 select-none">
            <span className="text-4xl sm:text-5xl leading-none inline-block">
              {msg.text}
            </span>
          </div>
        ) : (
          /* REGULAR TEXT MESSAGE: Standard Instagram message bubble */
          <div
            className={`px-4 py-2.5 text-sm leading-relaxed break-words shadow-2xs ${
              isMine
                ? "bg-gradient-to-r from-[#7000FF] via-[#A800E0] to-[#E1306C] text-white rounded-[22px] rounded-br-[4px]"
                : "bg-[#EFEFEF] text-gray-900 rounded-[22px] rounded-bl-[4px]"
            }`}
          >
            <p className="text-xs sm:text-sm leading-relaxed break-words">
              {renderMessageContent(msg.text, isMine)}
            </p>
          </div>
        )}

        {/* Hover Delete Action (for sender only) */}
        {isMine && onDeleteMessage && (
          <button
            type="button"
            onClick={() => onDeleteMessage(msg._id || msg.id)}
            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 p-1 transition cursor-pointer self-center"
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
