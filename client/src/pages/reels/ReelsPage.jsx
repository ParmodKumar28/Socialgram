import { useState, useEffect, useRef, useCallback } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { IoChevronUp, IoChevronDown, IoCameraOutline } from "react-icons/io5";
import StoryViewerModal from "../../components/story/StoryViewerModal";
import ReelCard from "../../components/reel/ReelCard";
import { usersSelector } from "../../redux/slices/usersSlice";
import { postsSelector } from "../../redux/slices/postsSlice";
import { followersSelector } from "../../redux/slices/followersSlice";
import { storiesSelector } from "../../redux/slices/storiesSlice";
import { postService } from "../../services";

export function ReelsPage() {
  const { userId: currentUserId, signedUser } = useSelector(usersSelector);
  const { savedPostIds = [] } = useSelector(postsSelector);
  const { following = [] } = useSelector(followersSelector);
  const { feedStories = [] } = useSelector(storiesSelector);

  const [reels, setReels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [activeStoryGroup, setActiveStoryGroup] = useState(null);

  const containerRef = useRef(null);

  // Fetch reels from API
  const fetchReels = useCallback(async () => {
    setLoading(true);
    try {
      const res = await postService.getReels();
      if (res.data?.reels && res.data.reels.length > 0) {
        setReels(res.data.reels);
      } else {
        // Fallback to getAllPosts filtering videos
        const allRes = await postService.getAllPosts();
        const allPosts = allRes.data?.posts || allRes.data || [];
        const videoPosts = allPosts.filter(
          (p) =>
            p.mediaType === "video" ||
            /\.(mp4|webm|mov|ogg|m4v)(\?.*)?$/i.test(p.media || "")
        );
        setReels(videoPosts);
      }
    } catch (err) {
      console.error("Failed to load reels:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReels();
  }, [fetchReels]);

  // Observer to track which reel is currently centered in viewport
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const children = Array.from(container.children);
      const containerTop = container.scrollTop;
      const containerHeight = container.clientHeight;

      let closestIdx = 0;
      let minDistance = Infinity;

      children.forEach((child, idx) => {
        const childCenter = child.offsetTop + child.clientHeight / 2;
        const viewportCenter = containerTop + containerHeight / 2;
        const distance = Math.abs(childCenter - viewportCenter);
        if (distance < minDistance) {
          minDistance = distance;
          closestIdx = idx;
        }
      });

      if (closestIdx !== activeIndex && closestIdx < reels.length) {
        setActiveIndex(closestIdx);
      }
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, [activeIndex, reels.length]);

  const scrollToReel = (index) => {
    if (index >= 0 && index < reels.length) {
      const target = containerRef.current?.children[index];
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const handleScrollUp = () => {
    scrollToReel(activeIndex - 1);
  };

  const handleScrollDown = () => {
    scrollToReel(activeIndex + 1);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        handleScrollDown();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        handleScrollUp();
      } else if (e.key === "m" || e.key === "M") {
        setIsMuted((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, reels.length]);

  if (loading) {
    return (
      <div className="relative w-full h-[100dvh] md:h-screen bg-[#fafbfc] flex items-center justify-center overflow-hidden p-0 md:p-4 select-none">
        {/* Subtle Ambient Glow */}
        <div
          className="absolute w-[500px] h-[500px] rounded-full blur-[120px] opacity-15 pointer-events-none"
          style={{
            background: "radial-gradient(circle, #FD1D1D 0%, #833AB4 50%, #5851DB 100%)",
          }}
        />

        {/* Centered Reel Unit Skeleton - White Theme (1:1 Accurate to ReelCard) */}
        <div className="relative flex items-end justify-center w-full h-full md:w-auto md:h-auto">
          {/* Left Details Skeleton on Desktop */}
          <div className="hidden md:flex flex-col justify-end w-[255px] lg:w-[285px] absolute right-[calc(100%+16px)] bottom-4 z-20 animate-pulse">
            <div className="bg-white/95 backdrop-blur-md rounded-2xl p-4 border border-gray-200/90 shadow-sm flex flex-col space-y-3">
              <div className="flex items-center justify-between space-x-2">
                <div className="flex items-center space-x-2.5">
                  <div className="w-10 h-10 rounded-full bg-gray-200" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-24 bg-gray-200 rounded-md" />
                    <div className="h-2.5 w-16 bg-gray-100 rounded-md" />
                  </div>
                </div>
                <div className="h-6 w-14 bg-gray-200 rounded-lg" />
              </div>
              <div className="space-y-1.5 pt-1">
                <div className="h-3 w-full bg-gray-200 rounded" />
                <div className="h-3 w-4/5 bg-gray-100 rounded" />
              </div>
              <div className="h-3 w-32 bg-gray-100 rounded-md pt-1" />
            </div>
          </div>

          {/* Center Video Card Skeleton (Accurate Width & Height, White Theme on Mobile & Desktop) */}
          <div className="relative w-full h-[100dvh] md:w-[485px] lg:w-[510px] md:h-[95vh] md:max-h-[920px] rounded-none md:rounded-2xl bg-white border-none md:border md:border-gray-200/90 shadow-none md:shadow-xl overflow-hidden flex flex-col justify-between p-4 sm:p-5 animate-pulse flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="h-6 w-20 bg-gray-200 rounded-md" />
              <div className="w-9 h-9 rounded-full bg-gray-100" />
            </div>

            <div className="self-center w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center border border-gray-200">
              <div className="w-8 h-8 rounded-full bg-gray-200" />
            </div>

            {/* Mobile bottom details skeleton - White Theme */}
            <div className="md:hidden space-y-2.5 pb-16">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-full bg-gray-200" />
                <div className="h-3.5 w-24 bg-gray-200 rounded" />
              </div>
              <div className="space-y-1.5">
                <div className="h-3 w-3/4 bg-gray-200 rounded" />
                <div className="h-2.5 w-1/2 bg-gray-100 rounded" />
              </div>
            </div>
          </div>

          {/* Right Actions Skeleton on Desktop */}
          <div className="hidden md:flex flex-col items-center space-y-4 absolute left-[calc(100%+16px)] bottom-4 flex-shrink-0 z-20 animate-pulse">
            <div className="w-11 h-11 rounded-full bg-white border border-gray-200 shadow-sm" />
            <div className="w-11 h-11 rounded-full bg-white border border-gray-200 shadow-sm" />
            <div className="w-11 h-11 rounded-full bg-white border border-gray-200 shadow-sm" />
            <div className="w-11 h-11 rounded-full bg-white border border-gray-200 shadow-sm" />
            <div className="w-10 h-10 rounded-full bg-white border border-gray-200 shadow-sm mt-2" />
          </div>
        </div>
      </div>
    );
  }

  if (reels.length === 0) {
    return (
      <div className="relative w-full h-[100dvh] md:h-screen bg-black md:bg-[#fafbfc] flex items-center justify-center p-4">
        <div className="text-center max-w-sm p-8 bg-white rounded-2xl border border-gray-200 shadow-sm flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-4">
            <IoCameraOutline className="text-3xl" />
          </div>
          <h3 className="font-bold text-lg text-gray-900 mb-1">No Reels Yet</h3>
          <p className="text-xs text-gray-500 mb-6">
            When users post video reels, they will appear here. Be the first to share one!
          </p>
          <Link
            to="/create"
            className="px-5 py-2 rounded-xl bg-[#0095F6] hover:bg-[#1877F2] text-white font-semibold text-xs transition"
          >
            Create Video Post
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[100dvh] md:h-screen bg-black md:bg-[#fafbfc] flex items-center justify-center overflow-hidden">
      {/* Desktop Up / Down floating navigation buttons */}
      <div className="hidden lg:flex fixed right-8 top-1/2 -translate-y-1/2 z-30 flex-col space-y-3">
        <button
          type="button"
          onClick={handleScrollUp}
          disabled={activeIndex === 0}
          className="w-10 h-10 rounded-full bg-white border border-gray-200 text-gray-700 hover:text-black hover:shadow-md disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition active:scale-95 shadow-xs"
          title="Previous Reel"
          aria-label="Previous reel"
        >
          <IoChevronUp className="text-xl" />
        </button>
        <button
          type="button"
          onClick={handleScrollDown}
          disabled={activeIndex === reels.length - 1}
          className="w-10 h-10 rounded-full bg-white border border-gray-200 text-gray-700 hover:text-black hover:shadow-md disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition active:scale-95 shadow-xs"
          title="Next Reel"
          aria-label="Next reel"
        >
          <IoChevronDown className="text-xl" />
        </button>
      </div>

      {/* Vertical Scroll Snap Container */}
      <div
        ref={containerRef}
        className="w-full h-full overflow-y-scroll snap-y snap-mandatory scrollbar-none flex flex-col items-center"
      >
        {reels.map((reel, index) => {
          const isActive = index === activeIndex;
          const isSaved = savedPostIds.includes(reel._id);

          const authorStoryGroup = feedStories.find(
            (g) =>
              (g.user?._id || g.user?.id)?.toString() ===
              (reel.user?._id || reel.user)?.toString()
          );
          const authorHasStories = Boolean(
            authorStoryGroup &&
              authorStoryGroup.stories &&
              authorStoryGroup.stories.length > 0
          );

          return (
            <div
              key={reel._id}
              className="w-full h-[100dvh] md:h-screen md:py-1 flex items-center justify-center snap-start snap-always flex-shrink-0"
            >
              <ReelCard
                reel={reel}
                isActive={isActive}
                isMuted={isMuted}
                onToggleMute={() => setIsMuted((prev) => !prev)}
                currentUserId={currentUserId}
                signedUser={signedUser}
                isSaved={isSaved}
                authorStoryGroup={authorStoryGroup}
                authorHasStories={authorHasStories}
                onOpenStory={(group) => setActiveStoryGroup(group)}
                following={following}
              />
            </div>
          );
        })}
      </div>

      {/* Story Viewer Modal if user clicks story ring on author avatar */}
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

export default ReelsPage;
