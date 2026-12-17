import { useState } from "react";
import { useDispatch } from "react-redux";
import { IoVolumeMuteOutline, IoVolumeHighOutline, IoPlay } from "react-icons/io5";
import { FaHeart } from "react-icons/fa";
import LikeList from "../post/LikeList";
import SharePostModal from "../post/SharePostModal";
import ReelActions from "./ReelActions";
import ReelCommentsDrawer from "./ReelCommentsDrawer";
import ReelDesktopActions from "./ReelDesktopActions";
import ReelInfoPanel from "./ReelInfoPanel";
import ReelOverlay from "./ReelOverlay";
import { usePostComments } from "../../hooks/usePostComments";
import { usePostLikes } from "../../hooks/usePostLikes";
import { useReelPlayback } from "../../hooks/useReelPlayback";
import { toggleSavePostAsync } from "../../redux/slices/postsSlice";
import {
  toggleFollowAsync,
  unfollowUserAsync,
} from "../../redux/slices/followersSlice";

export function ReelCard({
  reel,
  isActive,
  isMuted,
  onToggleMute,
  currentUserId,
  signedUser,
  isSaved,
  authorStoryGroup,
  onOpenStory,
  following,
}) {
  const dispatch = useDispatch();
  const [showLikes, setShowLikes] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [isExpandedCaption, setIsExpandedCaption] = useState(false);
  const [isFollowed, setIsFollowed] = useState(
    (following || []).some(
      (u) =>
        (u.following?._id || u.following || u._id)?.toString() ===
        (reel.user?._id || reel.user)?.toString()
    )
  );

  const likes = usePostLikes(reel._id, reel.likes);
  const comments = usePostComments(reel._id, {
    initialComments: reel.comments,
    enabled: showComments,
    mention: false,
  });
  const { videoRef, isPlaying, progress, handleTimeUpdate, handleVideoClick } = useReelPlayback({
    isActive,
    isMuted,
    onDoubleTap: likes.likeWithHeart,
  });

  const username = reel.user?.username || reel.user?.name || "user";
  const isAuthor =
    currentUserId &&
    (reel.user?._id || reel.user)?.toString() === currentUserId.toString();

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

  const authorProps = {
    user: reel.user,
    username,
    caption: reel.caption,
    isAuthor,
    isFollowed,
    onToggleFollow: handleFollowToggle,
    storyGroup: authorStoryGroup,
    onOpenStory,
    isExpanded: isExpandedCaption,
    onToggleCaption: () => setIsExpandedCaption((prev) => !prev),
  };

  const actionProps = {
    isLiked: likes.isLiked,
    likesCount: likes.likes.length,
    onToggleLike: likes.toggleLike,
    onOpenLikes: (e) => {
      e?.stopPropagation?.();
      likes.fetchLikes();
      setShowLikes(true);
    },
    commentsCount: comments.comments.length,
    onOpenComments: () => setShowComments(true),
    onOpenShare: () => setShowShareModal(true),
    isSaved,
    onToggleSave: handleSaveToggle,
  };

  return (
    <div className="relative flex items-center justify-center h-full w-full">
      <div className="relative flex items-end justify-center w-full h-full md:w-auto md:h-auto">
        <ReelInfoPanel {...authorProps} />

      <div
        className="relative w-full h-[100dvh] md:w-[485px] lg:w-[510px] md:h-[95vh] md:max-h-[920px] bg-black rounded-none md:rounded-2xl overflow-hidden select-none flex items-center justify-center border-none md:border md:border-gray-200/80 shadow-none md:shadow-2xl flex-shrink-0"
      >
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

          {likes.showHeart && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
              <FaHeart className="text-[#FF3040] text-9xl drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)] animate-ping [animation-duration:650ms]" />
            </div>
          )}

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

          <div className="absolute bottom-12 md:bottom-0 inset-x-0 h-1 bg-white/20 z-30">
            <div
              className="h-full bg-white transition-all duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="md:hidden">
          <ReelActions {...actionProps} author={reel.user} username={username} />
        </div>

        <ReelOverlay {...authorProps} />

        <ReelCommentsDrawer
          isOpen={showComments}
          onClose={() => setShowComments(false)}
          comments={comments.comments}
          commentsLoading={comments.loading}
          onReply={comments.reply}
          onCommentDeleted={comments.remove}
          replyingTo={comments.replyingTo}
          onCancelReply={comments.cancelReply}
          commentText={comments.commentText}
          setCommentText={comments.setCommentText}
          onAddComment={comments.submit}
          showEmoji={comments.showEmoji}
          setShowEmoji={comments.setShowEmoji}
          signedUser={signedUser}
        />
      </div>

      <ReelDesktopActions
        user={reel.user}
        username={username}
        {...actionProps}
      />

      </div>

      {showLikes && (
        <LikeList likes={likes.likes} onClose={() => setShowLikes(false)} />
      )}

      <SharePostModal
        post={reel}
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
      />
    </div>
  );
}

export default ReelCard;
