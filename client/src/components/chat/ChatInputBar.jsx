import { BsEmojiSmile } from "react-icons/bs";
import { IoClose, IoImageOutline, IoHeartOutline } from "react-icons/io5";
import EmojiDrawer from "../common/EmojiDrawer";

export function ChatInputBar({
  messageText = "",
  setMessageText,
  handleInputChange,
  handleSendMessage,
  handleSendHeart,
  selectedFile,
  filePreview,
  handleFileChange,
  handleRemoveFile,
  sendingMessage = false,
  showEmoji = false,
  setShowEmoji,
  messageInputRef,
  fileInputRef,
  compact = false,
}) {
  return (
    <>
      {/* Media Attachment Live Preview Bar */}
      {filePreview && (
        <div
          className={`${
            compact ? "px-3 py-1.5" : "px-5 py-2"
          } bg-gray-50 border-t border-gray-200 flex items-center justify-between`}
        >
          <div className="flex items-center space-x-3">
            <img
              src={filePreview}
              alt="Preview"
              className={`${
                compact ? "w-8 h-8 rounded-md" : "w-12 h-12 rounded-lg"
              } object-cover border border-gray-200`}
            />
            <span
              className={`text-xs text-gray-600 truncate ${
                compact ? "max-w-[160px]" : "max-w-[200px]"
              }`}
            >
              {selectedFile?.name}
            </span>
          </div>
          <button
            type="button"
            onClick={handleRemoveFile}
            className="text-gray-400 hover:text-gray-700 p-1 cursor-pointer"
            aria-label="Remove attachment"
          >
            <IoClose className={`${compact ? "text-base" : "text-lg"}`} />
          </button>
        </div>
      )}

      {/* Instagram Rounded-Pill Message Input Bar */}
      <div
        className={`${
          compact
            ? "p-3 bg-white border-t border-gray-100"
            : "p-2 sm:p-3.5 pb-3 sm:pb-3.5 bg-white border-t border-gray-100 flex-shrink-0 z-20"
        }`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className={`relative border border-[#DBDBDB] rounded-full ${
            compact
              ? "px-3 py-1.5 space-x-2"
              : "px-3 sm:px-4 py-1.5 sm:py-2.5 space-x-2 sm:space-x-3 min-h-[44px]"
          } flex items-center focus-within:border-gray-400 transition`}
        >
          {/* Emoji Picker Button */}
          <button
            type="button"
            data-emoji-trigger="true"
            onClick={(e) => {
              e.stopPropagation();
              setShowEmoji?.((prev) => !prev);
            }}
            className={`text-gray-800 hover:text-black ${
              compact ? "text-xl" : "text-2xl"
            } cursor-pointer transition active:scale-90 flex-shrink-0`}
            title="Add emoji"
            aria-label="Add emoji"
          >
            <BsEmojiSmile />
          </button>

          {/* Message Text Input */}
          <input
            ref={messageInputRef}
            type="text"
            value={messageText}
            onChange={handleInputChange}
            placeholder="Message..."
            className={`flex-1 bg-transparent ${
              compact ? "text-xs" : "text-sm"
            } text-gray-900 outline-none placeholder-gray-500`}
          />

          {/* Media File Attachment Hidden Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {messageText.trim() || selectedFile ? (
            /* Send Button */
            <button
              type="submit"
              disabled={sendingMessage}
              className={`text-[#0095F6] hover:text-[#1877F2] font-semibold ${
                compact ? "text-xs" : "text-sm"
              } cursor-pointer transition disabled:opacity-50 flex-shrink-0 px-1`}
            >
              {sendingMessage ? "..." : "Send"}
            </button>
          ) : (
            /* Photo & Instant Heart Buttons when empty */
            <div
              className={`flex items-center ${
                compact ? "space-x-2" : "space-x-3"
              } flex-shrink-0 text-gray-800`}
            >
              <button
                type="button"
                onClick={() => fileInputRef?.current?.click()}
                className={`hover:text-black ${
                  compact ? "text-xl" : "text-2xl"
                } cursor-pointer transition active:scale-90`}
                title="Attach photo or video"
                aria-label="Attach photo or video"
              >
                <IoImageOutline />
              </button>
              <button
                type="button"
                onClick={handleSendHeart}
                className={`hover:text-red-500 ${
                  compact ? "text-xl" : "text-2xl"
                } cursor-pointer transition active:scale-125`}
                title="Send heart"
                aria-label="Send heart"
              >
                <IoHeartOutline />
              </button>
            </div>
          )}

          {/* Emoji Drawer */}
          <EmojiDrawer
            isOpen={showEmoji}
            onClose={() => setShowEmoji?.(false)}
            onEmojiSelect={(emoji) => {
              setMessageText?.((prev) => prev + emoji);
              messageInputRef?.current?.focus();
            }}
            position="top-left"
            width={compact ? 280 : 300}
            height={compact ? 300 : 340}
          />
        </form>
      </div>
    </>
  );
}

export default ChatInputBar;
