import { Link } from "react-router-dom";
import Avatar from "../common/Avatar";
import ChatMessageItem from "./ChatMessageItem";

export function ChatMessagesList({
  messages = [],
  currentUserId,
  loadingMessages = false,
  activeParticipant,
  activeUsername,
  activeConversationId,
  typingUsers = {},
  onUnsendMessage,
  messagesContainerRef,
  messagesEndRef,
  handleScroll,
  compact = false,
  emptyText,
}) {
  const isTyping =
    typingUsers[activeConversationId]?.senderId?.toString() ===
    (activeParticipant?._id || activeParticipant?.id)?.toString();

  const lastSentMessageIndex = messages
    .map((m) => (m.sender?._id || m.sender)?.toString())
    .lastIndexOf(currentUserId?.toString());

  return (
    <div
      ref={messagesContainerRef}
      onScroll={handleScroll}
      className={`flex-1 overflow-y-auto ${
        compact ? "p-3.5 space-y-2.5" : "px-5 py-4 space-y-3"
      } bg-white scrollbar-none flex flex-col`}
    >
      {/* Profile Card Banner at top of chat */}
      <div
        className={`flex flex-col items-center text-center border-b border-gray-100 ${
          compact ? "py-4 mb-2" : "py-8 mb-4"
        }`}
      >
        <div
          className={`${
            compact ? "w-16 h-16 mb-2" : "w-24 h-24 mb-3"
          } rounded-full overflow-hidden`}
        >
          <Avatar
            src={activeParticipant?.profilePic}
            alt={activeUsername}
            gender={activeParticipant?.gender}
            username={activeUsername}
            className="w-full h-full object-cover"
          />
        </div>
        <h3
          className={`font-bold text-gray-900 ${
            compact ? "text-xs" : "text-lg"
          }`}
        >
          {activeParticipant?.name || activeUsername}
        </h3>
        <p className={`${compact ? "text-[10px]" : "text-xs"} text-gray-500 mt-0.5`}>
          {activeUsername} • Socialgram
        </p>
        <Link
          to={`/profile/${activeParticipant?._id || ""}`}
          className={`mt-3 bg-[#EFEFEF] hover:bg-[#DBDBDB] text-gray-900 font-semibold ${
            compact ? "text-[11px] px-3 py-1" : "text-xs px-4 py-1.5"
          } rounded-lg transition`}
        >
          View profile
        </Link>
      </div>

      {/* Loading state */}
      {loadingMessages && messages.length === 0 ? (
        <div
          className={`${
            compact ? "py-8" : "py-12"
          } text-center text-xs text-gray-400`}
        >
          Loading conversation history...
        </div>
      ) : messages.length > 0 ? (
        messages.map((msg, index) => {
          const isMine =
            (msg.sender?._id || msg.sender)?.toString() ===
            currentUserId?.toString();
          const isLatestSent = isMine && index === lastSentMessageIndex;

          return (
            <ChatMessageItem
              key={msg._id || index}
              msg={msg}
              isMine={isMine}
              isLatestSent={isLatestSent}
              onDeleteMessage={onUnsendMessage}
            />
          );
        })
      ) : (
        <div
          className={`${
            compact ? "py-8" : "py-12"
          } text-center text-xs text-gray-400`}
        >
          {emptyText || "No messages yet. Send a message to start chatting!"}
        </div>
      )}

      {/* Live Typing Indicator */}
      {isTyping && (
        <div className="flex items-center space-x-2 py-1 animate-in fade-in duration-150">
          <div className="bg-[#EFEFEF] px-3.5 py-2 rounded-full flex items-center space-x-1">
            <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
            <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
            <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" />
          </div>
          <span className="text-[11px] text-gray-400 italic">typing...</span>
        </div>
      )}

      <div ref={messagesEndRef} />
    </div>
  );
}

export default ChatMessagesList;
