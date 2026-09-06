import { IoClose, IoPersonOutline } from "react-icons/io5";
import { BsEmojiSmile } from "react-icons/bs";
import Avatar from "../common/Avatar";
import EmojiDrawer from "../common/EmojiDrawer";

export function PostEditForm({
  editedCaption,
  setEditedCaption,
  editedTags = [],
  editTextareaRef,
  showEditEmojiPicker,
  setShowEditEmojiPicker,
  showEditTagInput,
  setShowEditTagInput,
  editTagQuery,
  setEditTagQuery,
  editSearchResults = [],
  isSearchingEditTags,
  onEditAddTag,
  onEditRemoveTag,
  isSavingPost,
  onSave,
  onCancel,
}) {
  return (
    <div className="bg-gray-50/80 p-3 rounded-xl border border-gray-200/80 space-y-2 relative">
      <div className="flex items-center justify-between pb-0.5 text-xs font-semibold text-gray-700">
        <span>Edit Caption</span>
        <span className="text-[11px] text-gray-400 font-normal">
          {editedCaption.length}/2200
        </span>
      </div>

      <div className="relative">
        <textarea
          ref={editTextareaRef}
          value={editedCaption}
          onChange={(e) => setEditedCaption(e.target.value)}
          onFocus={(e) => {
            const len = e.currentTarget.value.length;
            e.currentTarget.setSelectionRange(len, len);
          }}
          placeholder="Write a caption..."
          className="w-full p-2.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#0095F6] resize-none leading-relaxed"
          rows={3}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              onSave();
            } else if (e.key === "Escape") {
              onCancel();
            }
          }}
        />

        <div className="flex items-center justify-between pt-1.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowEditEmojiPicker((prev) => !prev)}
              className={`text-gray-400 hover:text-gray-600 text-base p-1.5 rounded-md transition hover:bg-gray-100 cursor-pointer ${
                showEditEmojiPicker ? "text-[#0095F6]" : ""
              }`}
              aria-label="Add emoji to caption"
            >
              <BsEmojiSmile />
            </button>

            <EmojiDrawer
              isOpen={showEditEmojiPicker}
              onClose={() => setShowEditEmojiPicker(false)}
              onEmojiSelect={(emoji) =>
                setEditedCaption((prev) => prev + emoji)
              }
              position="top-left"
              width={300}
              height={320}
            />
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900 rounded-md hover:bg-gray-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSavingPost}
              onClick={onSave}
              className="px-3.5 py-1.5 bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-semibold rounded-md shadow-xs transition active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isSavingPost ? "Saving..." : "Done"}
            </button>
          </div>
        </div>
      </div>

      {/* Tag / Untag People in Edit */}
      <div className="pt-2 border-t border-gray-200/80">
        <div
          className="flex items-center justify-between cursor-pointer select-none py-1"
          onClick={() => setShowEditTagInput((prev) => !prev)}
        >
          <span className="text-xs font-semibold text-gray-700 flex items-center space-x-1">
            <span>Tagged People</span>
            {editedTags.length > 0 && (
              <span className="text-[11px] text-[#0095F6] font-bold">
                ({editedTags.length})
              </span>
            )}
          </span>
          <IoPersonOutline className="text-gray-500 text-sm" />
        </div>

        {/* Tagged users chips */}
        {editedTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 my-1.5">
            {editedTags.map((tagUser) => {
              const tagId = tagUser?._id || tagUser;
              const tagUsername = tagUser?.username || tagUser?.name || "user";
              return (
                <span
                  key={tagId}
                  className="inline-flex items-center space-x-1 bg-white border border-gray-200 px-2 py-0.5 rounded-full text-xs text-gray-700 shadow-xs"
                >
                  <span className="font-medium text-[#0095F6]">
                    @{tagUsername}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEditRemoveTag(tagId)}
                    className="text-gray-400 hover:text-red-500 transition cursor-pointer p-0.5"
                    aria-label={`Untag ${tagUsername}`}
                  >
                    <IoClose className="text-xs" />
                  </button>
                </span>
              );
            })}
          </div>
        )}

        {/* Search user to tag input & dropdown */}
        {showEditTagInput && (
          <div className="mt-1.5 relative">
            <input
              type="text"
              value={editTagQuery}
              onChange={(e) => setEditTagQuery(e.target.value)}
              placeholder="Search user to tag..."
              className="w-full bg-white border border-gray-200 rounded-md px-2.5 py-1 text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#0095F6]"
            />

            {isSearchingEditTags && (
              <div className="py-1.5 text-center text-[11px] text-gray-400">
                Searching...
              </div>
            )}

            {editSearchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 z-30 mt-1 bg-white rounded-lg shadow-xl border border-gray-100 max-h-36 overflow-y-auto divide-y divide-gray-50">
                {editSearchResults.map((user) => (
                  <div
                    key={user._id}
                    onClick={() => onEditAddTag(user)}
                    className="flex items-center space-x-2 p-1.5 hover:bg-gray-50 cursor-pointer transition"
                  >
                    <Avatar
                      src={user.profilePic}
                      alt={user.username}
                      gender={user.gender}
                      username={user.username}
                      className="w-6 h-6 rounded-full object-cover"
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-semibold text-gray-900 truncate">
                        {user.username}
                      </span>
                      {user.name && (
                        <span className="text-[10px] text-gray-400 truncate">
                          {user.name}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {editTagQuery.trim() &&
              !isSearchingEditTags &&
              editSearchResults.length === 0 && (
                <div className="py-1 text-center text-[11px] text-gray-400">
                  No users found
                </div>
              )}
          </div>
        )}
      </div>
    </div>
  );
}

export default PostEditForm;
