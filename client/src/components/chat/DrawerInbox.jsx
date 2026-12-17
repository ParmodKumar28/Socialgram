import { useState } from "react";
import { IoChevronDown, IoClose, IoSearchOutline } from "react-icons/io5";
import { FiMaximize2 } from "react-icons/fi";
import { RiEditBoxLine } from "react-icons/ri";
import ConversationRow from "./ConversationRow";
import { filterConversations } from "../../utils/filterConversations";

export function DrawerInbox({ signedUser, conversations, loading, onSelect, onNewMessage, onMaximize, onMinimize }) {
  const [searchQuery, setSearchQuery] = useState("");
  const filtered = filterConversations(conversations, searchQuery);

  return (
    <div className="flex flex-col flex-1 h-full overflow-hidden bg-white">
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
            onClick={onNewMessage}
            className="p-1.5 hover:text-black rounded-full hover:bg-gray-100 transition cursor-pointer"
            title="New Message"
          >
            <RiEditBoxLine className="text-xl" />
          </button>
          <button
            type="button"
            onClick={onMaximize}
            className="p-1.5 text-gray-700 hover:text-black rounded-lg hover:bg-gray-100 transition cursor-pointer"
            title="Open in full screen"
          >
            <FiMaximize2 className="text-[17px]" />
          </button>
          <button
            type="button"
            onClick={onMinimize}
            className="p-1.5 text-gray-700 hover:text-black rounded-lg hover:bg-gray-100 transition cursor-pointer"
            title="Minimize"
          >
            <IoChevronDown className="text-xl" />
          </button>
        </div>
      </div>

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

      <div className="flex-1 overflow-y-auto divide-y divide-gray-50 scrollbar-none">
        {loading && conversations.length === 0 ? (
          <div className="py-12 text-xs text-center text-gray-400">
            Loading conversations...
          </div>
        ) : filtered.length > 0 ? (
          filtered.map((conv) => (
            <ConversationRow key={conv._id} conversation={conv} compact onClick={() => onSelect(conv)} />
          ))
        ) : (
          <div className="py-16 text-xs text-center text-gray-400">
            {searchQuery ? "No chats found" : "No messages yet"}
          </div>
        )}
      </div>
    </div>
  );
}

export default DrawerInbox;
