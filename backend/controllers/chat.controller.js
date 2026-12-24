import { HumanMessage } from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";
import Agent from "../models/agent.model.js";
import chatGraph from "../utils/chatGraph.js";
import { createAgentGraph } from "../utils/agentGraph.js";
import {
  buildAgentMemoryKey,
  buildUserScopedThreadId,
  resolveThreadId,
} from "../utils/conversationMemory.js";
import { limitMessageContent } from "../utils/messageContent.js";

const findPendingApproval = (state) =>
  state?.tasks
    ?.flatMap((task) => task.interrupts || [])
    .find((pending) => pending.value?.type === "action_approval")?.value;

export const chat = async (req, res) => {
  if (req.body?.agentId) {
    return agentchat(req, res);
  }

  try {
    const { message, threadId } = req.body;
    const userId = req.user._id.toString();

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    if (threadId !== undefined && (typeof threadId !== "string" || !threadId.trim())) {
      return res.status(400).json({
        success: false,
        message: "threadId must be a non-empty string",
      });
    }

    const conversationId = resolveThreadId(threadId, userId);

    const data = await chatGraph.invoke(
      {
        messages: [new HumanMessage(limitMessageContent(message.trim()))],
      },
      {
        configurable: {
          thread_id: buildUserScopedThreadId(userId, conversationId),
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


export const agentchat = async (req, res) => {
  try {
    const { message, agentId, threadId, approvalDecision } = req.body;
    const userId = req.user._id.toString();
    const isApprovalResponse = Object.prototype.hasOwnProperty.call(
      req.body,
      "approvalDecision",
    );

    if (
      !isApprovalResponse &&
      (typeof message !== "string" || !message.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    if (isApprovalResponse && typeof approvalDecision !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Approval decision must be a boolean",
      });
    }

    if (!agentId) {
      return res.status(400).json({
        success: false,
        message: "Agent is required",
      });
    }

    if (typeof agentId !== "string" || !agentId.trim()) {
      return res.status(400).json({
        success: false,
        message: "agentId must be a non-empty string",
      });
    }

    if (threadId !== undefined && (typeof threadId !== "string" || !threadId.trim())) {
      return res.status(400).json({
        success: false,
        message: "threadId must be a non-empty string",
      });
    }

    const agent = await Agent.findOne({ _id: agentId, userId: req.user._id });
    if (!agent) {
      return res.status(404).json({
        success: false,
        message: "Selected agent not found",
      });
    }

    const agentGraph = await createAgentGraph(agent, req.user._id);
    const conversationId = resolveThreadId(threadId, userId, agent._id.toString());
    const memoryKey = buildAgentMemoryKey(
      buildUserScopedThreadId(userId, conversationId),
      agent._id.toString(),
    );
    const config = {
      configurable: {
        thread_id: memoryKey,
      },
      recursionLimit: 5,
    };

    if (!isApprovalResponse) {
      const state = await agentGraph.getState(config);
      const pendingApproval = findPendingApproval(state);
      if (pendingApproval) {
        return res.status(202).json({ pendingApproval });
      }
    }

    const graphInput = isApprovalResponse
      ? new Command({ resume: approvalDecision })
      : {
          messages: [
            new HumanMessage(limitMessageContent(message.trim())),
          ],
        };
    const data = await agentGraph.invoke(graphInput, config);

    const pendingApproval =
      data.__interrupt__?.find(
        (pending) => pending.value?.type === "action_approval",
      )?.value;
    if (pendingApproval) {
      return res.status(202).json({ pendingApproval });
    }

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
    const { agentId, threadId } = req.query;
    if (threadId !== undefined && (typeof threadId !== "string" || !threadId.trim())) {
      return res.status(400).json({
        success: false,
        message: "threadId must be a non-empty string",
      });
    }

    let graph = chatGraph;
    let checkpointThreadId;
    if (agentId !== undefined) {
      if (typeof agentId !== "string" || !agentId.trim()) {
        return res.status(400).json({
          success: false,
          message: "agentId must be a non-empty string",
        });
      }

      const agent = await Agent.findOne({ _id: agentId, userId: req.user._id });
      if (!agent) {
        return res.status(404).json({
          success: false,
          message: "Selected agent not found",
        });
      }

      const conversationId = resolveThreadId(
        threadId,
        userId,
        agent._id.toString(),
      );
      checkpointThreadId = buildAgentMemoryKey(
        buildUserScopedThreadId(userId, conversationId),
        agent._id.toString(),
      );
      graph = await createAgentGraph(agent, req.user._id);
    } else {
      const conversationId = resolveThreadId(threadId, userId);
      checkpointThreadId = buildUserScopedThreadId(userId, conversationId);
    }

    const state = await graph.getState({
      configurable: { thread_id: checkpointThreadId },
    });

    const rawMessages = state?.values?.messages || [];
    const messages = rawMessages
      .map((msg, index) => {
        const type = typeof msg._getType === "function" ? msg._getType() : msg.type;
        if (type !== "human" && type !== "ai") return null;
        return {
          id: msg.id || `${checkpointThreadId}-${index}`,
          role: type === "human" ? "user" : "assistant",
          content: typeof msg.content === "string" ? msg.content : "",
        };
      })
      .filter(Boolean);

    const pendingApproval = findPendingApproval(state);
    return res.status(200).json({
      messages,
      ...(pendingApproval ? { pendingApproval } : {}),
    });
  } catch (error) {
    return res.status(500).json({
      message: `chat history error: ${error.message || error}`,
    });
  }
};
