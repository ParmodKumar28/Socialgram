import rateLimit from "express-rate-limit";

const limiter = (max, msg) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, msg },
  });

export const authLimiter = limiter(
  100,
  "Too many authentication attempts from this IP. Please try again after 15 minutes."
);

export const passwordResetLimiter = limiter(
  20,
  "Too many password reset attempts. Please try again after 15 minutes."
);

export const contentCreationLimiter = limiter(
  300,
  "You are creating content too quickly. Please wait a moment before trying again."
);

export const generalApiLimiter = limiter(
  3000,
  "Too many requests from this IP. Please try again later."
);
