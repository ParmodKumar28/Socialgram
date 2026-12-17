import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { usersSelector } from "../redux/slices/usersSlice";
import {
  chatSelector,
  deleteMessageAsync,
  fetchConversationsAsync,
  fetchMessagesAsync,
  markSeenAsync,
  sendMessageAsync,
} from "../redux/slices/chatSlice";
import { useSocket } from "../context/useSocket";

const TYPING_TIMEOUT_MS = 2000;

// Everything an open conversation needs: partner, messages, scrolling and the composer.
// Pass null while no conversation is visible.
export function useChatThread(conversation) {
  const dispatch = useDispatch();
  const { signedUser, userId: currentUserId } = useSelector(usersSelector);
  const { messages = [], loadingMessages, sendingMessage } = useSelector(chatSelector);
  const { typingUsers, sendTyping, sendStopTyping, sendMarkSeen } = useSocket();

  const [messageText, setMessageText] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [showEmoji, setShowEmoji] = useState(false);

  const messagesContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messageInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const prevChatIdRef = useRef(null);
  const prevMessagesLengthRef = useRef(0);

  const conversationId = conversation?._id;
  const participant =
    conversation?.participant ||
    conversation?.participants?.find((p) => String(p?._id || p) !== String(currentUserId)) ||
    conversation?.participants?.[0] ||
    null;
  const participantId = participant?._id || participant?.id;
  const participantName = participant?.username || participant?.name || "User";

  const markSeen = useCallback(
    (recipientId) => {
      dispatch(markSeenAsync(conversationId));
      if (recipientId) sendMarkSeen({ conversationId, recipientId });
    },
    [conversationId, dispatch, sendMarkSeen]
  );

  useEffect(() => {
    if (!conversationId) return;
    dispatch(fetchMessagesAsync(conversationId));
    markSeen(participantId);
  }, [conversationId, participantId, dispatch, markSeen]);

  // Messages that arrive while the thread is open are seen immediately
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (!conversationId || !last || last.seen) return;
    const senderId = String(last.sender?._id || last.sender || "");
    if (senderId && senderId !== String(currentUserId)) markSeen(participantId || senderId);
  }, [messages, conversationId, currentUserId, participantId, markSeen]);

  const scrollToBottom = useCallback((behavior = "smooth") => {
    const container = messagesContainerRef.current;
    container?.scrollTo({ top: container.scrollHeight, behavior });
  }, []);

  // Remembers whether the user is at the bottom, so new messages do not pull them down
  const handleScroll = useCallback(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const { scrollTop, scrollHeight, clientHeight } = container;
    isNearBottomRef.current = scrollHeight - scrollTop - clientHeight < 120;
  }, []);

  useEffect(() => {
    if (!conversationId) {
      prevChatIdRef.current = null;
      prevMessagesLengthRef.current = 0;
      return;
    }
    if (prevChatIdRef.current !== conversationId) {
      prevChatIdRef.current = conversationId;
      isNearBottomRef.current = true;
      setTimeout(() => scrollToBottom("auto"), 60);
    } else if (messages.length > prevMessagesLengthRef.current && isNearBottomRef.current) {
      scrollToBottom("smooth");
    }
    prevMessagesLengthRef.current = messages.length;
  }, [messages, conversationId, scrollToBottom]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setFilePreview(URL.createObjectURL(file));
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    if (filePreview) URL.revokeObjectURL(filePreview);
    setFilePreview(null);
  };

  const stopTyping = () => {
    clearTimeout(typingTimeoutRef.current);
    if (conversationId && participantId) {
      sendStopTyping({ conversationId, recipientId: participantId });
    }
  };

  const handleInputChange = (e) => {
    setMessageText(e.target.value);
    if (!conversationId || !participantId) return;
    sendTyping({ conversationId, recipientId: participantId, username: signedUser?.username });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(stopTyping, TYPING_TIMEOUT_MS);
  };

  const handleSendMessage = async (textToSend = null) => {
    const draft = messageText;
    const text = textToSend ?? draft.trim();
    if ((!text && !selectedFile) || sendingMessage || !participantId) return;

    stopTyping();
    const formData = new FormData();
    formData.append("recipientId", participantId);
    if (text) formData.append("text", text);
    if (selectedFile) formData.append("media", selectedFile);

    setMessageText("");
    handleRemoveFile();
    setShowEmoji(false);

    try {
      await dispatch(sendMessageAsync(formData)).unwrap();
      setTimeout(() => scrollToBottom("smooth"), 50);
    } catch {
      setMessageText(draft);
    }
  };

  const handleUnsendMessage = async (messageId) => {
    if (!window.confirm("Unsend this message?")) return;
    try {
      await dispatch(deleteMessageAsync(messageId)).unwrap();
      dispatch(fetchConversationsAsync());
    } catch (err) {
      console.error("Failed to unsend message:", err);
    }
  };

  return {
    participant,
    participantId,
    participantName,
    // Spread into <ChatMessagesList />
    listProps: {
      messages,
      currentUserId,
      loadingMessages,
      activeParticipant: participant,
      activeUsername: participantName,
      activeConversationId: conversationId,
      typingUsers,
      onUnsendMessage: handleUnsendMessage,
      messagesContainerRef,
      messagesEndRef,
      handleScroll,
    },
    // Spread into <ChatInputBar />
    inputProps: {
      messageText,
      setMessageText,
      handleInputChange,
      handleSendMessage,
      handleSendHeart: () => handleSendMessage("❤️"),
      selectedFile,
      filePreview,
      handleFileChange,
      handleRemoveFile,
      sendingMessage,
      showEmoji,
      setShowEmoji,
      messageInputRef,
      fileInputRef,
    },
  };
}
