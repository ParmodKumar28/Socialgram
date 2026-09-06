import { useState, useEffect, useRef, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import {
  IoClose,
  IoChevronBack,
  IoChevronDown,
  IoChevronUp,
  IoSearchOutline,
} from "react-icons/io5";
import { FiMaximize2 } from "react-icons/fi";
import { PiPaperPlaneTiltFill } from "react-icons/pi";
import { RiEditBoxLine } from "react-icons/ri";
import Avatar from "../common/Avatar";
import StoryViewerModal from "../story/StoryViewerModal";
import ChatMessagesList from "./ChatMessagesList";
import ChatInputBar from "./ChatInputBar";
import NewChatModal from "./NewChatModal";
import { usersSelector } from "../../redux/slices/usersSlice";
import {
  fetchConversationsAsync,
  getOrCreateConversationAsync,
  fetchMessagesAsync,
  sendMessageAsync,
  markSeenAsync,
  deleteMessageAsync,
  setActiveConversation,
  chatSelector,
} from "../../redux/slices/chatSlice";
import { useSocket } from "../../context/SocketContext";
import { formatTimeAgo } from "../../utils";

// Mobile Draggable Floating Action Button Component
function MobileDraggableChatFAB({ totalUnreadCount, onOpen }) {
  const [position, setPosition] = useState(() => {
    const initialX = typeof window !== "undefined" ? window.innerWidth - 64 : 300;
    const initialY = typeof window !== "undefined" ? window.innerHeight - 124 : 600;
    return { x: initialX, y: initialY };
  });

  const isDraggingRef = useRef(false);
  const dragStartPosRef = useRef({ x: 0, y: 0 });
  const elementStartPosRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleResize = () => {
      setPosition((prev) => {
        const maxX = window.innerWidth - 58;
        const maxY = window.innerHeight - 116;
        return {
          x: Math.min(Math.max(10, prev.x), maxX),
          y: Math.min(Math.max(56, prev.y), maxY),
        };
      });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleTouchStart = (e) => {
    const touch = e.touches[0];
    isDraggingRef.current = false;
    dragStartPosRef.current = { x: touch.clientX, y: touch.clientY };
    elementStartPosRef.current = { ...position };
  };

  const handleTouchMove = (e) => {
    const touch = e.touches[0];
    const dx = touch.clientX - dragStartPosRef.current.x;
    const dy = touch.clientY - dragStartPosRef.current.y;

    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      isDraggingRef.current = true;
    }

    if (isDraggingRef.current) {
      if (e.cancelable) e.preventDefault();
      const maxX = window.innerWidth - 58;
      const maxY = window.innerHeight - 116;
      const newX = Math.min(Math.max(10, elementStartPosRef.current.x + dx), maxX);
      const newY = Math.min(Math.max(56, elementStartPosRef.current.y + dy), maxY);
      setPosition({ x: newX, y: newY });
    }
  };

  const handleTouchEnd = () => {
    if (!isDraggingRef.current) {
      onOpen();
    }
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 60);
  };

  return (
    <div
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        touchAction: "none",
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="md:hidden fixed top-0 left-0 z-40 w-12 h-12 rounded-full bg-white/95 backdrop-blur-xl border border-gray-200/90 shadow-[0_4px_24px_rgba(0,0,0,0.22)] flex items-center justify-center cursor-grab active:cursor-grabbing active:scale-95 transition-transform duration-75 select-none"
      title="Drag anywhere or tap to Open Messages"
      aria-label="Open Messages"
    >
      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#833AB4] via-[#FD1D1D] to-[#F77737] flex items-center justify-center text-white shadow-xs pointer-events-none">
        <PiPaperPlaneTiltFill className="text-base translate-x-[0.5px] -translate-y-[0.5px]" />
      </div>
      {totalUnreadCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-[#FF3040] text-white text-[10px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center ring-2 ring-white shadow-sm animate-pulse pointer-events-none">
          {totalUnreadCount}
        </span>
      )}
    </div>
  );
}

export function QuickChatDrawer() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { signedUser, userId: currentUserId } = useSelector(usersSelector);
  const {
    conversations = [],
    messages = [],
    loadingConversations,
    loadingMessages,
    sendingMessage,
  } = useSelector(chatSelector);

  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedChat, setSelectedChat] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [messageText, setMessageText] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [activeStoryGroup, setActiveStoryGroup] = useState(null);

  const messagesContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const prevChatIdRef = useRef(null);
  const prevMessagesLengthRef = useRef(0);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const {
    isOnline,
    typingUsers,
    sendTyping,
    sendStopTyping,
    sendMarkSeen,
    joinConversation,
    leaveConversation,
  } = useSocket();

  // Total unread count across conversations
  const totalUnreadCount = conversations.reduce(
    (acc, conv) => acc + (conv.unreadCount || 0),
    0
  );

  const participant =
    selectedChat?.participant ||
    selectedChat?.participants?.find(
      (p) => (p?._id || p)?.toString() !== currentUserId?.toString()
    ) ||
    selectedChat?.participants?.[0] ||
    null;
  const participantName =
    participant?.username || participant?.name || "User";

  // Fetch conversations on mount & when expanded
  useEffect(() => {
    dispatch(fetchConversationsAsync());
  }, [dispatch]);

  useEffect(() => {
    if (isExpanded) {
      dispatch(fetchConversationsAsync());
    }
  }, [isExpanded, dispatch]);

  // Synchronize active conversation with Redux so socket messages, seen status, and toasts work correctly
  useEffect(() => {
    if (isExpanded && selectedChat?._id) {
      dispatch(setActiveConversation(selectedChat));
    } else {
      dispatch(setActiveConversation(null));
    }
  }, [isExpanded, selectedChat, dispatch]);

  // Load messages and join room when selectedChat changes
  useEffect(() => {
    if (selectedChat?._id && isExpanded) {
      joinConversation(selectedChat._id);
      dispatch(fetchMessagesAsync(selectedChat._id));
      dispatch(markSeenAsync(selectedChat._id));

      const recipientId = participant?._id || participant?.id;
      if (recipientId) {
        sendMarkSeen({ conversationId: selectedChat._id, recipientId });
      }

      return () => {
        leaveConversation(selectedChat._id);
      };
    }
  }, [selectedChat?._id, isExpanded, participant?._id, participant?.id, dispatch, joinConversation, leaveConversation, sendMarkSeen]);

  // Automatically mark incoming messages as seen in real-time when chat is open and active
  useEffect(() => {
    if (!isExpanded || !selectedChat?._id || messages.length === 0) return;

    const lastMsg = messages[messages.length - 1];
    if (!lastMsg) return;

    const senderId = (lastMsg.sender?._id || lastMsg.sender)?.toString();
    const myId = currentUserId?.toString();

    // If the latest message is from the conversation partner and not yet marked seen
    if (senderId && senderId !== myId && !lastMsg.seen) {
      dispatch(markSeenAsync(selectedChat._id));
      const recipientId = participant?._id || participant?.id || senderId;
      if (recipientId) {
        sendMarkSeen({ conversationId: selectedChat._id, recipientId });
      }
    }
  }, [
    messages,
    isExpanded,
    selectedChat?._id,
    currentUserId,
    participant?._id,
    participant?.id,
    dispatch,
    sendMarkSeen,
  ]);

  // Handle scroll position to avoid jumping when user has scrolled up
  const handleScroll = useCallback(() => {
    if (!messagesContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
    isNearBottomRef.current = scrollHeight - scrollTop - clientHeight < 120;
  }, []);

  const scrollToBottom = useCallback((behavior = "smooth") => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior,
      });
    }
  }, []);

  // Smart scroll effect: only scroll down when opening new chat or when a new message arrives and user is near bottom
  useEffect(() => {
    if (!selectedChat?._id) {
      prevChatIdRef.current = null;
      prevMessagesLengthRef.current = 0;
      return;
    }

    const isNewChat = prevChatIdRef.current !== selectedChat._id;
    const hasNewMessage = messages.length > prevMessagesLengthRef.current;

    if (isNewChat) {
      prevChatIdRef.current = selectedChat._id;
      isNearBottomRef.current = true;
      setTimeout(() => scrollToBottom("auto"), 60);
    } else if (hasNewMessage && isNearBottomRef.current) {
      scrollToBottom("smooth");
    }

    prevMessagesLengthRef.current = messages.length;
  }, [messages, selectedChat?._id, scrollToBottom]);

  // File selection
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setFilePreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    if (filePreview) URL.revokeObjectURL(filePreview);
    setFilePreview(null);
  };

  // Text input with typing indicator
  const handleInputChange = (e) => {
    const text = e.target.value;
    setMessageText(text);

    const recipientId = participant?._id || participant?.id;
    if (selectedChat?._id && recipientId) {
      sendTyping({
        conversationId: selectedChat._id,
        recipientId,
        username: signedUser?.username,
      });

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        sendStopTyping({
          conversationId: selectedChat._id,
          recipientId,
        });
      }, 2000);
    }
  };

  // Send message
  const handleSendMessage = async (textToSend = null) => {
    const text = textToSend !== null ? textToSend : messageText.trim();
    if ((!text && !selectedFile) || sendingMessage) return;

    const recipientId = participant?._id || participant?.id;
    if (!recipientId) return;

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (selectedChat?._id) {
      sendStopTyping({
        conversationId: selectedChat._id,
        recipientId,
      });
    }

    const formData = new FormData();
    formData.append("recipientId", recipientId);
    if (text) {
      formData.append("text", text);
    }
    if (selectedFile) {
      formData.append("media", selectedFile);
      formData.append(
        "mediaType",
        selectedFile.type.startsWith("video") ? "video" : "image"
      );
    }

    setMessageText("");
    handleRemoveFile();
    setShowEmoji(false);

    try {
      await dispatch(sendMessageAsync(formData)).unwrap();
      setTimeout(() => scrollToBottom("smooth"), 50);
    } catch {
      setMessageText(text);
    }
  };

  const handleSendHeart = () => {
    handleSendMessage("❤️");
  };

  const handleUnsendMessage = async (messageId) => {
    if (window.confirm("Unsend this message?")) {
      try {
        await dispatch(deleteMessageAsync(messageId)).unwrap();
        dispatch(fetchConversationsAsync());
      } catch (err) {
        console.error("Failed to unsend message:", err);
      }
    }
  };

  const handleSelectUserToChat = async (user) => {
    setShowNewChat(false);
    const uid = user?._id || user?.id;
    if (!uid) return;
    try {
      const res = await dispatch(getOrCreateConversationAsync(uid)).unwrap();
      if (res?._id) {
        setSelectedChat(res);
        dispatch(setActiveConversation(res));
        dispatch(fetchMessagesAsync(res._id));
      }
    } catch (err) {
      console.error("Failed to start chat:", err);
    }
  };

  const filteredConversations = conversations.filter((conv) => {
    const uname = conv.participant?.username || "";
    const name = conv.participant?.name || "";
    return (
      uname.toLowerCase().includes(searchQuery.toLowerCase()) ||
      name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <>
      {/* ========================================================
          COLLAPSED STATE: 
          1. Mobile: Floating Circular FAB above bottom footer
          2. Desktop: Floating Chip / Pill Widget
         ======================================================== */}
      {!isExpanded && (
        <>
          {/* Mobile Draggable Floating Action Button */}
          <MobileDraggableChatFAB
            totalUnreadCount={totalUnreadCount}
            onOpen={() => setIsExpanded(true)}
          />

          {/* Desktop Floating Pill Widget */}
          <div
            onClick={() => setIsExpanded(true)}
            className="hidden md:flex fixed bottom-5 right-6 sm:right-8 z-40 bg-white/95 backdrop-blur-md border border-gray-200/90 hover:border-gray-400 shadow-[0_4px_24px_rgba(0,0,0,0.12)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.18)] rounded-full px-4 py-2.5 items-center space-x-3 cursor-pointer transition-all duration-200 select-none group active:scale-95"
            title="Open Messages"
          >
            <div className="relative flex items-center">
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#833AB4] via-[#FD1D1D] to-[#F77737] flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform">
                <PiPaperPlaneTiltFill className="text-sm translate-x-[0.5px] -translate-y-[0.5px]" />
              </div>
              {totalUnreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#FF3040] text-white text-[9px] font-bold rounded-full h-3.5 min-w-3.5 px-1 flex items-center justify-center ring-2 ring-white animate-pulse">
                  {totalUnreadCount}
                </span>
              )}
            </div>

            <span className="text-xs font-bold tracking-tight text-gray-900 sm:text-sm">
              Messages
            </span>

            <div className="flex items-center space-x-1.5 pl-1 border-l border-gray-200/80">
              <div className="w-6 h-6 overflow-hidden border border-gray-200 rounded-full">
                <Avatar
                  src={signedUser?.profilePic}
                  alt={signedUser?.username}
                  gender={signedUser?.gender}
                  username={signedUser?.username}
                  className="object-cover w-full h-full"
                />
              </div>
              <IoChevronUp className="text-xs text-gray-400 transition group-hover:text-black" />
            </div>
          </div>
        </>
      )}

      {/* ========================================================
          EXPANDED STATE: Floating Messenger Dock
         ======================================================== */}
      {isExpanded && (
        <>
          {/* Mobile Backdrop Overlay */}
          <div
            onClick={() => setIsExpanded(false)}
            className="md:hidden fixed inset-0 bg-black/40 z-[55] backdrop-blur-[1px] animate-in fade-in duration-150"
          />

          <div className="flex fixed bottom-0 right-0 sm:right-10 z-[60] w-full sm:w-[380px] h-[85vh] sm:h-[520px] max-h-[85vh] bg-white rounded-t-2xl shadow-[0_-8px_32px_rgba(0,0,0,0.18)] border border-gray-300 flex-col overflow-hidden animate-in slide-in-from-bottom duration-200 select-none">
            {/* VIEW 1: Active Chat Inside Dock */}
            {selectedChat ? (
              <div className="flex flex-col flex-1 h-full overflow-hidden bg-white">
                {/* Header */}
                <div className="flex items-center justify-between px-3.5 py-3 border-b border-gray-200 bg-white">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedChat(null);
                        dispatch(setActiveConversation(null));
                      }}
                      className="p-1 text-gray-700 transition rounded-full cursor-pointer hover:text-black"
                      title="Back to all messages"
                    >
                      <IoChevronBack className="text-xl" />
                    </button>

                    <div className="flex-shrink-0 w-8 h-8 overflow-hidden rounded-full">
                      <Avatar
                        src={participant?.profilePic}
                        alt={participantName}
                        gender={participant?.gender}
                        username={participantName}
                        className="object-cover w-full h-full rounded-full"
                      />
                    </div>

                    <div className="flex flex-col min-w-0">
                      <Link
                        to={`/profile/${participant?._id || ""}`}
                        className="font-bold text-xs text-gray-900 hover:underline truncate max-w-[140px]"
                      >
                        {participantName}
                      </Link>
                      <span className="text-xs leading-normal min-h-[16px] flex items-center space-x-1">
                        {typingUsers[selectedChat?._id]?.senderId?.toString() ===
                        (participant?._id || participant?.id)?.toString() ? (
                          <span className="text-[#0095F6] font-semibold flex items-center space-x-1 animate-pulse">
                            <span>typing...</span>
                          </span>
                        ) : isOnline(participant?._id || participant?.id) ? (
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
                      onClick={() => {
                        if (selectedChat?._id) {
                          navigate(`/messages/${selectedChat._id}`);
                        } else if (participant?._id) {
                          navigate(`/messages?user=${participant._id}`);
                        } else {
                          navigate("/messages");
                        }
                        setIsExpanded(false);
                      }}
                      className="p-1.5 hover:text-black rounded-lg hover:bg-gray-100 transition cursor-pointer"
                      title="Open in full screen"
                    >
                      <FiMaximize2 className="text-[17px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsExpanded(false)}
                      className="p-1.5 hover:text-black rounded-lg hover:bg-gray-100 transition cursor-pointer"
                      title="Minimize"
                    >
                      <IoChevronDown className="text-xl" />
                    </button>
                  </div>
                </div>

                {/* Messages Stream Component */}
                <ChatMessagesList
                  messages={messages}
                  currentUserId={currentUserId}
                  loadingMessages={loadingMessages}
                  activeParticipant={participant}
                  activeUsername={participantName}
                  activeConversationId={selectedChat?._id}
                  typingUsers={typingUsers}
                  onUnsendMessage={handleUnsendMessage}
                  messagesContainerRef={messagesContainerRef}
                  messagesEndRef={messagesEndRef}
                  handleScroll={handleScroll}
                  compact={true}
                  emptyText="No messages yet. Say hello!"
                />

                {/* Message Input Pill Form */}
                <ChatInputBar
                  messageText={messageText}
                  setMessageText={setMessageText}
                  handleInputChange={handleInputChange}
                  handleSendMessage={handleSendMessage}
                  handleSendHeart={handleSendHeart}
                  selectedFile={selectedFile}
                  filePreview={filePreview}
                  handleFileChange={handleFileChange}
                  handleRemoveFile={handleRemoveFile}
                  sendingMessage={sendingMessage}
                  showEmoji={showEmoji}
                  setShowEmoji={setShowEmoji}
                  messageInputRef={inputRef}
                  fileInputRef={fileInputRef}
                  compact={true}
                />
              </div>
            ) : (
              /* VIEW 2: Conversation List View Inside Dock */
              <div className="flex flex-col flex-1 h-full overflow-hidden bg-white">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200">
                  <div className="flex items-center space-x-1.5 cursor-pointer">
                    <h3 className="text-sm font-bold text-gray-900 truncate">
                      {signedUser?.username || "messages"}
                    </h3>
                    <IoChevronDown className="text-xs text-gray-600" />
                  </div>

                  <div className="flex items-center space-x-1 text-gray-700">
                    <button
                      type="button"
                      onClick={() => setShowNewChat(true)}
                      className="p-1.5 hover:text-black rounded-full hover:bg-gray-100 transition cursor-pointer"
                      title="New Message"
                    >
                      <RiEditBoxLine className="text-xl" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigate("/messages");
                        setIsExpanded(false);
                      }}
                      className="p-1.5 text-gray-700 hover:text-black rounded-lg hover:bg-gray-100 transition cursor-pointer"
                      title="Open in full screen"
                    >
                      <FiMaximize2 className="text-[17px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsExpanded(false)}
                      className="p-1.5 text-gray-700 hover:text-black rounded-lg hover:bg-gray-100 transition cursor-pointer"
                      title="Minimize"
                    >
                      <IoChevronDown className="text-xl" />
                    </button>
                  </div>
                </div>

                {/* Search Bar */}
                <div className="px-3.5 py-2.5 border-b border-gray-100">
                  <div className="flex items-center bg-[#EFEFEF] rounded-xl px-3 py-1.5 text-gray-500">
                    <IoSearchOutline className="flex-shrink-0 mr-2 text-sm" />
                    <input
                      type="text"
                      placeholder="Search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full text-xs text-gray-900 placeholder-gray-500 bg-transparent outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="text-gray-400 hover:text-black"
                      >
                        <IoClose className="text-xs" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Conversations Feed */}
                <div className="flex-1 overflow-y-auto divide-y divide-gray-50 scrollbar-none">
                  {loadingConversations && conversations.length === 0 ? (
                    <div className="py-12 text-xs text-center text-gray-400">
                      Loading conversations...
                    </div>
                  ) : filteredConversations.length > 0 ? (
                    filteredConversations.map((conv) => {
                      const convPart = conv.participant;
                      const uname =
                        convPart?.username || convPart?.name || "User";
                      const lastMsg =
                        conv.lastMessage?.text ||
                        (conv.lastMessage?.media
                          ? conv.lastMessage?.mediaType === "video"
                            ? "Sent a video"
                            : conv.lastMessage?.mediaType === "audio"
                            ? "Sent a voice message"
                            : "Sent a photo"
                          : "Started a chat");
                      const isLastMsgMine =
                        (conv.lastMessage?.sender?._id || conv.lastMessage?.sender)?.toString() ===
                        currentUserId?.toString();
                      const hasUnread = !isLastMsgMine && (conv.unreadCount || 0) > 0;
                      const isConvOnline = isOnline(convPart?._id || convPart?.id);
                      const isConvTyping =
                        typingUsers[conv._id]?.senderId?.toString() ===
                        (convPart?._id || convPart?.id)?.toString();

                      return (
                        <div
                          key={conv._id}
                          onClick={() => {
                            setSelectedChat(conv);
                            dispatch(setActiveConversation(conv));
                          }}
                          className="flex items-center justify-between px-3.5 py-3 hover:bg-[#FAFAFA] transition cursor-pointer"
                        >
                          <div className="flex items-center flex-1 min-w-0 space-x-3">
                            {/* Avatar with Online Green Dot */}
                            <div className="relative flex-shrink-0 w-12 h-12">
                              <div className="w-full h-full overflow-hidden rounded-full">
                                <Avatar
                                  src={convPart?.profilePic}
                                  alt={uname}
                                  gender={convPart?.gender}
                                  username={uname}
                                  className="object-cover w-full h-full rounded-full"
                                />
                              </div>
                              {isConvOnline && (
                                <span
                                  className="absolute bottom-0 right-0 w-3 h-3 bg-[#10B981] border-2 border-white rounded-full shadow-xs ring-1 ring-black/5"
                                  title="Active now"
                                />
                              )}
                            </div>

                            <div className="flex flex-col flex-1 min-w-0 leading-snug">
                              <span
                                className={`text-xs truncate ${
                                  hasUnread
                                    ? "font-bold text-gray-900"
                                    : "font-semibold text-gray-800"
                                }`}
                              >
                                {uname}
                              </span>
                              <div className="flex items-center space-x-1 mt-0.5">
                                {isConvTyping ? (
                                  <span className="text-[11px] text-[#0095F6] font-semibold flex items-center space-x-1 animate-pulse">
                                    <span>Typing...</span>
                                  </span>
                                ) : (
                                  <>
                                    <span
                                      className={`text-[11px] truncate max-w-[150px] ${
                                        hasUnread
                                          ? "font-bold text-black"
                                          : "text-gray-500"
                                      }`}
                                    >
                                      {lastMsg}
                                    </span>
                                    <span className="text-[10px] text-gray-400 flex-shrink-0">
                                      • {formatTimeAgo(conv.updatedAt || conv.createdAt)}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {hasUnread && (
                            <div className="w-2 h-2 rounded-full bg-[#0095F6] ml-2 flex-shrink-0" />
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="py-16 text-xs text-center text-gray-400">
                      {searchQuery ? "No chats found" : "No messages yet"}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* New Chat Modal */}
            {showNewChat && (
              <NewChatModal
                onClose={() => setShowNewChat(false)}
                onSelectUser={handleSelectUserToChat}
              />
            )}
          </div>
        </>
      )}

      {/* Story Viewer Modal */}
      {activeStoryGroup && (
        <StoryViewerModal
          storyGroups={[activeStoryGroup]}
          initialUserIndex={0}
          isOpen={true}
          onClose={() => setActiveStoryGroup(null)}
        />
      )}
    </>
  );
}

export default QuickChatDrawer;
