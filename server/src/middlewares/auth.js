import jwt from "jsonwebtoken";
import { ErrorHandler } from "../utils/errorHandler.js";
import userModel from "../features/user/model/user.schema.js";

export const auth = async (req, res, next) => {
  try {
    const [scheme, token] = (req.headers.authorization || "").split(" ");
    if (scheme !== "Bearer" || !token) {
      return next(
        new ErrorHandler(401, "Access denied. Bearer token required in Authorization header!")
      );
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_Secret);
    } catch (err) {
      const message =
        err.name === "TokenExpiredError"
          ? "Session expired, please login again!"
          : "Invalid token, authorization denied!";
      return next(new ErrorHandler(401, message));
    }

    const user = await userModel.findById(decoded.id).select("-password");
    if (!user) {
      return next(new ErrorHandler(401, "User belonging to this token no longer exists!"));
    }
    if (user.isTokenStale(decoded.iat)) {
      return next(new ErrorHandler(401, "Password changed, please login again!"));
    }

    req.user = user;
    req.userId = user._id;
    next();
  } catch (error) {
    next(error);
  }
};
