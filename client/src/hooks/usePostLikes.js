import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { likeService } from "../services";
import { usersSelector } from "../redux/slices/usersSlice";

const likerId = (like) => String(like.user?._id || like.user || like);

// Likes of one post with an optimistic toggle
export function usePostLikes(postId, initialLikes) {
  const { userId, signedUser } = useSelector(usersSelector);
  const [likes, setLikes] = useState(initialLikes || []);
  const [showHeart, setShowHeart] = useState(false);
  const isLiked = likes.some((like) => likerId(like) === String(userId));

  const fetchLikes = useCallback(async () => {
    if (!postId) return;
    try {
      const response = await likeService.getLikes(postId, "Post");
      setLikes(response.data?.likes || []);
    } catch (error) {
      console.error("Error fetching likes:", error);
    }
  }, [postId]);

  useEffect(() => {
    fetchLikes();
  }, [fetchLikes]);

  const toggleLike = async () => {
    setLikes((prev) =>
      isLiked
        ? prev.filter((like) => likerId(like) !== String(userId))
        : [...prev, { user: signedUser || { _id: userId } }]
    );
    try {
      await likeService.toggleLike(postId, "Post");
    } catch (error) {
      console.error("Error toggling like:", error);
    }
    // The server's list is the truth, whether or not the toggle succeeded
    fetchLikes();
  };

  // Double tap only ever likes, never unlikes
  const likeWithHeart = () => {
    setShowHeart(true);
    setTimeout(() => setShowHeart(false), 800);
    if (!isLiked) toggleLike();
  };

  return { likes, isLiked, toggleLike, likeWithHeart, showHeart, fetchLikes };
}
