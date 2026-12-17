import "./dotenv.js";

import express from "express";
import helmet from "helmet";
import cors from "cors";
import path from "path";
import { corsOrigin, isProduction } from "./config/cors.js";
import { errorHandlerMiddleware } from "./middlewares/errorHandlerMiddleware.js";
import { generalApiLimiter } from "./middlewares/security.js";

import userRouter from "./features/user/routes/user.routes.js";
import postsRouter from "./features/posts/routes/posts.routes.js";
import likesRouter from "./features/likes/routes/likes.routes.js";
import commentsRouter from "./features/comments/routes/comment.routes.js";
import followersRouter from "./features/followers/routes/follower.routes.js";
import storyRouter from "./features/stories/routes/story.routes.js";
import chatRouter from "./features/chat/routes/chat.routes.js";

const app = express();

// Behind a hosting proxy, rate limits must use the client IP rather than the proxy's
if (isProduction) app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: false,
    contentSecurityPolicy: false, // Allow external avatars / video CDN streams
  })
);

app.use(cors({ origin: corsOrigin, credentials: true, optionsSuccessStatus: 200 }));

app.use("/api/", generalApiLimiter);

// Files are uploaded as multipart, so JSON and form bodies stay small
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(express.json({ limit: "1mb" }));

app.use("/images", express.static(path.resolve("upload/images")));

app.get("/", (req, res) => {
  res.send("Welcome to Socialgram API");
});

app.use("/api/user", userRouter);
app.use("/api/post", postsRouter);
app.use("/api/like", likesRouter);
app.use("/api/comment", commentsRouter);
app.use("/api/follower", followersRouter);
app.use("/api/story", storyRouter);
app.use("/api/chat", chatRouter);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    msg: "Api does not exist please try valid api.",
  });
});

app.use(errorHandlerMiddleware);

export default app;
