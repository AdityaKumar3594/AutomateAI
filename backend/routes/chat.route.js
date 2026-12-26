import express from "express";
import {
  agentchat,
  chat,
  createThread,
  deleteThread,
  getChatHistory,
  listThreads,
  renameThread,
  streamChat,
  uploadChatImage,
} from "../controllers/chat.controller.js";
import protect from "../middleware/protect.js";

const chatRouter = express.Router();

chatRouter.post("/", protect, chat);
chatRouter.post("/agent", protect, agentchat);
chatRouter.post("/stream", protect, streamChat);
chatRouter.post("/upload", protect, uploadChatImage);
chatRouter.get("/history", protect, getChatHistory);

chatRouter.get("/threads", protect, listThreads);
chatRouter.post("/threads", protect, createThread);
chatRouter.patch("/threads/:threadId", protect, renameThread);
chatRouter.delete("/threads/:threadId", protect, deleteThread);

export default chatRouter;
