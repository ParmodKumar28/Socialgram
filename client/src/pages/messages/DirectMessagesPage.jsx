import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams, useParams, useNavigate } from "react-router-dom";
import { IoSearchOutline, IoClose, IoChevronBack, IoChevronDown } from "react-icons/io5";
import { RiEditBoxLine } from "react-icons/ri";
import StoryViewerModal from "../../components/story/StoryViewerModal";
import NewChatModal from "../../components/chat/NewChatModal";
import ChatMessagesList from "../../components/chat/ChatMessagesList";
import ChatInputBar from "../../components/chat/ChatInputBar";
import ConversationRow from "../../components/chat/ConversationRow";
import NotesTray from "../../components/chat/NotesTray";
import ThreadHeader from "../../components/chat/ThreadHeader";
import EmptyThread from "../../components/chat/EmptyThread";
import { useChatThread } from "../../hooks/useChatThread";
import { useStoryGroups } from "../../hooks/useStoryGroups";
import { filterConversations } from "../../utils/filterConversations";
import { usersSelector } from "../../redux/slices/usersSlice";
import {
  fetchConversationsAsync,
  getOrCreateConversationAsync,
  markSeenAsync,
  setActiveConversation,
  chatSelector,
} from "../../redux/slices/chatSlice";

export function DirectMessagesPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { chatId, userId: routeUserId } = useParams();
  const [searchParams] = useSearchParams();
  const targetUserId = searchParams.get("user") || routeUserId;

  const { signedUser, userId: currentUserId } = useSelector(usersSelector);
  const { conversations = [], activeConversation, loadingConversations } = useSelector(chatSelector);
  const { feedStories, findStoryGroup } = useStoryGroups();
  const thread = useChatThread(activeConversation);

  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeStoryGroup, setActiveStoryGroup] = useState(null);

  useEffect(() => {
    dispatch(fetchConversationsAsync());
  }, [dispatch]);

  const openUserChat = async (userId, options) => {
    const res = await dispatch(getOrCreateConversationAsync(userId));
    if (res.payload?._id) {
      dispatch(setActiveConversation(res.payload));
      navigate(`/messages/${res.payload._id}`, options);
    }
  };

  // Opens the conversation named by the URL. It must not rerun when the list refreshes.
  useEffect(() => {
    if (chatId && chatId !== "inbox") {
      const existing = conversations.find((c) => c._id === chatId);
      dispatch(setActiveConversation(existing || { _id: chatId }));
    } else if (targetUserId && targetUserId !== currentUserId) {
      openUserChat(targetUserId, { replace: true });
    } else {
      dispatch(setActiveConversation(null));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatId, targetUserId, currentUserId, dispatch, navigate]);

  // Fills in the participant once the conversation list has loaded
  useEffect(() => {
    if (chatId && chatId !== "inbox" && conversations.length > 0) {
      const existing = conversations.find((c) => c._id === chatId);
      if (existing && (!activeConversation?.participant || activeConversation._id !== existing._id)) {
        dispatch(setActiveConversation(existing));
      }
    }
  }, [chatId, conversations, activeConversation, dispatch]);

  const filteredConversations = filterConversations(conversations, searchQuery);

  return (
    <div className="w-full h-[100dvh] max-h-[100dvh] bg-white flex overflow-hidden select-none">
      <div
        className={`w-full md:w-[350px] lg:w-[390px] border-r border-gray-200 flex flex-col bg-white flex-shrink-0 h-[100dvh] max-h-[100dvh] ${
          activeConversation ? "hidden md:flex" : "flex"
        }`}
      >
        <div className="flex items-center justify-between px-4 pt-4 pb-3">
          <div className="flex items-center space-x-2 min-w-0">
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

        <NotesTray signedUser={signedUser} storyGroups={feedStories} onOpenStory={setActiveStoryGroup} />

        <div className="flex items-center justify-between px-5 pt-3 pb-1 text-xs font-semibold text-gray-900">
          <span>Messages</span>
        </div>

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

        <div className="flex-1 overflow-y-auto divide-y divide-gray-50 scrollbar-none">
          {loadingConversations && conversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-400">
              Loading messages...
            </div>
          ) : filteredConversations.length > 0 ? (
            filteredConversations.map((conv) => (
              <ConversationRow
                key={conv._id}
                conversation={conv}
                isSelected={activeConversation?._id === conv._id}
                storyGroup={findStoryGroup(conv.participant?._id || conv.participant?.id)}
                onOpenStory={setActiveStoryGroup}
                onClick={() => {
                  dispatch(setActiveConversation(conv));
                  dispatch(markSeenAsync(conv._id));
                  navigate(`/messages/${conv._id}`);
                }}
              />
            ))
          ) : (
            <div className="p-8 text-center text-xs text-gray-400">
              {searchQuery ? "No conversations found" : "No messages yet"}
            </div>
          )}
        </div>
      </div>

      <div
        className={`flex-1 flex flex-col bg-white overflow-hidden h-[100dvh] max-h-[100dvh] ${
          activeConversation ? "flex" : "hidden md:flex"
        }`}
      >
        {activeConversation ? (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <ThreadHeader
              conversationId={activeConversation._id}
              participant={thread.participant}
              username={thread.participantName}
              storyGroup={findStoryGroup(thread.participantId)}
              onOpenStory={setActiveStoryGroup}
              onBack={() => {
                dispatch(setActiveConversation(null));
                navigate("/messages");
              }}
            />
            <ChatMessagesList {...thread.listProps} />
            <ChatInputBar {...thread.inputProps} />
          </div>
        ) : (
          <EmptyThread onNewMessage={() => setShowNewChatModal(true)} />
        )}
      </div>

      {showNewChatModal && (
        <NewChatModal
          onClose={() => setShowNewChatModal(false)}
          onSelectUser={(selectedUser) => {
            setShowNewChatModal(false);
            const uid = selectedUser?._id || selectedUser?.id;
            if (uid) openUserChat(uid);
          }}
        />
      )}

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
