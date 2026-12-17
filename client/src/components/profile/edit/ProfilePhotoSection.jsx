import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import { Camera, Check, Loader2, Upload, X } from "lucide-react";
import toast from "react-hot-toast";
import Avatar from "../../common/Avatar";
import AvatarPicker from "./AvatarPicker";
import {
  updateProfileAsync,
  uploadProfilePicAsync,
  usersSelector,
} from "../../../redux/slices/usersSlice";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

// gender and username only pick the fallback avatar while the form is being edited
export function ProfilePhotoSection({ gender, username }) {
  const dispatch = useDispatch();
  const { signedUser } = useSelector(usersSelector);
  const [profilePic, setProfilePic] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);

  useEffect(() => {
    if (signedUser?.profilePic) setPreviewImage(signedUser.profilePic);
  }, [signedUser]);

  const showSuccess = () => {
    setUploadSuccess(true);
    setTimeout(() => setUploadSuccess(false), 3000);
  };

  const handleSelectAvatar = async (avatarUrl) => {
    setPreviewImage(avatarUrl);
    setProfilePic(null);
    setAvatarLoading(true);
    try {
      await dispatch(updateProfileAsync({ profilePic: avatarUrl })).unwrap();
      showSuccess();
    } catch (err) {
      console.error("Error updating avatar:", err);
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleProfilePicUpload = async (e) => {
    e.preventDefault();
    if (profilePic) {
      setUploadLoading(true);
      const data = new FormData();
      data.append("profilePic", profilePic);

      try {
        await dispatch(uploadProfilePicAsync(data)).unwrap();
        setProfilePic(null);
        showSuccess();
      } catch (error) {
        console.error("Error uploading profile picture:", error);
      } finally {
        setUploadLoading(false);
      }
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (!selectedFile.type.match("image.*")) {
        toast.error("Please select an image file");
        return;
      }

      if (selectedFile.size > MAX_PHOTO_BYTES) {
        toast.error("File size should be less than 5MB");
        return;
      }

      setProfilePic(selectedFile);
      setPreviewImage(URL.createObjectURL(selectedFile));
      setUploadSuccess(false);
    }
  };

  const removeSelectedImage = () => {
    setProfilePic(null);
    setPreviewImage(signedUser?.profilePic || null);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl shadow-xs border border-gray-200/80 p-4 sm:p-6 mb-4 sm:mb-6"
    >
      <div className="flex items-center mb-4">
        <Camera className="text-[#0095F6] mr-2" size={20} />
        <h2 className="text-sm sm:text-base font-bold text-gray-900">Profile Photo</h2>
      </div>

      <div className="flex flex-col items-center">
        <div className="relative mb-4 group">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-4 border-white shadow-md bg-gray-100 flex items-center justify-center">
            <Avatar
              src={previewImage || signedUser?.profilePic}
              alt="Profile Preview"
              gender={gender || signedUser?.gender}
              username={username || signedUser?.username}
              className="w-full h-full object-cover"
            />
          </div>

          {profilePic && (
            <button
              type="button"
              onClick={removeSelectedImage}
              className="absolute top-0 right-0 bg-red-500 text-white p-1 rounded-full shadow cursor-pointer"
            >
              <X size={14} />
            </button>
          )}

          <label
            htmlFor="profilePicInput"
            className="absolute bottom-0 right-0 bg-[#0095F6] hover:bg-[#1877F2] text-white p-2 rounded-full cursor-pointer shadow-md transition"
          >
            <Camera size={16} />
          </label>
          <input
            type="file"
            id="profilePicInput"
            onChange={handleFileChange}
            className="hidden"
            accept="image/*"
          />
        </div>

        {profilePic && (
          <div className="text-center mb-2">
            <p className="text-xs text-gray-500 mb-2 truncate max-w-[240px]">
              Selected: {profilePic.name}
            </p>
            <button
              onClick={handleProfilePicUpload}
              disabled={uploadLoading}
              className="bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-semibold px-4 py-2 rounded-full transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
            >
              {uploadLoading ? (
                <>
                  <Loader2 size={14} className="animate-spin mr-1" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Upload size={14} className="mr-1" />
                  <span>Upload Picture</span>
                </>
              )}
            </button>
          </div>
        )}

        {uploadSuccess && (
          <div className="flex items-center text-green-600 bg-green-50 px-3 py-1.5 rounded-full text-xs font-medium mt-1">
            <Check size={14} className="mr-1" />
            Profile picture updated!
          </div>
        )}

        <AvatarPicker
          selectedUrl={previewImage || signedUser?.profilePic}
          disabled={avatarLoading}
          onSelect={handleSelectAvatar}
        />
      </div>
    </motion.div>
  );
}

export default ProfilePhotoSection;
