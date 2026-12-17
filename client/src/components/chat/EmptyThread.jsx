import { IoPaperPlaneOutline } from "react-icons/io5";

export function EmptyThread({ onNewMessage }) {
  return (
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
        onClick={onNewMessage}
        className="bg-[#0095F6] hover:bg-[#1877F2] text-white font-semibold text-sm px-5 py-2 rounded-xl transition shadow-xs cursor-pointer active:scale-95"
      >
        Send message
      </button>
    </div>
  );
}

export default EmptyThread;
