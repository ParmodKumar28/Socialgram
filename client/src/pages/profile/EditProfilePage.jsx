import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  deleteAccountAsync,
  updateProfileAsync,
  logoutAsync,
  usersSelector,
} from "../../redux/slices/usersSlice";
import { motion } from "framer-motion";
import { ChevronLeft, Loader2, LogOut } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import ProfilePhotoSection from "../../components/profile/edit/ProfilePhotoSection";
import { AdditionalFields, BasicFields } from "../../components/profile/edit/ProfileFields";
import PrivacyOptions from "../../components/profile/edit/PrivacyOptions";

const SECTIONS = [
  { id: "basic", label: "Basic Info" },
  { id: "additional", label: "Additional" },
  { id: "privacy", label: "Privacy" },
];

export function EditProfilePage() {
  const dispatch = useDispatch();
  const { signedUser, userLoading: profileLoading, userId } = useSelector(usersSelector);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    username: "",
    phone: "",
    dateOfBirth: "",
    gender: "",
    accountType: "public",
    bio: "",
    website: "",
  });
  const [activeSection, setActiveSection] = useState("basic");
  const [formErrors, setFormErrors] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    if (signedUser) {
      const user = signedUser;
      setFormData({
        name: user.name || "",
        email: user.email || "",
        username: user.username || "",
        phone: user.phone || "",
        dateOfBirth: user.dateOfBirth ? user.dateOfBirth.split("T")[0] : "",
        gender: user.gender || "",
        accountType: user.accountType || "public",
        bio: user.bio || "",
        website: user.website || "",
      });
    }
  }, [signedUser]);

  const handleInputChange = (e) => {
    const { id, name, value } = e.target;
    const fieldKey = name || id;
    setFormData((prev) => ({
      ...prev,
      [fieldKey]: value,
    }));

    if (formErrors[fieldKey]) {
      setFormErrors((prev) => ({
        ...prev,
        [fieldKey]: null,
      }));
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.name.trim()) errors.name = "Name is required";
    if (!formData.email.trim()) {
      errors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = "Email is invalid";
    }

    if (!formData.username.trim()) {
      errors.username = "Username is required";
    } else if (formData.username.includes(" ")) {
      errors.username = "Username cannot contain spaces";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const payload = { ...formData };
    if (!payload.phone) delete payload.phone;
    if (!payload.dateOfBirth) delete payload.dateOfBirth;
    if (!payload.website) delete payload.website;
    if (!payload.gender) delete payload.gender;

    try {
      await dispatch(updateProfileAsync(payload)).unwrap();
    } catch (err) {
      console.error("Error updating profile:", err);
    }
  };

  const handleLogout = async () => {
    try {
      await dispatch(logoutAsync());
      navigate("/login");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const handleDeleteProfile = async () => {
    if (
      window.confirm(
        "Are you sure you want to delete your profile? This action cannot be undone."
      )
    ) {
      try {
        await dispatch(deleteAccountAsync()).unwrap();
        navigate("/login");
      } catch (err) {
        console.error("Error deleting profile:", err);
      }
    }
  };

  return (
    <div className="min-h-screen py-4 sm:py-6 px-3 sm:px-4 pb-20 md:pb-8">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xs border border-gray-200/80 p-3.5 sm:p-4 mb-4 sm:mb-6 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link to={userId ? `/profile/${userId}` : "/"}>
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="bg-gray-100 p-2 rounded-full hover:bg-gray-200 transition cursor-pointer flex items-center justify-center"
              >
                <ChevronLeft size={20} className="text-gray-700" />
              </motion.div>
            </Link>
            <h1 className="text-base sm:text-lg font-bold text-gray-900">Edit Profile</h1>
          </div>
        </div>

        <ProfilePhotoSection gender={formData.gender} username={formData.username} />

        <div className="bg-white rounded-2xl shadow-xs border border-gray-200/80 overflow-hidden mb-6">
          <div className="flex border-b border-gray-100 bg-gray-50/50">
            {SECTIONS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveSection(id)}
                className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                  activeSection === id
                    ? "text-[#0095F6] border-b-2 border-[#0095F6] bg-white"
                    : "text-gray-400 hover:text-gray-700"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
            {activeSection === "basic" && (
              <BasicFields formData={formData} errors={formErrors} onChange={handleInputChange} />
            )}
            {activeSection === "additional" && (
              <AdditionalFields formData={formData} onChange={handleInputChange} />
            )}
            {activeSection === "privacy" && (
              <PrivacyOptions value={formData.accountType} onChange={handleInputChange} />
            )}

            <div className="pt-4 space-y-2.5">
              <button
                type="submit"
                disabled={profileLoading}
                className="w-full bg-[#0095F6] hover:bg-[#1877F2] active:scale-[0.99] disabled:opacity-50 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition shadow-xs flex justify-center items-center cursor-pointer"
              >
                {profileLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin mr-2" />
                    Saving Changes...
                  </>
                ) : (
                  "Save Changes"
                )}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full bg-gray-100 hover:bg-gray-200 active:scale-[0.99] text-gray-800 font-semibold py-2.5 px-4 rounded-xl text-sm transition flex justify-center items-center space-x-2 cursor-pointer"
              >
                <LogOut size={16} />
                <span>Log Out</span>
              </button>

              <button
                type="button"
                onClick={handleDeleteProfile}
                className="w-full bg-red-50 hover:bg-red-100 active:scale-[0.99] text-red-600 font-semibold py-2.5 px-4 rounded-xl text-sm transition border border-red-200 cursor-pointer"
              >
                Delete Account
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default EditProfilePage;
