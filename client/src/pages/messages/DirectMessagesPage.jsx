import { useState, useEffect, useRef, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams, useParams, Link, useNavigate } from "react-router-dom";
import {
  IoPaperPlaneOutline,
  IoSearchOutline,
  IoClose,
  IoInformationCircleOutline,
  IoChevronBack,
  IoChevronDown,
  IoCallOutline,
  IoVideocamOutline,
} from "react-icons/io5";
import { RiEditBoxLine } from "react-icons/ri";
import Avatar from "../../components/common/Avatar";
import StoryViewerModal from "../../components/story/StoryViewerModal";
import NewChatModal from "../../components/chat/NewChatModal";
import ChatMessagesList from "../../components/chat/ChatMessagesList";
import ChatInputBar from "../../components/chat/ChatInputBar";
import { usersSelector } from "../../redux/slices/usersSlice";
import { useSocket } from "../../context/SocketContext";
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
import { storiesSelector } from "../../redux/slices/storiesSlice";
import { formatTimeAgo } from "../../utils";
import toast from "react-hot-toast";

export function DirectMessagesPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { chatId, userId: routeUserId } = useParams();
  const [searchParams] = useSearchParams();
  const targetUserId = searchParams.get("user") || routeUserId;

  const { signedUser, userId: currentUserId } = useSelector(usersSelector);
  const {
    conversations = [],
    activeConversation,
    messages = [],
    loadingConversations,
    loadingMessages,
    sendingMessage,
  } = useSelector(chatSelector);
  const { feedStories = [] } = useSelector(storiesSelector);

  const [messageText, setMessageText] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeStoryGroup, setActiveStoryGroup] = useState(null);

  const messagesContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const prevChatIdRef = useRef(null);
  const prevMessagesLengthRef = useRef(0);
  const fileInputRef = useRef(null);
  const messageInputRef = useRef(null);
  const {
    isOnline,
    typingUsers,
    sendTyping,
    sendStopTyping,
    sendMarkSeen,
    joinConversation,
    leaveConversation,
  } = useSocket();

  const typingTimeoutRef = useRef(null);

  const activeParticipant =
    activeConversation?.participant ||
    activeConversation?.participants?.find(
      (p) => (p?._id || p)?.toString() !== currentUserId?.toString()
    ) ||
    activeConversation?.participants?.[0] ||
    null;
  const activeUsername =
    activeParticipant?.username || activeParticipant?.name || "User";

  // Load user conversations on mount
  useEffect(() => {
    dispatch(fetchConversationsAsync());
  }, [dispatch]);

  // Handle chatId / targetUserId routing changes
  useEffect(() => {
    if (chatId && chatId !== "inbox") {
      const existing = conversations.find((c) => c._id === chatId);
      if (existing) {
        dispatch(setActiveConversation(existing));
        dispatch(fetchMessagesAsync(existing._id));
      } else {
        dispatch(fetchMessagesAsync(chatId)).then((res) => {
          if (res.payload?.messages) {
            const found = conversations.find((c) => c._id === chatId);
            if (found) {
              dispatch(setActiveConversation(found));
            } else {
              dispatch(setActiveConversation({ _id: chatId }));
            }
          }
        });
      }
    } else if (targetUserId && targetUserId !== currentUserId) {
      dispatch(getOrCreateConversationAsync(targetUserId)).then((res) => {
        if (res.payload?._id) {
          dispatch(setActiveConversation(res.payload));
          dispatch(fetchMessagesAsync(res.payload._id));
          navigate(`/messages/${res.payload._id}`, { replace: true });
        }
      });
    } else {
      // Direct /messages route with no active chat selected
      dispatch(setActiveConversation(null));
    }
  }, [chatId, targetUserId, currentUserId, dispatch, navigate]);

  // Sync conversation details once conversations list arrives if activeConversation is partial
  useEffect(() => {
    if (chatId && chatId !== "inbox" && conversations.length > 0) {
      const existing = conversations.find((c) => c._id === chatId);
      if (existing && (!activeConversation?.participant || activeConversation._id !== existing._id)) {
        dispatch(setActiveConversation(existing));
      }
    }
  }, [chatId, conversations, activeConversation, dispatch]);

  // Join room and load messages when active conversation changes (Real-time Socket stream)
  useEffect(() => {
    if (activeConversation?._id) {
      joinConversation(activeConversation._id);
      dispatch(fetchMessagesAsync(activeConversation._id));
      dispatch(markSeenAsync(activeConversation._id));

      const recipientId = activeParticipant?._id || activeParticipant?.id;
      if (recipientId) {
        sendMarkSeen({ conversationId: activeConversation._id, recipientId });
      }

      return () => {
        leaveConversation(activeConversation._id);
      };
    }
  }, [dispatch, activeConversation?._id, activeParticipant?._id, joinConversation, leaveConversation, sendMarkSeen]);

  // Automatically mark incoming messages as seen in real-time when chat is open and active
  useEffect(() => {
    if (!activeConversation?._id || messages.length === 0) return;

    const lastMsg = messages[messages.length - 1];
    if (!lastMsg) return;

    const senderId = (lastMsg.sender?._id || lastMsg.sender)?.toString();
    const myId = currentUserId?.toString();

    // If the latest message is from the conversation partner and not yet marked seen
    if (senderId && senderId !== myId && !lastMsg.seen) {
      dispatch(markSeenAsync(activeConversation._id));
      const recipientId =
        activeParticipant?._id || activeParticipant?.id || senderId;
      if (recipientId) {
        sendMarkSeen({ conversationId: activeConversation._id, recipientId });
      }
    }
  }, [
    messages,
    activeConversation?._id,
    currentUserId,
    activeParticipant?._id,
    activeParticipant?.id,
    dispatch,
    sendMarkSeen,
  ]);

  // Handle scroll position to prevent jumping when user scrolls up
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

  // Smart scroll: scroll down on opening new chat or when user is already at the bottom
  useEffect(() => {
    if (!activeConversation?._id) {
      prevChatIdRef.current = null;
      prevMessagesLengthRef.current = 0;
      return;
    }

    const isNewChat = prevChatIdRef.current !== activeConversation._id;
    const hasNewMessage = messages.length > prevMessagesLengthRef.current;

    if (isNewChat) {
      prevChatIdRef.current = activeConversation._id;
      isNearBottomRef.current = true;
      setTimeout(() => scrollToBottom("auto"), 60);
    } else if (hasNewMessage && isNearBottomRef.current) {
      scrollToBottom("smooth");
    }

    prevMessagesLengthRef.current = messages.length;
  }, [messages, activeConversation?._id, scrollToBottom]);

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

  // Handle text input with live typing indicator
  const handleInputChange = (e) => {
    const text = e.target.value;
    setMessageText(text);

    const recipient = activeConversation?.participant;
    const recipientId = recipient?._id || recipient?.id;
    if (activeConversation?._id && recipientId) {
      sendTyping({
        conversationId: activeConversation._id,
        recipientId,
        username: signedUser?.username,
      });

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        sendStopTyping({
          conversationId: activeConversation._id,
          recipientId,
        });
      }, 2000);
    }
  };

  // Send message
  const handleSendMessage = async (textToSend = null) => {
    const textContent = textToSend !== null ? textToSend : messageText.trim();
    if ((!textContent && !selectedFile) || sendingMessage) return;

    const recipient = activeConversation?.participant;
    const recipientId = recipient?._id || recipient?.id;
    if (!recipientId) return;

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (activeConversation?._id) {
      sendStopTyping({
        conversationId: activeConversation._id,
        recipientId,
      });
    }

    const formData = new FormData();
    formData.append("recipientId", recipientId);
    if (textContent) {
      formData.append("text", textContent);
    }
    if (selectedFile) {
      formData.append("media", selectedFile);
      formData.append(
        "mediaType",
        selectedFile.type.startsWith("video") ? "video" : "image"
      );
    }

    const currentText = messageText;
    setMessageText("");
    handleRemoveFile();
    setShowEmoji(false);

    try {
      await dispatch(sendMessageAsync(formData)).unwrap();
      setTimeout(() => scrollToBottom("smooth"), 50);
    } catch (err) {
      setMessageText(currentText);
    }
  };

  // Send heart reaction message (like official Instagram Direct)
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

  // Filter conversations
  const filteredConversations = conversations.filter((conv) => {
    const name = conv.participant?.name || "";
    const uname = conv.participant?.username || "";
    return (
      name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      uname.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  // Check if active participant has active stories
  const activeStoryGroupItem = feedStories.find(
    (g) =>
      (g.user?._id || g.user?.id)?.toString() ===
      (activeParticipant?._id || activeParticipant?.id)?.toString()
  );
  const activeParticipantHasStory = Boolean(
    activeStoryGroupItem &&
      activeStoryGroupItem.stories &&
      activeStoryGroupItem.stories.length > 0
  );

  return (
    <div className="w-full h-[100dvh] max-h-[100dvh] bg-white flex overflow-hidden select-none">
      {/* ========================================================
          LEFT COLUMN: Conversations Sidebar (Instagram Direct Inbox)
         ======================================================== */}
      <div
        className={`w-full md:w-[350px] lg:w-[390px] border-r border-gray-200 flex flex-col bg-white flex-shrink-0 h-[100dvh] max-h-[100dvh] ${
          activeConversation ? "hidden md:flex" : "flex"
        }`}
      >
        {/* Left Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3">
          <div className="flex items-center space-x-2 min-w-0">
            {/* Mobile Back Button to Home */}
            <button
              type="button"
              onClick={() => navigate("/")}
              className="md:hidden p-1 -ml-1 text-gray-900 hover:text-black cursor-pointer rounded-full hover:bg-gray-100 transition flex items-center justify-center flex-shrink-0"
              aria-label="Back to Home"
              title="Back to Home"
            >
              <IoChevronBack className="text-2xl" />
            </button>

            <div className="flex items-center space-x-1.5 cursor-pointer min-w-0">
              <h1 className="font-bold text-xl text-gray-900 truncate">
                {signedUser?.username || "messages"}
              </h1>
              <IoChevronDown className="text-sm text-gray-600 flex-shrink-0" />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowNewChatModal(true)}
            className="p-1.5 text-gray-900 hover:text-gray-600 rounded-full transition cursor-pointer flex-shrink-0"
            title="New message"
            aria-label="New message"
          >
            <RiEditBoxLine className="text-2xl" />
          </button>
        </div>

        {/* Notes Row (Instagram Direct Notes Bar) */}
        <div className="px-5 py-3 border-b border-gray-100 flex items-center space-x-4 overflow-x-auto scrollbar-none">
          {/* Current user note */}
          <div className="flex flex-col items-center flex-shrink-0 cursor-pointer group">
            <div className="relative mb-1">
              <div className="w-14 h-14 rounded-full overflow-hidden border border-gray-200">
                <Avatar
                  src={signedUser?.profilePic}
                  alt={signedUser?.username}
                  gender={signedUser?.gender}
                  username={signedUser?.username}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 bg-gray-100 text-[10px] text-gray-500 font-medium px-2 py-0.5 rounded-full border border-gray-200 shadow-2xs whitespace-nowrap">
                + Note...
              </span>
            </div>
            <span className="text-[11px] text-gray-500 truncate max-w-[60px]">
              Your note
            </span>
          </div>

          {/* Friends notes preview */}
          {feedStories.slice(0, 4).map((storyGroup) => {
            const u = storyGroup.user;
            const uname = u?.username || "friend";
            return (
              <div
                key={u?._id || uname}
                onClick={() => setActiveStoryGroup(storyGroup)}
                className="flex flex-col items-center flex-shrink-0 cursor-pointer group"
              >
                <div className="relative mb-1">
                  <div className="w-14 h-14 rounded-full p-[2px] ig-story-ring flex-shrink-0">
                    <Avatar
                      src={u?.profilePic}
                      alt={uname}
                      gender={u?.gender}
                      username={uname}
                      className="w-full h-full rounded-full object-cover border-2 border-white bg-white"
                    />
                  </div>
                </div>
                <span className="text-[11px] text-gray-700 truncate max-w-[60px]">
                  {uname}
                </span>
              </div>
            );
          })}
        </div>

        {/* Messages Header Label */}
        <div className="flex items-center justify-between px-5 pt-3 pb-1 text-xs font-semibold text-gray-900">
          <span>Messages</span>
        </div>

        {/* Search Conversations Input */}
        <div className="px-4 py-2">
          <div className="flex items-center bg-[#EFEFEF] rounded-xl px-3.5 py-2 text-gray-500 focus-within:ring-1 focus-within:ring-gray-300 transition">
            <IoSearchOutline className="text-base mr-2 flex-shrink-0 text-gray-400" />
            <input
              type="text"
              placeholder="Search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent text-xs text-gray-900 outline-none placeholder-gray-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
                aria-label="Clear search"
              >
                <IoClose className="text-sm" />
              </button>
            )}
          </div>
        </div>

        {/* Conversations Feed */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-50 scrollbar-none">
          {loadingConversations && conversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-400">
              Loading messages...
            </div>
          ) : filteredConversations.length > 0 ? (
            filteredConversations.map((conv) => {
              const participant = conv.participant;
              const uname = participant?.username || participant?.name || "User";
              const lastMsgText =
                conv.lastMessage?.text ||
                (conv.lastMessage?.media ? "Sent an attachment" : "Started a chat");
              const isSelected = activeConversation?._id === conv._id;
              const isLastMsgMine =
                (conv.lastMessage?.sender?._id || conv.lastMessage?.sender)?.toString() ===
                currentUserId?.toString();
              const hasUnread = !isLastMsgMine && (conv.unreadCount || 0) > 0;
              const isPartnerOnline = isOnline(participant?._id || participant?.id);
              const isConvTyping =
                typingUsers[conv._id]?.senderId?.toString() ===
                (participant?._id || participant?.id)?.toString();

              // Check if participant has active stories
              const partStoryGroup = feedStories.find(
                (g) =>
                  (g.user?._id || g.user?.id)?.toString() ===
                  (participant?._id || participant?.id)?.toString()
              );
              const hasStory = Boolean(
                partStoryGroup &&
                  partStoryGroup.stories &&
                  partStoryGroup.stories.length > 0
              );

              return (
                <div
                  key={conv._id}
                  onClick={() => {
                    dispatch(setActiveConversation(conv));
                    dispatch(markSeenAsync(conv._id));
                    navigate(`/messages/${conv._id}`);
                  }}
                  className={`flex items-center justify-between px-5 py-3.5 hover:bg-[#FAFAFA] transition cursor-pointer ${
                    isSelected ? "bg-[#EFEFEF]/80" : ""
                  }`}
                >
                  <div className="flex items-center space-x-3.5 min-w-0 flex-1">
                    {/* Participant Avatar with Online Green Dot */}
                    <div className="relative flex-shrink-0">
                      {hasStory ? (
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveStoryGroup(partStoryGroup);
                          }}
                          className="w-14 h-14 rounded-full p-[2px] ig-story-ring flex-shrink-0 cursor-pointer hover:scale-105 transition-transform"
                        >
                          <Avatar
                            src={participant?.profilePic}
                            alt={uname}
                            gender={participant?.gender}
                            username={uname}
                            className="w-full h-full rounded-full object-cover border-2 border-white bg-white"
                          />
                        </div>
                      ) : (
                        <div className="w-14 h-14 rounded-full overflow-hidden flex-shrink-0">
                          <Avatar
                            src={participant?.profilePic}
                            alt={uname}
                            gender={participant?.gender}
                            username={uname}
                            className="w-full h-full rounded-full object-cover"
                          />
                        </div>
                      )}

                      {/* Online Status Green Dot */}
                      {isPartnerOnline && (
                        <span
                          className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 bg-[#10B981] border-2 border-white rounded-full shadow-xs ring-1 ring-black/5"
                          title="Active now"
                        />
                      )}
                    </div>

                    {/* Participant Info & Last Message / Typing */}
                    <div className="flex flex-col min-w-0 flex-1 leading-snug">
                      <span
                        className={`text-sm truncate ${
                          hasUnread
                            ? "font-bold text-gray-900"
                            : "font-medium text-gray-900"
                        }`}
                      >
                        {uname}
                      </span>
                      <div className="flex items-center space-x-1.5 mt-0.5">
                        {isConvTyping ? (
                          <span className="text-xs text-[#0095F6] font-semibold flex items-center space-x-1 animate-pulse">
                            <span>Typing...</span>
                          </span>
                        ) : (
                          <>
                            <span
                              className={`text-xs truncate max-w-[170px] ${
                                hasUnread
                                  ? "font-semibold text-black"
                                  : "text-gray-500"
                              }`}
                            >
                              {lastMsgText}
                            </span>
                            <span className="text-[11px] text-gray-400 flex-shrink-0">
                              • {formatTimeAgo(conv.updatedAt || conv.createdAt)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Unread blue dot */}
                  {hasUnread && (
                    <div className="w-2.5 h-2.5 rounded-full bg-[#0095F6] ml-2 flex-shrink-0" />
                  )}
                </div>
              );
            })
          ) : (
            <div className="p-8 text-center text-xs text-gray-400">
              {searchQuery ? "No conversations found" : "No messages yet"}
            </div>
          )}
        </div>
      </div>

      {/* ========================================================
          RIGHT COLUMN: Active Chat Feed or Instagram Empty State
         ======================================================== */}
      <div
        className={`flex-1 flex flex-col bg-white overflow-hidden h-[100dvh] max-h-[100dvh] ${
          activeConversation ? "flex" : "hidden md:flex"
        }`}
      >
        {activeConversation ? (
          /* Active Chat View */
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            {/* Top Bar Header */}
            <div className="flex items-center justify-between px-3 sm:px-5 py-2.5 sm:py-3.5 border-b border-gray-200 bg-white flex-shrink-0 z-20">
              <div className="flex items-center space-x-2 sm:space-x-3.5 min-w-0">
                {/* Mobile Back Button */}
                <button
                  type="button"
                  onClick={() => {
                    dispatch(setActiveConversation(null));
                    navigate("/messages");
                  }}
                  className="md:hidden p-1.5 -ml-1 text-gray-800 hover:text-black cursor-pointer rounded-full hover:bg-gray-100 transition flex items-center justify-center flex-shrink-0"
                  aria-label="Back to conversations"
                >
                  <IoChevronBack className="text-2xl" />
                </button>

                {/* Recipient Avatar */}
                {activeParticipantHasStory ? (
                  <div
                    onClick={() => setActiveStoryGroup(activeStoryGroupItem)}
                    className="w-11 h-11 rounded-full p-[2px] ig-story-ring flex-shrink-0 cursor-pointer hover:scale-105 transition-transform"
                    title={`View ${activeUsername}'s story`}
                  >
                    <Avatar
                      src={activeParticipant?.profilePic}
                      alt={activeUsername}
                      gender={activeParticipant?.gender}
                      username={activeUsername}
                      className="w-full h-full rounded-full object-cover border border-white bg-white"
                    />
                  </div>
                ) : (
                  <Link
                    to={`/profile/${activeParticipant?._id || ""}`}
                    className="w-11 h-11 rounded-full overflow-hidden flex-shrink-0"
                  >
                    <Avatar
                      src={activeParticipant?.profilePic}
                      alt={activeUsername}
                      gender={activeParticipant?.gender}
                      username={activeUsername}
                      className="w-full h-full rounded-full object-cover"
                    />
                  </Link>
                )}

                {/* Recipient Name & Active / Typing Status */}
                <Link
                  to={`/profile/${activeParticipant?._id || ""}`}
                  className="flex flex-col min-w-0 py-0.5 justify-center"
                >
                  <span className="font-bold text-sm text-gray-900 hover:underline truncate leading-tight">
                    {activeUsername}
                  </span>
                  <span className="text-xs leading-normal flex items-center space-x-1.5 min-h-[18px]">
                    {typingUsers[activeConversation?._id]?.senderId?.toString() ===
                    (activeParticipant?._id || activeParticipant?.id)?.toString() ? (
                      <span className="text-[#0095F6] font-semibold flex items-center space-x-1 animate-pulse">
                        <span>typing...</span>
                      </span>
                    ) : isOnline(activeParticipant?._id || activeParticipant?.id) ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block shadow-2xs flex-shrink-0" />
                        <span className="text-emerald-600 font-semibold truncate">Active now</span>
                      </>
                    ) : (
                      <span className="text-gray-400 truncate">
                        {activeParticipant?.name || "Offline"}
                      </span>
                    )}
                  </span>
                </Link>
              </div>

              {/* Header Right Action Icons */}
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
                  to={`/profile/${activeParticipant?._id || ""}`}
                  className="p-2 hover:text-gray-500 rounded-full transition"
                  title="Details"
                  aria-label="Details"
                >
                  <IoInformationCircleOutline className="text-2xl" />
                </Link>
              </div>
            </div>

            {/* Messages Feed Stream Component */}
            <ChatMessagesList
              messages={messages}
              currentUserId={currentUserId}
              loadingMessages={loadingMessages}
              activeParticipant={activeParticipant}
              activeUsername={activeUsername}
              activeConversationId={activeConversation?._id}
              typingUsers={typingUsers}
              onUnsendMessage={handleUnsendMessage}
              messagesContainerRef={messagesContainerRef}
              messagesEndRef={messagesEndRef}
              handleScroll={handleScroll}
            />

            {/* Message Input Bar Component */}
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
              messageInputRef={messageInputRef}
              fileInputRef={fileInputRef}
            />
          </div>
        ) : (
          /* Empty State: No Chat Selected (Matching Official Instagram Direct) */
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white">
            <div className="w-24 h-24 rounded-full border-2 border-gray-900 flex items-center justify-center mb-4">
              <IoPaperPlaneOutline className="text-5xl text-gray-900 translate-x-1 -translate-y-0.5" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">Your messages</h2>
            <p className="text-sm text-gray-500 max-w-xs mb-6">
              Send private photos and messages to a friend or group.
            </p>
            <button
              type="button"
              onClick={() => setShowNewChatModal(true)}
              className="bg-[#0095F6] hover:bg-[#1877F2] text-white font-semibold text-sm px-5 py-2 rounded-xl transition shadow-xs cursor-pointer active:scale-95"
            >
              Send message
            </button>
          </div>
        )}
      </div>

      {/* New Chat Modal */}
      {showNewChatModal && (
        <NewChatModal
          onClose={() => setShowNewChatModal(false)}
          onSelectUser={(selectedUser) => {
            setShowNewChatModal(false);
            const uid = selectedUser?._id || selectedUser?.id;
            if (uid) {
              dispatch(getOrCreateConversationAsync(uid)).then(
                (res) => {
                  if (res.payload?._id) {
                    dispatch(setActiveConversation(res.payload));
                    dispatch(fetchMessagesAsync(res.payload._id));
                    navigate(`/messages/${res.payload._id}`);
                  }
                }
              );
            }
          }}
        />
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
    </div>
  );
}

export default DirectMessagesPage;
