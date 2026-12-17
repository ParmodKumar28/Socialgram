import { sendResetPasswordMail } from "../../../utils/email/PasswordResetEmail.js";
import { sendWelcomeMail } from "../../../utils/email/WelcomeEmail.js";
import { ErrorHandler } from "../../../utils/errorHandler.js";
import { uploadMedia } from "../../../utils/imagekit.js";
import { clientUrls } from "../../../config/cors.js";
import { canViewUser } from "../../../utils/access.js";
import { deleteUserContent } from "../../../utils/cleanup.js";
import { disconnectUser } from "../../../socket/index.js";
import { isNonEmptyString, pick } from "../../../utils/request.js";
import { sendToken } from "../../../utils/sendToken.js";
import {
  deleteUserDb,
  findUserForPasswordResetDb,
  getSuggestedUsersDb,
  getUserDataDb,
  searchUsersDb,
  signupDb,
  updateUserDb,
  MAX_RESET_ATTEMPTS,
  userByEmailDb,
  userByIdentifierDb,
} from "../model/user.repository.js";
import UserModel, { ALL_AVATARS } from "../model/user.schema.js";
import crypto from "crypto";

const PROFILE_FIELDS = [
  "name",
  "username",
  "email",
  "phone",
  "dateOfBirth",
  "gender",
  "website",
  "bio",
  "accountType",
];

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

export const signUp = async (req, res, next) => {
  try {
    const { email, name, username, password } = req.body;
    if (!isNonEmptyString(email)) {
      return next(new ErrorHandler(400, "Please enter email!"));
    }
    if (!isNonEmptyString(name)) {
      return next(new ErrorHandler(400, "Please enter name!"));
    }
    if (!isNonEmptyString(username)) {
      return next(new ErrorHandler(400, "Please enter username!"));
    }
    if (!isNonEmptyString(password)) {
      return next(new ErrorHandler(400, "Please enter password!"));
    }
    const newUser = await signupDb({ email, name, username, password });
    await sendToken(newUser, res, 200);
    // Not awaited: the response is already sent
    sendWelcomeMail(email, name);
  } catch (error) {
    if (error.code === 11000) {
      if (error.keyPattern && error.keyPattern.username) {
        return next(
          new ErrorHandler(
            409,
            "Username already taken. Please choose a different username."
          )
        );
      } else if (error.keyPattern && error.keyPattern.email) {
        return next(
          new ErrorHandler(
            409,
            "Email address already in use. Please use a different email."
          )
        );
      }
    }
    return next(error);
  }
};

export const signIn = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;
    if (!isNonEmptyString(identifier) || !isNonEmptyString(password)) {
      return next(
        new ErrorHandler(
          400,
          "Please provide both email or username or phone number & password!"
        )
      );
    }

    const user = await userByIdentifierDb(identifier);
    // Same message for both cases, so existing accounts cannot be probed
    if (!user || !(await user.comparePassword(password))) {
      return next(new ErrorHandler(401, "Incorrect username or password!"));
    }
    await sendToken(user, res, 200);
  } catch (error) {
    return next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, msg: "Logout successful!" });
  } catch (error) {
    return next(error);
  }
};

export const updateUserProfile = async (req, res, next) => {
  try {
    const updatedData = pick(req.body, PROFILE_FIELDS);
    // The only picture URLs a client may set directly are the preset avatars
    if (ALL_AVATARS.includes(req.body.profilePic)) {
      updatedData.profilePic = req.body.profilePic;
    }

    if (Object.values(updatedData).some((value) => value !== null && typeof value !== "string")) {
      return next(new ErrorHandler(400, "Profile fields must be text!"));
    }

    // Empty optional fields would fail validation or casting
    for (const field of ["phone", "dateOfBirth", "website", "gender"]) {
      if (updatedData[field] === "" || updatedData[field] === null) {
        delete updatedData[field];
      }
    }

    if (Object.keys(updatedData).length === 0) {
      return next(new ErrorHandler(400, "Please provide data to update!"));
    }

    const userId = req.user._id;
    const updatedUser = await updateUserDb(updatedData, userId);

    if (!updatedUser) {
      return next(new ErrorHandler(404, "User not found or data not updated."));
    }

    return res
      .status(201)
      .json({ success: true, updatedUser, msg: "User data updated!" });
  } catch (error) {
    return next(error);
  }
};

export const addProfilePic = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(
        new ErrorHandler(400, "Please add a image file in request body!")
      );
    }
    const user = req.user;
    const imageUrl = await uploadMedia(req.file);
    user.profilePic = imageUrl;
    await user.save();
    res.status(200).json({
      success: true,
      message: "Profile picture uploaded successfully",
      profilePic: imageUrl,
    });
  } catch (error) {
    return next(error);
  }
};

export const userData = async (req, res, next) => {
  try {
    let userId = req.params.userId;
    if (!userId || userId === "undefined" || userId === "null") {
      userId = req.user?._id || req.userId;
    }
    if (!userId) {
      return next(new ErrorHandler(400, "User id not received!"));
    }
    const user = await getUserDataDb(userId);
    if (!user) {
      return next(new ErrorHandler(404, "No user found by this id!"));
    }

    const data = user.toJSON();
    const viewerId = req.user._id;
    if (!user._id.equals(viewerId)) {
      delete data.email;
      delete data.phone;
      delete data.dateOfBirth;
      delete data.savedPosts;
      // Only reveal whether the viewer's own follow request is pending
      data.requests = (data.requests || []).filter((id) => id.equals(viewerId));
      if (!(await canViewUser(viewerId, user._id))) {
        data.stories = [];
      }
    }

    return res.status(200).json({ success: true, user: data });
  } catch (error) {
    return next(error);
  }
};

export const forgotPasswordOtp = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!isNonEmptyString(email)) {
      return next(new ErrorHandler(400, "Please, provide registered email to receive otp!"));
    }

    const user = await userByEmailDb(email);
    if (user) {
      const resetToken = user.getResetPasswordToken();
      await user.save();
      const clientUrl = clientUrls[0] || "http://localhost:5173";
      const resetPasswordUrl = `${clientUrl}/reset-password?email=${encodeURIComponent(email)}`;
      // Not awaited, so response time does not reveal whether the email is registered
      sendResetPasswordMail(email, user.name, resetToken, resetPasswordUrl);
    }

    return res.status(200).json({
      success: true,
      msg: "If that email is registered, a reset code has been sent.",
    });
  } catch (error) {
    return next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { email, resetToken, password, confirmPassword } = req.body;
    if (![email, resetToken, password].every(isNonEmptyString)) {
      return next(new ErrorHandler(400, "Email, code and new password are required!"));
    }
    if (password !== confirmPassword) {
      return next(new ErrorHandler(400, "Password and confirm password don't match!"));
    }

    const user = await findUserForPasswordResetDb(email);
    if (!user || user.resetPasswordToken !== hashToken(resetToken.trim())) {
      return next(
        new ErrorHandler(
          400,
          `Code is expired or invalid! After ${MAX_RESET_ATTEMPTS} wrong tries, request a new one.`
        )
      );
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();
    res.status(200).json({ success: true, msg: "Password reset successful!" });
  } catch (error) {
    return next(error);
  }
};

export const updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    if (![currentPassword, newPassword, confirmPassword].every(isNonEmptyString)) {
      return next(
        new ErrorHandler(
          400,
          "Please provide current password and new and confirm password!"
        )
      );
    }
    const user = await UserModel.findById(req.user._id);
    const passwordMatch = await user.comparePassword(currentPassword);
    if (!passwordMatch) {
      return next(
        new ErrorHandler(400, "Current password doesn't match enter valid!")
      );
    }
    if (newPassword !== confirmPassword) {
      return next(
        new ErrorHandler(400, "new password and confirm password do not match!")
      );
    }
    user.password = newPassword;
    await user.save();
    // Older tokens are now invalid, so issue a fresh one
    return res.status(200).json({
      success: true,
      msg: "Password updated successfully!",
      token: user.getJWTToken(),
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteAccount = async (req, res, next) => {
  try {
    await deleteUserContent(req.user._id);
    const deletedUser = await deleteUserDb(req.user._id);
    if (!deletedUser) {
      return next(
        new ErrorHandler(
          400,
          "User account not deleted or not user found by this id!"
        )
      );
    }
    disconnectUser(req.user._id);
    return res
      .status(200)
      .json({ success: true, msg: "Account deleted successfully!" });
  } catch (error) {
    return next(error);
  }
};

export const getSuggestedUsers = async (req, res, next) => {
  try {
    const currentUserId = req.userId || req.user?._id;
    const users = await getSuggestedUsersDb(currentUserId, 5);
    return res.status(200).json({
      success: true,
      users,
    });
  } catch (error) {
    return next(error);
  }
};

export const searchUsers = async (req, res, next) => {
  try {
    const query = typeof req.query.q === "string" ? req.query.q : "";
    const currentUserId = req.userId || req.user?._id;
    const users = await searchUsersDb(query, currentUserId);
    return res.status(200).json({
      success: true,
      users,
    });
  } catch (error) {
    return next(error);
  }
};
