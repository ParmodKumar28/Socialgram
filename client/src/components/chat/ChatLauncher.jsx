import { useEffect, useRef, useState } from "react";
import { IoChevronUp } from "react-icons/io5";
import { PiPaperPlaneTiltFill } from "react-icons/pi";
import Avatar from "../common/Avatar";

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

// Entry point to the quick chat: a draggable button on phones, a pill on desktop
export function ChatLauncher({ totalUnreadCount, signedUser, onOpen }) {
  return (
    <>
      <MobileDraggableChatFAB totalUnreadCount={totalUnreadCount} onOpen={onOpen} />

      <div
        onClick={onOpen}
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
  );
}

export default ChatLauncher;
