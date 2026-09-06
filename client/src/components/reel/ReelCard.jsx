import { useState, useEffect, useRef, useCallback } from "react";
import { useDispatch } from "react-redux";
import { Link } from "react-router-dom";
import {
  IoHeartOutline,
  IoHeartSharp,
  IoChatbubbleOutline,
  IoPaperPlaneOutline,
  IoBookmarkOutline,
  IoBookmarkSharp,
  IoVolumeMuteOutline,
  IoVolumeHighOutline,
  IoPlay,
  IoMusicalNotes,
} from "react-icons/io5";
import { FaHeart } from "react-icons/fa";
import Avatar from "../common/Avatar";
import LikeList from "../post/LikeList";
import SharePostModal from "../post/SharePostModal";
import ReelActions from "./ReelActions";
import ReelCommentsDrawer from "./ReelCommentsDrawer";
import { toggleSavePostAsync } from "../../redux/slices/postsSlice";
import {
  toggleFollowAsync,
  unfollowUserAsync,
} from "../../redux/slices/followersSlice";
import { likeService, commentService } from "../../services";

export function ReelCard({
  reel,
  isActive,
  isMuted,
  onToggleMute,
  currentUserId,
  signedUser,
  isSaved,
  authorStoryGroup,
  authorHasStories,
  onOpenStory,
  following,
}) {
  const dispatch = useDispatch();
  const videoRef = useRef(null);
  const clickTimeoutRef = useRef(null);
  const cardRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [likeList, setLikeList] = useState(reel.likes || []);
  const [likesCount, setLikesCount] = useState(reel.likes?.length || 0);
  const [isLiked, setIsLiked] = useState(
    (reel.likes || []).some(
      (l) => (l.user?._id || l.user || l)?.toString() === currentUserId?.toString()
    )
  );
  const [showLikes, setShowLikes] = useState(false);
  const [showHeartPop, setShowHeartPop] = useState(false);

  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState(reel.comments || []);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [showEmoji, setShowEmoji] = useState(false);

  const [isExpandedCaption, setIsExpandedCaption] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showShareModal, setShowShareModal] = useState(false);
  const [isFollowed, setIsFollowed] = useState(
    (following || []).some(
      (u) =>
        (u.following?._id || u.following || u._id)?.toString() ===
        (reel.user?._id || reel.user)?.toString()
    )
  );

  const username = reel.user?.username || reel.user?.name || "user";
  const isAuthor =
    currentUserId &&
    (reel.user?._id || reel.user)?.toString() === currentUserId.toString();

  const fetchLikes = useCallback(async () => {
    try {
      const res = await likeService.getLikes(reel._id, "Post");
      const list = res.data?.likes || [];
      setLikeList(list);
      setLikesCount(list.length);
      setIsLiked(
        list.some(
          (l) =>
            (l.user?._id || l.user || l)?.toString() === currentUserId?.toString()
        )
      );
    } catch (err) {
      console.error("Error fetching likes for reel:", err);
    }
  }, [reel._id, currentUserId]);

  const fetchComments = useCallback(async () => {
    setCommentsLoading(true);
    try {
      const res = await commentService.getComments(reel._id);
      if (res.data?.comments) {
        setComments(res.data.comments);
      }
    } catch (err) {
      console.error("Error fetching comments for reel:", err);
    } finally {
      setCommentsLoading(false);
    }
  }, [reel._id]);

  useEffect(() => {
    fetchLikes();
  }, [fetchLikes]);

  useEffect(() => {
    if (showComments) {
      fetchComments();
    }
  }, [showComments, fetchComments]);

  const isMutedRef = useRef(isMuted);
  useEffect(() => {
    isMutedRef.current = isMuted;
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.playsInline = true;
    let isMounted = true;

    if (isActive) {
      video.currentTime = 0;
      video.muted = isMutedRef.current;
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            if (isMounted) setIsPlaying(true);
          })
          .catch((err) => {
            if (err.name === "AbortError") return;
            // If browser blocked unmuted autoplay, smoothly retry muted
            video.muted = true;
            video
              .play()
              .then(() => {
                if (isMounted) setIsPlaying(true);
              })
              .catch(() => {
                if (isMounted) setIsPlaying(false);
              });
          });
      }
    } else {
      video.pause();
      if (isMounted) setIsPlaying(false);
    }

    return () => {
      isMounted = false;
    };
  }, [isActive]);

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    setProgress((video.currentTime / video.duration) * 100);
  };

  const handleTogglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      const p = video.play();
      if (p !== undefined) {
        p.then(() => setIsPlaying(true)).catch((err) => {
          if (err.name === "AbortError") return;
          video.muted = true;
          video
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        });
      }
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const lastTapRef = useRef(0);

  const handleVideoClick = (e) => {
    e?.stopPropagation?.();
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 280;

    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      if (clickTimeoutRef.current) {
        clearTimeout(clickTimeoutRef.current);
        clickTimeoutRef.current = null;
      }
      lastTapRef.current = 0;
      handleDoubleTap();
    } else {
      lastTapRef.current = now;
      if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = setTimeout(() => {
        clickTimeoutRef.current = null;
        handleTogglePlay();
      }, DOUBLE_TAP_DELAY);
    }
  };

  const handleLikeToggle = async () => {
    const prevLiked = isLiked;
    const nextLiked = !prevLiked;
    setIsLiked(nextLiked);
    setLikesCount((prev) => (nextLiked ? prev + 1 : Math.max(0, prev - 1)));

    try {
      const res = await likeService.toggleLike(reel._id, "Post");
      if (res.status === 200) {
        fetchLikes();
      } else {
        setIsLiked(prevLiked);
        setLikesCount((prev) => (prevLiked ? prev + 1 : Math.max(0, prev - 1)));
      }
    } catch (err) {
      console.error("Failed to toggle like on reel:", err);
      setIsLiked(prevLiked);
      setLikesCount((prev) => (prevLiked ? prev + 1 : Math.max(0, prev - 1)));
    }
  };

  const handleDoubleTap = () => {
    setShowHeartPop(true);
    setTimeout(() => setShowHeartPop(false), 900);

    if (!isLiked) {
      handleLikeToggle();
    }
  };

  const handleOpenLikeList = (e) => {
    e?.stopPropagation?.();
    fetchLikes();
    setShowLikes(true);
  };

  const handleSaveToggle = async () => {
    try {
      await dispatch(toggleSavePostAsync(reel._id)).unwrap();
    } catch (err) {
      console.error("Save toggle error:", err);
    }
  };

  const handleFollowToggle = async () => {
    const authorId = reel.user?._id || reel.user;
    try {
      if (isFollowed) {
        await dispatch(unfollowUserAsync(authorId));
        setIsFollowed(false);
      } else {
        await dispatch(toggleFollowAsync(authorId));
        setIsFollowed(true);
      }
    } catch (err) {
      console.error("Follow error:", err);
    }
  };

  const handleReply = (arg1, arg2) => {
    const commentId = typeof arg1 === "object" ? arg1?.commentId : arg1;
    const replyUsername = typeof arg1 === "object" ? arg1?.username : arg2 || "user";
    setReplyingTo({ commentId, username: replyUsername });
    setShowComments(true);
  };

  const handleCancelReply = () => {
    setReplyingTo(null);
  };

  const handleCommentDeleted = (deletedCommentId) => {
    setComments((prev) =>
      prev
        .filter((c) => c._id !== deletedCommentId)
        .map((c) => ({
          ...c,
          replies: Array.isArray(c.replies)
            ? c.replies.filter((r) => r._id !== deletedCommentId)
            : [],
        }))
    );
  };

  const handleAddComment = async (e) => {
    e?.preventDefault?.();
    if (!commentText.trim()) return;

    const textToAdd = commentText.trim();
    const parentId = replyingTo?.commentId || null;

    setCommentText("");
    setReplyingTo(null);
    setShowEmoji(false);

    try {
      const response = await commentService.addComment(
        reel._id,
        textToAdd,
        parentId
      );
      if (response.status === 201 && response.data?.comment) {
        const newComment = response.data.comment;
        setComments((prev) => {
          if (parentId) {
            return prev.map((c) => {
              if (c._id === parentId) {
                return {
                  ...c,
                  replies: [...(c.replies || []), newComment],
                };
              }
              return c;
            });
          }
          return [...prev, newComment];
        });
      }
    } catch (err) {
      console.error("Failed to add comment:", err);
    }
  };

  return (
    <div className="relative flex items-center justify-center h-full w-full">
      {/* Centered Reel Unit: Video is dead-center on screen */}
      <div className="relative flex items-end justify-center w-full h-full md:w-auto md:h-auto">
        {/* Desktop Left Side Author & Details Column (Anchored to Left of Video with Bottom Margin) */}
        <div className="hidden md:flex flex-col justify-end w-[255px] lg:w-[285px] absolute right-[calc(100%+16px)] bottom-4 z-20">
        <div className="bg-white/95 backdrop-blur-md rounded-2xl p-4 border border-gray-200/90 shadow-sm flex flex-col space-y-3">
          {/* Author info header */}
          <div className="flex items-center justify-between space-x-2">
            <div className="flex items-center space-x-2.5 min-w-0">
              {authorHasStories ? (
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenStory(authorStoryGroup);
                  }}
                  className="w-11 h-11 rounded-full p-[2px] ig-story-ring flex-shrink-0 cursor-pointer hover:scale-105 transition-transform"
                  title={`View ${username}'s story`}
                >
                  <Avatar
                    src={reel.user?.profilePic}
                    alt={username}
                    gender={reel.user?.gender}
                    username={username}
                    className="w-full h-full rounded-full object-cover border-2 border-white bg-white"
                  />
                </div>
              ) : (
                <Link
                  to={`/profile/${reel.user?._id || ""}`}
                  className="w-10 h-10 rounded-full flex-shrink-0 overflow-hidden hover:opacity-90"
                >
                  <Avatar
                    src={reel.user?.profilePic}
                    alt={username}
                    gender={reel.user?.gender}
                    username={username}
                    className="w-full h-full rounded-full object-cover"
                  />
                </Link>
              )}

              <div className="flex flex-col min-w-0">
                <Link
                  to={`/profile/${reel.user?._id || ""}`}
                  className="font-bold text-sm text-gray-900 hover:underline truncate"
                >
                  {username}
                </Link>
                {reel.user?.name && (
                  <span className="text-[11px] text-gray-400 truncate">
                    {reel.user.name}
                  </span>
                )}
              </div>
            </div>

            {!isAuthor && (
              <button
                type="button"
                onClick={handleFollowToggle}
                className={`text-xs font-semibold px-3 py-1 rounded-lg transition cursor-pointer active:scale-95 flex-shrink-0 ${
                  isFollowed
                    ? "bg-gray-100 hover:bg-gray-200 text-gray-800"
                    : "bg-[#0095F6] hover:bg-[#1877F2] text-white"
                }`}
              >
                {isFollowed ? "Following" : "Follow"}
              </button>
            )}
          </div>

          {/* Caption */}
          {reel.caption && (
            <div className="pt-1">
              <p
                className={`text-xs text-gray-800 leading-relaxed whitespace-pre-wrap ${
                  !isExpandedCaption && "line-clamp-3"
                }`}
              >
                {reel.caption}
              </p>
              {reel.caption.length > 90 && (
                <button
                  type="button"
                  onClick={() => setIsExpandedCaption((prev) => !prev)}
                  className="text-[11px] font-semibold text-gray-500 hover:text-black mt-1 cursor-pointer"
                >
                  {isExpandedCaption ? "Show less" : "...more"}
                </button>
              )}
            </div>
          )}

          {/* Audio info */}
          <div className="flex items-center space-x-2 text-gray-500 text-xs pt-1 border-t border-gray-100">
            <IoMusicalNotes className="text-sm text-gray-600 flex-shrink-0" />
            <span className="truncate">
              {username} • Original audio
            </span>
          </div>
        </div>
      </div>

      {/* Reel Video Container */}
      <div
        ref={cardRef}
        className="relative w-full h-[100dvh] md:w-[485px] lg:w-[510px] md:h-[95vh] md:max-h-[920px] bg-black rounded-none md:rounded-2xl overflow-hidden select-none flex items-center justify-center border-none md:border md:border-gray-200/80 shadow-none md:shadow-2xl flex-shrink-0"
      >
        {/* Video click / tap area */}
        <div
          className="relative w-full h-full flex items-center justify-center bg-black cursor-pointer"
          onClick={handleVideoClick}
        >
          <video
            ref={videoRef}
            src={reel.media}
            className="w-full h-full object-cover pointer-events-none"
            loop
            playsInline
            preload="auto"
            muted={isMuted}
            onTimeUpdate={handleTimeUpdate}
          />

          {/* Play / Pause indicator */}
          {!isPlaying && (
            <div
              onClick={handleVideoClick}
              className="absolute inset-0 flex items-center justify-center bg-black/25 pointer-events-auto cursor-pointer z-20"
            >
              <div className="w-16 h-16 rounded-full bg-black/65 backdrop-blur-md flex items-center justify-center text-white text-3xl shadow-lg border border-white/20">
                <IoPlay className="translate-x-0.5" />
              </div>
            </div>
          )}

          {/* Double-tap heart pop animation */}
          {showHeartPop && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
              <FaHeart className="text-[#FF3040] text-9xl drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)] animate-ping [animation-duration:650ms]" />
            </div>
          )}

          {/* Sound Mute/Unmute Floating Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
            className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 active:scale-95 text-white flex items-center justify-center backdrop-blur-md border border-white/20 transition cursor-pointer shadow-lg"
            title={isMuted ? "Unmute sound" : "Mute sound"}
            aria-label="Toggle mute"
          >
            {isMuted ? (
              <IoVolumeMuteOutline className="text-lg" />
            ) : (
              <IoVolumeHighOutline className="text-lg" />
            )}
          </button>

          {/* Scrub Progress Bar */}
          <div className="absolute bottom-12 md:bottom-0 inset-x-0 h-1 bg-white/20 z-30">
            <div
              className="h-full bg-white transition-all duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Mobile Right-Side Vertical Action Bar */}
        <div className="md:hidden">
          <ReelActions
            isLiked={isLiked}
            likesCount={likesCount}
            onToggleLike={handleLikeToggle}
            onOpenLikes={handleOpenLikeList}
            commentsCount={comments.length}
            onOpenComments={() => setShowComments(true)}
            onOpenShare={() => setShowShareModal(true)}
            isSaved={isSaved}
            onToggleSave={handleSaveToggle}
            author={reel.user}
            username={username}
          />
        </div>

        {/* Bottom Left Author & Caption Overlay - Mobile Only */}
        <div className="md:hidden absolute inset-x-0 bottom-0 pt-28 pb-16 pl-3.5 sm:pl-4 pr-16 bg-gradient-to-t from-black/95 via-black/50 to-transparent z-10 text-white flex flex-col space-y-2 pointer-events-none">
          {/* Author info */}
          <div className="flex items-center space-x-2.5 pointer-events-auto">
            {authorHasStories ? (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenStory(authorStoryGroup);
                }}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full p-[2px] ig-story-ring flex-shrink-0 cursor-pointer hover:scale-105 transition-transform"
                title={`View ${username}'s story`}
              >
                <Avatar
                  src={reel.user?.profilePic}
                  alt={username}
                  gender={reel.user?.gender}
                  username={username}
                  className="w-full h-full rounded-full object-cover border-2 border-white bg-white"
                />
              </div>
            ) : (
              <Link
                to={`/profile/${reel.user?._id || ""}`}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex-shrink-0 overflow-hidden hover:opacity-90"
              >
                <Avatar
                  src={reel.user?.profilePic}
                  alt={username}
                  gender={reel.user?.gender}
                  username={username}
                  className="w-full h-full rounded-full object-cover"
                />
              </Link>
            )}

            <Link
              to={`/profile/${reel.user?._id || ""}`}
              className="font-bold text-xs sm:text-sm text-white hover:underline tracking-tight flex items-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]"
            >
              {username}
            </Link>

            {!isAuthor && (
              <button
                type="button"
                onClick={handleFollowToggle}
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border transition cursor-pointer active:scale-95 ${
                  isFollowed
                    ? "bg-white/15 text-white/90 border-white/20 hover:bg-white/25"
                    : "bg-white text-black border-transparent hover:bg-white/90"
                }`}
              >
                {isFollowed ? "Following" : "Follow"}
              </button>
            )}
          </div>

          {/* Caption */}
          {reel.caption && (
            <div className="pointer-events-auto">
              <p
                className={`text-xs text-white/95 leading-relaxed drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
                  !isExpandedCaption && "line-clamp-2"
                }`}
              >
                {reel.caption}
              </p>
              {reel.caption.length > 80 && (
                <button
                  type="button"
                  onClick={() => setIsExpandedCaption((prev) => !prev)}
                  className="text-[11px] font-semibold text-white/70 hover:text-white mt-0.5 cursor-pointer"
                >
                  {isExpandedCaption ? "less" : "...more"}
                </button>
              )}
            </div>
          )}

          {/* Audio pill */}
          <div className="flex items-center space-x-2 text-white/80 text-[11px] pointer-events-auto pt-0.5">
            <IoMusicalNotes className="text-xs flex-shrink-0" />
            <span className="truncate max-w-[200px]">
              {username} • Original audio
            </span>
          </div>
        </div>

        {/* Reel Comments Drawer */}
        <ReelCommentsDrawer
          isOpen={showComments}
          onClose={() => setShowComments(false)}
          comments={comments}
          commentsLoading={commentsLoading}
          onReply={handleReply}
          onCommentDeleted={handleCommentDeleted}
          replyingTo={replyingTo}
          onCancelReply={handleCancelReply}
          commentText={commentText}
          setCommentText={setCommentText}
          onAddComment={handleAddComment}
          showEmoji={showEmoji}
          setShowEmoji={setShowEmoji}
          signedUser={signedUser}
        />
      </div>

      {/* Desktop Side Action Column (Anchored to Right of Video with Bottom Margin) */}
      <div className="hidden md:flex flex-col items-center space-y-4 absolute left-[calc(100%+16px)] bottom-4 text-gray-800 flex-shrink-0 z-20">
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={handleLikeToggle}
            className="w-11 h-11 rounded-full bg-white/85 hover:bg-white active:scale-90 backdrop-blur-xl border border-gray-200/80 flex items-center justify-center text-gray-800 transition hover:scale-105 cursor-pointer shadow-md hover:shadow-lg"
            aria-label="Like reel"
          >
            {isLiked ? (
              <IoHeartSharp className="text-2xl text-[#FF3040] animate-in zoom-in-75 duration-150" />
            ) : (
              <IoHeartOutline className="text-2xl text-gray-800" />
            )}
          </button>
          <button
            type="button"
            onClick={handleOpenLikeList}
            className="text-xs font-bold mt-1 text-gray-700 hover:text-black hover:underline cursor-pointer"
            title="View likes"
          >
            {likesCount}
          </button>
        </div>

        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => setShowComments(true)}
            className="w-11 h-11 rounded-full bg-white/85 hover:bg-white active:scale-90 backdrop-blur-xl border border-gray-200/80 flex items-center justify-center text-gray-800 transition hover:scale-105 cursor-pointer shadow-md hover:shadow-lg"
            aria-label="Comment on reel"
          >
            <IoChatbubbleOutline className="text-2xl text-gray-800" />
          </button>
          <span className="text-xs font-bold mt-1 text-gray-700">
            {comments.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowShareModal(true)}
          className="w-11 h-11 rounded-full bg-white/85 hover:bg-white active:scale-90 backdrop-blur-xl border border-gray-200/80 flex items-center justify-center text-gray-800 transition hover:scale-105 cursor-pointer shadow-md hover:shadow-lg"
          aria-label="Share reel"
        >
          <IoPaperPlaneOutline className="text-2xl text-gray-800" />
        </button>

        <button
          type="button"
          onClick={handleSaveToggle}
          className="w-11 h-11 rounded-full bg-white/85 hover:bg-white active:scale-90 backdrop-blur-xl border border-gray-200/80 flex items-center justify-center text-gray-800 transition hover:scale-105 cursor-pointer shadow-md hover:shadow-lg"
          aria-label="Save reel"
        >
          {isSaved ? (
            <IoBookmarkSharp className="text-2xl text-[#0095F6]" />
          ) : (
            <IoBookmarkOutline className="text-2xl text-gray-800" />
          )}
        </button>

        <div className="pt-2">
          <div className="w-10 h-10 rounded-full border-2 border-white bg-black flex items-center justify-center shadow-lg animate-spin [animation-duration:5s]">
            <Avatar
              src={reel.user?.profilePic}
              alt={username}
              gender={reel.user?.gender}
              username={username}
              className="w-6 h-6 rounded-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* End of Centered Reel Unit */}
      </div>

      {/* Like List Modal */}
      {showLikes && (
        <LikeList likes={likeList} onClose={() => setShowLikes(false)} />
      )}

      {/* Share Post Modal */}
      <SharePostModal
        post={reel}
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
      />
    </div>
  );
}

export default ReelCard;
