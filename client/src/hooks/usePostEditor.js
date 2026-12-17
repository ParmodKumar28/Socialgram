import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { userService } from "../services";
import { usersSelector } from "../redux/slices/usersSlice";
import { updatePostAsync } from "../redux/slices/postsSlice";
import { focusAtEnd } from "../utils/focusAtEnd";

const idOf = (tag) => tag._id || tag;

// Caption and tag editing. formProps plugs straight into <PostEditForm />
export function usePostEditor(post, onSaved) {
  const dispatch = useDispatch();
  const { signedUser } = useSelector(usersSelector);
  const [isEditing, setIsEditing] = useState(false);
  const [editedCaption, setEditedCaption] = useState("");
  const [editedTags, setEditedTags] = useState([]);
  const [editTagQuery, setEditTagQuery] = useState("");
  const [editSearchResults, setEditSearchResults] = useState([]);
  const [isSearchingEditTags, setIsSearchingEditTags] = useState(false);
  const [showEditTagInput, setShowEditTagInput] = useState(false);
  const [showEditEmojiPicker, setShowEditEmojiPicker] = useState(false);
  const [isSavingPost, setIsSavingPost] = useState(false);
  const editTextareaRef = useRef(null);

  useEffect(() => {
    if (!editTagQuery.trim()) {
      setEditSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearchingEditTags(true);
      try {
        const res = await userService.searchUsers(editTagQuery);
        setEditSearchResults(
          (res.data?.users || []).filter(
            (user) =>
              user._id !== signedUser?._id && !editedTags.some((tag) => idOf(tag) === user._id)
          )
        );
      } catch (err) {
        console.error("Failed to search users:", err);
      } finally {
        setIsSearchingEditTags(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [editTagQuery, signedUser?._id, editedTags]);

  const startEditing = () => {
    setEditedCaption(post?.caption || "");
    setEditedTags(post?.tags || []);
    setIsEditing(true);
    focusAtEnd(editTextareaRef);
  };

  const stopEditing = () => {
    setIsEditing(false);
    setShowEditEmojiPicker(false);
    setShowEditTagInput(false);
  };

  const onEditAddTag = (user) => {
    if (!editedTags.some((tag) => idOf(tag) === user._id)) {
      setEditedTags((prev) => [...prev, user]);
    }
    setEditTagQuery("");
    setEditSearchResults([]);
  };

  const onEditRemoveTag = (userId) =>
    setEditedTags((prev) => prev.filter((tag) => idOf(tag) !== userId));

  const onSave = async () => {
    setIsSavingPost(true);
    try {
      const { updatedPost } = await dispatch(
        updatePostAsync({
          postId: post._id,
          postData: { caption: editedCaption, tags: JSON.stringify(editedTags.map(idOf)) },
        })
      ).unwrap();
      if (updatedPost) onSaved(updatedPost);
      stopEditing();
      toast.success("Post updated");
    } catch (error) {
      console.error("Error updating post:", error);
    } finally {
      setIsSavingPost(false);
    }
  };

  return {
    isEditing,
    startEditing,
    formProps: {
      editedCaption,
      setEditedCaption,
      editedTags,
      editTextareaRef,
      showEditEmojiPicker,
      setShowEditEmojiPicker,
      showEditTagInput,
      setShowEditTagInput,
      editTagQuery,
      setEditTagQuery,
      editSearchResults,
      isSearchingEditTags,
      onEditAddTag,
      onEditRemoveTag,
      isSavingPost,
      onSave,
      onCancel: stopEditing,
    },
  };
}
