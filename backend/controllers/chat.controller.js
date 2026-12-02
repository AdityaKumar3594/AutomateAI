import { HumanMessage } from "@langchain/core/messages";
import Agent from "../models/agent.model.js";
import chatGraph from "../utils/chatGraph.js";

const buildThreadId = (userId, agentId) =>
  agentId ? `${userId}_${agentId}` : `${userId}`;

export const chat = async (req, res) => {
  try {
    const { message, agentId } = req.body;
    const userId = req.user._id.toString();

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    let systemPrompt = "";
    if (agentId) {
      const agent = await Agent.findOne({ _id: agentId, userId: req.user._id });
      if (!agent) {
        return res.status(404).json({
          success: false,
          message: "Selected agent not found",
        });
      }

      const parts = [
        `You are ${agent.name}.`,
        agent.instructions ? `Instructions: ${agent.instructions}` : "",
        agent.knowledgeBase ? `Knowledge Base: ${agent.knowledgeBase}` : "",
        agent.tools?.length
          ? `Available tools: ${agent.tools.join(", ")}`
          : "",
      ].filter(Boolean);

      systemPrompt = parts.join("\n");
    }

    const threadId = buildThreadId(userId, agentId);

    const data = await chatGraph.invoke(
      {
        messages: [new HumanMessage(message.trim())],
      },
      {
        configurable: {
          thread_id: threadId,
          ...(systemPrompt ? { systemPrompt } : {}),
        },
      },
    );

    const lastMessage = data.messages[data.messages.length - 1]?.content ?? "";

    return res.status(200).json({ lastMessage });
  } catch (error) {
    return res.status(500).json({
      message: `chat controller error: ${error.message || error}`,
    });
  }
};

export const getChatHistory = async (req, res) => {
  try {
    const userId = req.user._id.toString();
    const { agentId } = req.query;
    const threadId = buildThreadId(userId, agentId);

    const state = await chatGraph.getState({
      configurable: { thread_id: threadId },
    });

    const rawMessages = state?.values?.messages || [];
    const messages = rawMessages
      .map((msg, index) => {
        const type = typeof msg._getType === "function" ? msg._getType() : msg.type;
        if (type !== "human" && type !== "ai") return null;
        return {
          id: msg.id || `${threadId}-${index}`,
          role: type === "human" ? "user" : "assistant",
          content: typeof msg.content === "string" ? msg.content : "",
        };
      })
      .filter(Boolean);

    return res.status(200).json({ messages });
  } catch (error) {
    return res.status(500).json({
      message: `chat history error: ${error.message || error}`,
    });
  }
};
