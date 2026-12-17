import UserModel from "../features/user/model/user.schema.js";
import FollowerModel from "../features/followers/model/follower.schema.js";
import { ErrorHandler } from "./errorHandler.js";

// Public accounts are visible to everyone; private ones only to the owner and accepted followers
export const canViewUser = async (viewerId, owner) => {
  const ownerId = (owner?._id || owner)?.toString();
  if (!ownerId) return false;
  if (viewerId && ownerId === viewerId.toString()) return true;

  const user = await UserModel.findById(ownerId).select("accountType");
  if (!user) return false;
  if (user.accountType !== "private") return true;

  return Boolean(
    viewerId &&
      (await FollowerModel.exists({
        follower: viewerId,
        following: ownerId,
        status: "accepted",
      }))
  );
};

export const assertCanView = async (viewerId, owner) => {
  if (!(await canViewUser(viewerId, owner))) {
    throw new ErrorHandler(403, "This account is private.");
  }
};
