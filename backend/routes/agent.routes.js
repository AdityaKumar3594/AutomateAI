import express from "express";
import {
  createAgent,
  getAllAgents,
  getAgentById,
  updateAgent,
  deleteAgent,
} from "../controllers/agent.controller.js";
import protect from "../middleware/protect.js";
const agentRouter = express.Router();

agentRouter.post("/create", protect, createAgent);
agentRouter.get("/all", protect, getAllAgents);
agentRouter.get("/:id", protect, getAgentById);
agentRouter.put("/:id", protect, updateAgent);
agentRouter.delete("/:id", protect, deleteAgent);

export default agentRouter;