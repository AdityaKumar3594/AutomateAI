import express from "express";
import { chat, getChatHistory } from "../controllers/chat.controller.js";
import protect from "../middleware/protect.js";

const chatRouter = express.Router();

chatRouter.post("/", protect, chat);
chatRouter.get("/history", protect, getChatHistory);

export default chatRouter;
