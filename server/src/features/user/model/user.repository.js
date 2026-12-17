import UserModel from "./user.schema.js";
import { escapeRegex } from "../../../utils/request.js";

export const MAX_RESET_ATTEMPTS = 5;

export const signupDb = (user) => UserModel.create(user);

export const userByEmailDb = (email) => UserModel.findOne({ email });

export const userByIdentifierDb = (identifier) =>
  UserModel.findOne({
    $or: [{ email: identifier }, { username: identifier }, { phone: identifier }],
  });

export const updateUserDb = (updatedData, userId) =>
  UserModel.findByIdAndUpdate(userId, updatedData, {
    new: true,
    runValidators: true,
  });

export const getUserDataDb = (userId) => UserModel.findById(userId).select("-password");

// Counts the attempt atomically, so parallel guesses cannot exceed the limit
export const findUserForPasswordResetDb = (email) =>
  UserModel.findOneAndUpdate(
    {
      email,
      resetPasswordExpire: { $gt: Date.now() },
      resetPasswordAttempts: { $not: { $gte: MAX_RESET_ATTEMPTS } },
    },
    { $inc: { resetPasswordAttempts: 1 } },
    { new: true }
  );

export const deleteUserDb = (userId) => UserModel.findByIdAndDelete(userId);

export const getSuggestedUsersDb = (currentUserId, limit = 5) =>
  UserModel.find({ _id: { $ne: currentUserId } })
    .select("_id name username profilePic followers following gender")
    .limit(limit)
    .sort({ createdAt: -1 });

export const searchUsersDb = async (query, currentUserId, limit = 15) => {
  if (!query.trim()) return [];
  const regex = new RegExp(escapeRegex(query.trim().slice(0, 50)), "i");
  const filter = { $or: [{ username: regex }, { name: regex }] };
  if (currentUserId) filter._id = { $ne: currentUserId };

  return UserModel.find(filter).select("_id name username profilePic gender").limit(limit);
};
