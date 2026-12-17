import express from "express";
import { auth } from "../../../middlewares/auth.js";
import { getLikes, toggleLike } from "../controller/likes.controller.js";

const likesRouter = express.Router();

likesRouter.get("/:id", auth, getLikes);

likesRouter.get("/toggle/:id", auth, toggleLike);

export default likesRouter;
