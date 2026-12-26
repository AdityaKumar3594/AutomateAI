import Agent from "../models/agent.model.js";
import { getCanonicalToolNames } from "../utils/toolSelection.js";

export const createAgent = async (req, res) => {
    try {
        const { name, knowledgeBase, instructions, tools } = req.body;
        if (!name || !knowledgeBase || !instructions || !Array.isArray(tools)) {
            return res.status(400).json({ message: "All fields are required" });
        }

        const canonicalTools = getCanonicalToolNames(tools);
        if (canonicalTools.length === 0) {
            return res.status(400).json({
                message: "Select at least one valid tool for this agent.",
            });
        }

        const userId = req.user?._id;
        const trimmedName = name.trim();
        const escapedName = trimmedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const existingAgent = await Agent.findOne({
            userId,
            name: { $regex: new RegExp(`^${escapedName}$`, "i") },
        });
        if (existingAgent) {
            return res.status(409).json({ message: "Agent with this name already exists" });
        }
        const agent = await Agent.create({
            userId,
            name: trimmedName,
            knowledgeBase: knowledgeBase.trim(),
            instructions: instructions.trim(),
            tools: canonicalTools,
        });
        return res.status(201).json(agent);
    } catch (error) {
        return res.status(400).json({ message: `create agent error: ${error}` });
    }
};
export const getAllAgents = async (req, res) => {
    try {
        const userId = req.user?._id; // Assuming you have user authentication middleware that sets req.user
        const agents = await Agent.find({ userId }).sort({ createdAt: -1 });
        return res.status(200).json(agents);
    } catch (error) {
        return res.status(400).json({ message: `get all agents error: ${error}` });
    }
};
export const getAgentById = async (req, res) => {
    try {
        const userId = req.user?._id;
        const agentId = req.params.id;
        const agent = await Agent.findOne({ _id: agentId, userId });
        if (!agent) {
            return res.status(404).json({ message: "Agent not found" });
        }
        return res.status(200).json(agent);
    } catch (error) {
        return res.status(400).json({ message: `get agent by id error: ${error}` });
    }
};
export const updateAgent = async (req, res) => {
    try {
        const userId = req.user?._id;
        const agentId = req.params.id;
        const { name, knowledgeBase, instructions, tools } = req.body;

        const agent = await Agent.findOne({ _id: agentId, userId });
        if (!agent) {
            return res.status(404).json({ message: "Agent not found" });
        }

        if (typeof name === "string") {
            const trimmedName = name.trim();
            if (!trimmedName) {
                return res.status(400).json({ message: "Agent name cannot be empty" });
            }
            const escapedName = trimmedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const duplicate = await Agent.findOne({
                userId,
                _id: { $ne: agentId },
                name: { $regex: new RegExp(`^${escapedName}$`, "i") },
            });
            if (duplicate) {
                return res.status(409).json({ message: "Agent with this name already exists" });
            }
            agent.name = trimmedName;
        }

        if (typeof knowledgeBase === "string") {
            if (!knowledgeBase.trim()) {
                return res.status(400).json({ message: "Knowledge base cannot be empty" });
            }
            agent.knowledgeBase = knowledgeBase.trim();
        }

        if (typeof instructions === "string") {
            if (!instructions.trim()) {
                return res.status(400).json({ message: "Instructions cannot be empty" });
            }
            agent.instructions = instructions.trim();
        }

        if (tools !== undefined) {
            if (!Array.isArray(tools)) {
                return res.status(400).json({ message: "Tools must be an array" });
            }
            const canonicalTools = getCanonicalToolNames(tools);
            if (canonicalTools.length === 0) {
                return res.status(400).json({
                    message: "Select at least one valid tool for this agent.",
                });
            }
            agent.tools = canonicalTools;
        }

        await agent.save();
        return res.status(200).json(agent);
    } catch (error) {
        return res.status(400).json({ message: `update agent error: ${error}` });
    }
};
export const deleteAgent = async (req, res) => {
    try {
        const userId = req.user?._id;
        const agentId = req.params.id;
        const agent = await Agent.findOneAndDelete({ _id: agentId, userId });
        if (!agent) {
            return res.status(404).json({ message: "Agent not found" });
        }
        return res.status(200).json({ message: "Agent deleted successfully" });
    } catch (error) {
        return res.status(400).json({ message: `delete agent error: ${error}` });
    }
};
