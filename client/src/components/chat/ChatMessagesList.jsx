import { useState, useRef, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { IoChevronDown } from "react-icons/io5";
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
  messagesContainerRef: externalContainerRef,
  messagesEndRef: externalEndRef,
  handleScroll: externalHandleScroll,
  compact = false,
  emptyText,
}) {
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const internalContainerRef = useRef(null);
  const internalEndRef = useRef(null);
  const containerRef = externalContainerRef || internalContainerRef;
  const endRef = externalEndRef || internalEndRef;

  const isNearBottomRef = useRef(true);
  const prevMessagesLengthRef = useRef(0);
  const initialScrollDoneRef = useRef(false);

  const isTyping =
    typingUsers[activeConversationId]?.senderId?.toString() ===
    (activeParticipant?._id || activeParticipant?.id)?.toString();

  const lastSentMessageIndex = messages
    .map((m) => (m.sender?._id || m.sender)?.toString())
    .lastIndexOf(currentUserId?.toString());

  const scrollToBottom = useCallback((behavior = "smooth") => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior,
      });
    }
    if (endRef.current) {
      endRef.current.scrollIntoView({ behavior });
    }
  }, [containerRef, endRef]);

  // Handle scroll position and toggle floating scroll-to-bottom button
  const handleScroll = (e) => {
    if (externalHandleScroll) {
      externalHandleScroll(e);
    }
    const container = containerRef.current;
    if (!container) return;
    const isNear = container.scrollHeight - container.scrollTop - container.clientHeight < 160;
    isNearBottomRef.current = isNear;
    setShowScrollBottom(!isNear);
  };

  // Reset scroll state on conversation switch
  useEffect(() => {
    initialScrollDoneRef.current = false;
    setShowScrollBottom(false);
    isNearBottomRef.current = true;
    prevMessagesLengthRef.current = 0;
  }, [activeConversationId]);

  // Reliably scroll to the last message on chat open and on new incoming/sent messages
  useEffect(() => {
    if (!activeConversationId) return;

    if (!initialScrollDoneRef.current && messages.length > 0) {
      initialScrollDoneRef.current = true;
      scrollToBottom("auto");
      const rAF = requestAnimationFrame(() => scrollToBottom("auto"));
      const t1 = setTimeout(() => scrollToBottom("auto"), 80);
      const t2 = setTimeout(() => scrollToBottom("auto"), 260);
      return () => {
        cancelAnimationFrame(rAF);
        clearTimeout(t1);
        clearTimeout(t2);
      };
    } else if (messages.length > prevMessagesLengthRef.current) {
      if (isNearBottomRef.current) {
        scrollToBottom("smooth");
      }
    }
    prevMessagesLengthRef.current = messages.length;
  }, [messages, activeConversationId, scrollToBottom]);

  // Auto-reveal typing indicator when partner starts typing
  useEffect(() => {
    if (isTyping && isNearBottomRef.current) {
      const timer = setTimeout(() => {
        if (endRef.current) {
          endRef.current.scrollIntoView({ behavior: "smooth" });
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isTyping, endRef]);

  return (
    <div className="relative flex-1 flex flex-col h-full min-h-0 overflow-hidden bg-white">
      {/* Scrollable messages feed */}
      <div
        ref={containerRef}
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

        {/* Live Typing Indicator: Fully visible without cut-off */}
        {isTyping && (
          <div className="flex items-center space-x-2 py-2 px-1 my-1 flex-shrink-0 animate-in fade-in duration-200">
            <div className="bg-[#EFEFEF] px-4 py-2.5 rounded-2xl rounded-bl-sm flex items-center space-x-1.5 shadow-2xs">
              <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
              <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
              <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" />
            </div>
            <span className="text-xs text-gray-500 font-medium">typing...</span>
          </div>
        )}

        <div ref={endRef} className="h-1 w-full flex-shrink-0" />
      </div>

      {/* Floating Scroll to Bottom Down Button on Right Side */}
      {showScrollBottom && (
        <button
          type="button"
          onClick={() => {
            scrollToBottom("smooth");
            setShowScrollBottom(false);
          }}
          className={`absolute ${
            compact ? "bottom-3 right-3 w-8 h-8 text-base" : "bottom-4 right-4 w-10 h-10 text-xl"
          } rounded-full bg-white/95 backdrop-blur-md border border-gray-200/90 text-gray-700 hover:text-black shadow-lg hover:shadow-xl flex items-center justify-center transition-all duration-200 active:scale-90 cursor-pointer z-20 animate-in fade-in zoom-in-90`}
          title="Scroll to latest message"
          aria-label="Scroll to latest message"
        >
          <IoChevronDown className="translate-y-0.5" />
        </button>
      )}
    </div>
  );
}

export default ChatMessagesList;
