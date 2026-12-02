import Agent from "../models/agent.model.js";

export const createAgent = async (req, res) => {
    try {
        const { name, knowledgeBase, instructions, tools } = req.body;
        if (!name || !knowledgeBase || !instructions || !tools) {
            return res.status(400).json({ message: "All fields are required" });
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
        const agent = await Agent.create({ userId, name: trimmedName, knowledgeBase, instructions, tools });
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
        const userId = req.user?._id; // Assuming you have user authentication middleware that sets req.user
        const agentId = req.params.id; // Assuming the agent ID is passed as a URL parameter
        const agent = await Agent.findById(agentId);
        return res.status(200).json(agent);
    } catch (error) {
        return res.status(400).json({ message: `get agent by id error: ${error}` });
    }
};  
export const deleteAgent = async (req, res) => {
    try {
        const agentId = req.params.id; // Assuming the agent ID is passed as a URL parameter
        const agent = await Agent.findById(agentId);
        if (!agent) {
            return res.status(404).json({ message: "Agent not found" });
        }
        await Agent.findByIdAndDelete(agentId);
        return res.status(200).json({ message: "Agent deleted successfully" });
    } catch (error) {
        return res.status(400).json({ message: `delete agent error: ${error}` });
    }
};  
