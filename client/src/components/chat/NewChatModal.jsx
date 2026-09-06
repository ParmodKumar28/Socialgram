import { useState, useEffect } from "react";
import { IoClose, IoSearchOutline } from "react-icons/io5";
import Avatar from "../common/Avatar";
import { userService } from "../../services";

export function NewChatModal({ onClose, onSelectUser }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setLoading(true);
      userService
        .getSuggestedUsers()
        .then((res) => {
          setResults(res.data?.users || res.data || []);
        })
        .catch((err) => console.error("Suggested users error:", err))
        .finally(() => setLoading(false));
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await userService.searchUsers(query);
        setResults(res.data?.users || []);
      } catch (err) {
        console.error("Search users error:", err);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} />

      <div
        className="relative z-10 w-full max-w-md bg-white rounded-2xl overflow-hidden shadow-2xl border border-gray-200 flex flex-col max-h-[540px] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-gray-200">
          <div className="w-8" />
          <h3 className="font-bold text-sm text-gray-900">New message</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-700 hover:text-black p-1 transition cursor-pointer"
            aria-label="Close"
          >
            <IoClose className="text-2xl" />
          </button>
        </div>

        {/* Search Field */}
        <div className="px-4 py-2.5 border-b border-gray-100 flex items-center space-x-2">
          <span className="text-xs font-bold text-gray-900 flex-shrink-0">
            To:
          </span>
          <div className="flex-1 flex items-center bg-[#EFEFEF] rounded-xl px-3 py-1.5">
            <IoSearchOutline className="text-gray-400 text-sm mr-2 flex-shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              autoFocus
              className="w-full bg-transparent text-xs text-gray-900 outline-none placeholder-gray-500"
            />
          </div>
        </div>

        {/* Suggested / Results List */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-50 p-2 scrollbar-none">
          <div className="px-3 py-1.5 text-[11px] font-bold text-gray-500 uppercase tracking-wide">
            {query.trim() ? "Search Results" : "Suggested"}
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-gray-400">
              Searching...
            </div>
          ) : results.length > 0 ? (
            results.map((user) => {
              const uname = user.username || user.name || "user";
              return (
                <div
                  key={user._id || user.id}
                  onClick={() => onSelectUser(user)}
                  className="flex items-center justify-between p-2.5 hover:bg-gray-50 rounded-xl cursor-pointer transition active:scale-[0.99]"
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <Avatar
                      src={user.profilePic}
                      alt={uname}
                      gender={user.gender}
                      username={uname}
                      className="w-11 h-11 rounded-full object-cover flex-shrink-0"
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-bold text-gray-900 truncate">
                        {uname}
                      </span>
                      {user.name && (
                        <span className="text-[11px] text-gray-500 truncate">
                          {user.name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-12 text-center text-xs text-gray-400">
              {query.trim() ? "No account found" : "No suggestions available"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default NewChatModal;
