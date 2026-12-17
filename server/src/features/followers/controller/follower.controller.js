import { ErrorHandler } from "../../../utils/errorHandler.js";
import {
  acceptRequestDb,
  getFollowStatusDb,
  getFollowersDb,
  getRequestsDb,
  getfollowingDb,
  rejectRequestDb,
  removeFollowerDb,
  toggleSendRequestDb,
  unfollowDb,
  getActivityDb,
} from "../model/follower.repository.js";
import { notifyUser } from "../../../utils/notify.js";
import { canViewUser } from "../../../utils/access.js";

export const toggleFollow = async (req, res, next) => {
  try {
    const { following } = req.params;
    if (!following) {
      return next(
        new ErrorHandler(400, "Please, enter following id in params!")
      );
    }
    const response = await toggleSendRequestDb(req.user, following);
    if (!response) {
      return next(
        new ErrorHandler(400, "Follow action failed, please try again!")
      );
    }

    if (response.status === "pending") {
      notifyUser(following, req.user, {
        type: "follow_request",
        message: `${req.user.username} sent you a follow request.`,
      });
    } else if (response.status === "accepted") {
      notifyUser(following, req.user, {
        type: "follow",
        message: `${req.user.username} started following you.`,
      });
    }

    return res.status(200).json({
      success: true,
      ...response,
    });
  } catch (error) {
    return next(error);
  }
};

export const acceptRequest = async (req, res, next) => {
  try {
    const { follower } = req.params;
    if (!follower) {
      return next(
        new ErrorHandler(400, "Please, enter follower id in params!")
      );
    }
    const response = await acceptRequestDb(req.user, follower);
    if (!response) {
      return next(
        new ErrorHandler(400, "Request not accepted somtehing went wrong!")
      );
    }

    notifyUser(follower, req.user, {
      type: "accept_request",
      message: `${req.user.username} accepted your follow request.`,
    });

    return res.status(200).json({
      success: true,
      msg: response,
    });
  } catch (error) {
    return next(error);
  }
};

export const rejectRequest = async (req, res, next) => {
  try {
    const { follower } = req.params;
    if (!follower) {
      return next(
        new ErrorHandler(400, "Please, enter follower id in params!")
      );
    }
    const response = await rejectRequestDb(req.user, follower);
    if (!response) {
      return next(
        new ErrorHandler(400, "Request not rejected somtehing went wrong!")
      );
    }
    return res.status(200).json({
      success: true,
      msg: response,
    });
  } catch (error) {
    return next(error);
  }
};

export const unfollowUser = async (req, res, next) => {
  try {
    const { following } = req.params;
    if (!following) {
      return next(
        new ErrorHandler(400, "Please, enter following id in params!")
      );
    }
    const response = await unfollowDb(req.user, following);
    if (!response) {
      return next(
        new ErrorHandler(400, "Unfollow failed somtehing went wrong!")
      );
    }
    return res.status(200).json({
      success: true,
      msg: response,
    });
  } catch (error) {
    return next(error);
  }
};

export const removeFollower = async (req, res, next) => {
  try {
    const { follower } = req.params;
    if (!follower) {
      return next(
        new ErrorHandler(400, "Please, enter follower id in params!")
      );
    }
    const response = await removeFollowerDb(req.user, follower);
    if (!response) {
      return next(
        new ErrorHandler(400, "Follower not removed somtehing went wrong!")
      );
    }
    return res.status(200).json({
      success: true,
      msg: response,
    });
  } catch (error) {
    return next(error);
  }
};

export const getRequests = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const requests = await getRequestsDb(userId);
    return res.status(200).json({
      success: true,
      requests: requests || [],
    });
  } catch (error) {
    return next(error);
  }
};

export const getFollowers = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const followers = (await canViewUser(req.user._id, userId))
      ? await getFollowersDb(userId)
      : [];
    return res.status(200).json({
      success: true,
      followers: followers,
    });
  } catch (error) {
    return next(error);
  }
};

export const getFollowing = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const following = (await canViewUser(req.user._id, userId))
      ? await getfollowingDb(userId)
      : [];
    return res.status(200).json({
      success: true,
      following: following,
    });
  } catch (error) {
    return next(error);
  }
};

export const getFollowStatus = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!userId) {
      return next(new ErrorHandler(400, "Please, enter user id in params!"));
    }
    const response = await getFollowStatusDb(req.user._id, userId);
    if(response === "not-following"){
      return res.status(200).json({
        success: true,
        followStatus: response,
      });
    }
    return res.status(200).json({
      success: true,
      followStatus: response.status,
    });
  } catch (error) {
    return next(error);
  }
};

export const getActivity = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const activities = await getActivityDb(userId);
    return res.status(200).json({
      success: true,
      activities: activities || [],
    });
  } catch (error) {
    return next(error);
  }
};
