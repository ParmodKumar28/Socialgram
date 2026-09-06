import { Link } from "react-router-dom";
import { IoPersonCircle } from "react-icons/io5";
import { FaHeart } from "react-icons/fa";
import InstagramVideoPlayer from "./InstagramVideoPlayer";
import { isVideoMedia } from "../../utils";

export function PostMedia({
  media,
  mediaType,
  tags = [],
  showHeart,
  showTags,
  setShowTags,
  onTap,
  onDoubleTap,
  onTagClick,
  className = "relative aspect-square w-full bg-black overflow-hidden flex items-center justify-center cursor-pointer select-none",
}) {
  const isVideo = isVideoMedia(media, mediaType);

  return (
    <div
      className={className}
      onClick={onTap}
      onDoubleClick={onDoubleTap}
    >
      {isVideo ? (
        <InstagramVideoPlayer
          src={media}
          className="w-full h-full"
          autoPlay={false}
          onDoubleTap={onDoubleTap}
        />
      ) : (
        <img
          className="w-full h-full object-cover pointer-events-none"
          src={media}
          alt="Post media"
        />
      )}

      {/* Double tap heart animation */}
      {showHeart && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
          <FaHeart className="text-[#FF3040] text-9xl drop-shadow-[0_0_35px_rgba(255,48,64,0.75)] animate-insta-heart-pop" />
        </div>
      )}

      {/* Tagged users overlay button & pills */}
      {tags && tags.length > 0 && (
        <div className="absolute bottom-3 left-3 z-20">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowTags((prev) => !prev);
            }}
            className="bg-black/70 hover:bg-black text-white p-1.5 rounded-full backdrop-blur-xs transition shadow-md cursor-pointer"
            aria-label="View tagged users"
          >
            <IoPersonCircle className="text-xl" />
          </button>

          {/* Tag Pills Overlay */}
          {showTags && (
            <div className="flex flex-wrap gap-1.5 mt-2 max-w-xs animate-in fade-in zoom-in-95 duration-150">
              {tags.map((tagUser) => {
                const tagId = tagUser?._id || tagUser;
                const tagUsername = tagUser?.username || tagUser?.name || "user";
                return (
                  <Link
                    key={tagId}
                    to={`/profile/${tagId}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onTagClick?.();
                    }}
                    className="inline-flex items-center space-x-1.5 bg-black/85 text-white text-xs font-semibold px-3 py-1 rounded-full backdrop-blur-md hover:bg-black transition shadow-lg"
                  >
                    <span>@{tagUsername}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default PostMedia;
