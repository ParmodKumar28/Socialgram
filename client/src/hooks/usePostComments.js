import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { commentService } from "../services";
import { addToTree, removeFromTree } from "../utils/commentTree";
import { focusAtEnd } from "../utils/focusAtEnd";

// Comment list and composer of one post.
// enabled: fetch only once the comments are needed. mention: prefill "@name " on reply.
export function usePostComments(postId, { initialComments, enabled = true, mention = true } = {}) {
  const [comments, setComments] = useState(initialComments || []);
  const [loading, setLoading] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const inputRef = useRef(null);

  const fetchComments = useCallback(async () => {
    if (!postId) return;
    setLoading(true);
    try {
      const response = await commentService.getComments(postId);
      setComments(response.data?.comments || []);
    } catch (error) {
      console.error("Error fetching comments:", error);
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    if (enabled) fetchComments();
  }, [enabled, fetchComments]);

  const reply = ({ commentId, username }) => {
    setReplyingTo({ commentId, username });
    if (mention) {
      setCommentText(`@${username} `);
      focusAtEnd(inputRef);
    }
  };

  const cancelReply = () => {
    setReplyingTo(null);
    if (mention) setCommentText("");
  };

  const remove = (commentId) => setComments((prev) => removeFromTree(prev, commentId));

  const submit = async (event) => {
    event?.preventDefault?.();
    const text = commentText.trim();
    if (!text) return;
    const parentId = replyingTo?.commentId || null;

    setCommentText("");
    setReplyingTo(null);
    setShowEmoji(false);

    try {
      const response = await commentService.addComment(postId, text, parentId);
      const comment = response.data?.comment;
      if (comment) setComments((prev) => addToTree(prev, comment, parentId));
    } catch (error) {
      console.error("Error adding comment:", error);
      toast.error("Failed to post comment");
    }
  };

  return {
    comments,
    loading,
    commentText,
    setCommentText,
    replyingTo,
    showEmoji,
    setShowEmoji,
    inputRef,
    reply,
    cancelReply,
    remove,
    submit,
  };
}
