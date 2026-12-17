import express from "express";
import {
  addProfilePic,
  deleteAccount,
  forgotPasswordOtp,
  getSuggestedUsers,
  searchUsers,
  logout,
  resetPassword,
  signIn,
  signUp,
  updatePassword,
  updateUserProfile,
  userData,
} from "../controller/user.controller.js";
import { auth } from "../../../middlewares/auth.js";
import upload from "../../../middlewares/file-upload.js";
import { authLimiter, passwordResetLimiter } from "../../../middlewares/security.js";

const userRouter = express.Router();

userRouter.post("/signup", authLimiter, signUp);

userRouter.post("/signin", authLimiter, signIn);

userRouter.get("/logout", auth, logout);

userRouter.get("/search", auth, searchUsers);

userRouter.put("/update-profile", auth, updateUserProfile);

userRouter.post(
  "/upload-profile-pic",
  auth,
  upload.single("profilePic"),
  addProfilePic
);

userRouter.get("/suggested-users", auth, getSuggestedUsers);

userRouter.get("/user-data/:userId", auth, userData);

userRouter.post("/forgot-password-otp", passwordResetLimiter, forgotPasswordOtp);

userRouter.put("/reset-password", passwordResetLimiter, resetPassword);

userRouter.put("/update-password", auth, updatePassword);

userRouter.delete("/delete-account", auth, deleteAccount);

export default userRouter;
