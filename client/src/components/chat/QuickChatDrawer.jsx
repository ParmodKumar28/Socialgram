import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import ChatLauncher from "./ChatLauncher";
import ChatMessagesList from "./ChatMessagesList";
import ChatInputBar from "./ChatInputBar";
import DrawerInbox from "./DrawerInbox";
import DrawerThreadHeader from "./DrawerThreadHeader";
import NewChatModal from "./NewChatModal";
import { useChatThread } from "../../hooks/useChatThread";
import { usersSelector } from "../../redux/slices/usersSlice";
import {
  fetchConversationsAsync,
  getOrCreateConversationAsync,
  setActiveConversation,
  chatSelector,
} from "../../redux/slices/chatSlice";

export function QuickChatDrawer() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { signedUser } = useSelector(usersSelector);
  const { conversations = [], loadingConversations } = useSelector(chatSelector);

  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedChat, setSelectedChat] = useState(null);
  const [showNewChat, setShowNewChat] = useState(false);
  const thread = useChatThread(isExpanded ? selectedChat : null);

  const totalUnreadCount = conversations.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0);

  // Refreshes the list on mount and every time the drawer opens
  useEffect(() => {
    dispatch(fetchConversationsAsync());
  }, [isExpanded, dispatch]);

  useEffect(() => {
    dispatch(setActiveConversation(isExpanded && selectedChat?._id ? selectedChat : null));
  }, [isExpanded, selectedChat, dispatch]);

  const minimize = () => setIsExpanded(false);

  const openFullScreen = (path) => {
    navigate(path);
    minimize();
  };

  const startChat = async (user) => {
    setShowNewChat(false);
    const userId = user?._id || user?.id;
    if (!userId) return;
    try {
      setSelectedChat(await dispatch(getOrCreateConversationAsync(userId)).unwrap());
    } catch (err) {
      console.error("Failed to start chat:", err);
    }
  };

  if (!isExpanded) {
    return (
      <ChatLauncher
        totalUnreadCount={totalUnreadCount}
        signedUser={signedUser}
        onOpen={() => setIsExpanded(true)}
      />
    );
  }

  return (
    <>
      <div
        onClick={minimize}
        className="md:hidden fixed inset-0 bg-black/40 z-[55] backdrop-blur-[1px] animate-in fade-in duration-150"
      />

      <div className="flex fixed bottom-0 right-0 sm:right-10 z-[60] w-full sm:w-[380px] h-[85vh] sm:h-[520px] max-h-[85vh] bg-white rounded-t-2xl shadow-[0_-8px_32px_rgba(0,0,0,0.18)] border border-gray-300 flex-col overflow-hidden animate-in slide-in-from-bottom duration-200 select-none">
        {selectedChat ? (
          <div className="flex flex-col flex-1 h-full overflow-hidden bg-white">
            <DrawerThreadHeader
              conversationId={selectedChat._id}
              participant={thread.participant}
              username={thread.participantName}
              onBack={() => setSelectedChat(null)}
              onMaximize={() => openFullScreen(`/messages/${selectedChat._id}`)}
              onMinimize={minimize}
            />
            <ChatMessagesList {...thread.listProps} compact emptyText="No messages yet. Say hello!" />
            <ChatInputBar {...thread.inputProps} compact />
          </div>
        ) : (
          <DrawerInbox
            signedUser={signedUser}
            conversations={conversations}
            loading={loadingConversations}
            onSelect={setSelectedChat}
            onNewMessage={() => setShowNewChat(true)}
            onMaximize={() => openFullScreen("/messages")}
            onMinimize={minimize}
          />
        )}

        {showNewChat && <NewChatModal onClose={() => setShowNewChat(false)} onSelectUser={startChat} />}
      </div>
    </>
  );
}

export default QuickChatDrawer;
