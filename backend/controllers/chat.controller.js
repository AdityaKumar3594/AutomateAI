import crypto from "crypto";
import { HumanMessage } from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";
import { uploadImageDataUrl } from "../config/cloudinary.js";
import { recordServerActivity } from "../utils/activityLogger.js";
import Agent from "../models/agent.model.js";
import Conversation from "../models/conversation.model.js";
import chatGraph from "../utils/chatGraph.js";
import { createAgentGraph } from "../utils/agentGraph.js";
import {
  buildAgentMemoryKey,
  buildUserScopedThreadId,
  resolveThreadId,
} from "../utils/conversationMemory.js";
import { limitMessageContent } from "../utils/messageContent.js";

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

const findPendingApproval = (state) =>
  state?.tasks
    ?.flatMap((task) => task.interrupts || [])
    .find((pending) => pending.value?.type === "action_approval")?.value;

const extractChunkText = (content) => {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === "string" ? part : part?.text || ""))
      .join("");
  }
  return "";
};

const composePromptWithImage = (message, imageUrl) => {
  const base = typeof message === "string" ? message.trim() : "";
  if (!imageUrl) return base;
  const attachmentNote = `[Attached image URL (public HTTPS, ready for publish_instagram_image if requested): ${imageUrl}]`;
  return base ? `${base}\n\n${attachmentNote}` : `Analyze this image.\n\n${attachmentNote}`;
};

const buildDefaultTitle = (message) => {
  if (typeof message !== "string" || !message.trim()) return "New conversation";
  const singleLine = message.trim().replace(/\s+/g, " ");
  return singleLine.length > 48 ? `${singleLine.slice(0, 48)}...` : singleLine;
};

const upsertConversation = async ({ userId, threadId, agentId = null, message }) => {
  const existing = await Conversation.findOne({ userId, threadId });
  if (existing) {
    existing.updatedAt = new Date();
    if (!existing.title || existing.title === "New conversation") {
      existing.title = buildDefaultTitle(message);
    }
    if (agentId && !existing.agentId) {
      existing.agentId = agentId;
    }
    await existing.save();
    return existing;
  }

  return Conversation.create({
    userId,
    threadId,
    agentId: agentId || null,
    title: buildDefaultTitle(message),
  });
};

const writeSseEvent = (res, event, data) => {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
};

export const uploadChatImage = async (req, res) => {
  try {
    const { dataUrl, fileName = "image", mimeType } = req.body || {};

    if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:")) {
      return res.status(400).json({
        success: false,
        message: "A valid base64 dataUrl is required",
      });
    }

    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      return res.status(400).json({
        success: false,
        message: "Invalid image dataUrl format",
      });
    }

    const resolvedMime = (mimeType || match[1] || "").toLowerCase();
    if (!ALLOWED_IMAGE_MIME_TYPES.has(resolvedMime)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported image format. Use JPEG, PNG, WebP, or GIF.",
      });
    }

    const buffer = Buffer.from(match[2], "base64");
    if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
      return res.status(400).json({
        success: false,
        message: "Image size must be between 1 byte and 10 MB.",
      });
    }

    const baseSafeName = String(fileName)
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 50);
    const publicId = `${Date.now()}-${baseSafeName || "image"}`;
    const folder = `automateai/chat/${req.user._id}`;

    console.info(`[Cloudinary] Uploading image folder=${folder} mime=${resolvedMime} bytes=${buffer.length}`);
    const uploaded = await uploadImageDataUrl(dataUrl, { folder, publicId });
    console.info(`[Cloudinary] Upload succeeded publicId=${uploaded.publicId}`);

    await recordServerActivity({
      userId: req.user._id,
      type: "image_upload",
      title: "Image Uploaded",
      description: String(fileName).slice(0, 140),
      app: "cloudinary",
      status: "success",
      metadata: {
        publicId: uploaded.publicId,
        url: uploaded.url,
        mimeType: resolvedMime,
        width: uploaded.width,
        height: uploaded.height,
      },
    });

    return res.status(201).json({
      success: true,
      url: uploaded.url,
      publicId: uploaded.publicId,
      name: fileName,
      mimeType: resolvedMime,
      width: uploaded.width,
      height: uploaded.height,
    });
  } catch (error) {
    console.error(`[Cloudinary] Upload failed: ${error.message || error}`);
    return res.status(503).json({
      success: false,
      message: `Image upload failed: ${error.message || error}. Ensure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are configured in backend/.env.`,
    });
  }
};

export const listThreads = async (req, res) => {
  try {
    const filter = { userId: req.user._id };
    if (req.query.agentId === "default") {
      filter.agentId = null;
    } else if (typeof req.query.agentId === "string" && req.query.agentId.trim()) {
      filter.agentId = req.query.agentId.trim();
    }

    const threads = await Conversation.find(filter)
      .sort({ updatedAt: -1 })
      .limit(100);

    return res.status(200).json({ success: true, threads });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `list threads error: ${error.message || error}`,
    });
  }
};

export const createThread = async (req, res) => {
  try {
    const { title, agentId } = req.body || {};
    const threadId = crypto.randomUUID();

    const thread = await Conversation.create({
      userId: req.user._id,
      threadId,
      agentId: agentId || null,
      title: typeof title === "string" && title.trim() ? title.trim() : "New conversation",
    });

    return res.status(201).json({ success: true, thread });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `create thread error: ${error.message || error}`,
    });
  }
};

export const renameThread = async (req, res) => {
  try {
    const { threadId } = req.params;
    const { title } = req.body || {};

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "A non-empty title is required",
      });
    }

    const thread = await Conversation.findOneAndUpdate(
      { userId: req.user._id, threadId },
      { title: title.trim() },
      { new: true },
    );

    if (!thread) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    return res.status(200).json({ success: true, thread });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `rename thread error: ${error.message || error}`,
    });
  }
};

export const deleteThread = async (req, res) => {
  try {
    const { threadId } = req.params;
    const deleted = await Conversation.findOneAndDelete({
      userId: req.user._id,
      threadId,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    return res.status(200).json({ success: true, message: "Conversation deleted" });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `delete thread error: ${error.message || error}`,
    });
  }
};

export const chat = async (req, res) => {
  if (req.body?.agentId) {
    return agentchat(req, res);
  }

  try {
    const { message, threadId, imageUrl } = req.body;
    const userId = req.user._id.toString();

    if ((typeof message !== "string" || !message.trim()) && !imageUrl) {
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
    const composedMessage = composePromptWithImage(message, imageUrl);

    await upsertConversation({
      userId: req.user._id,
      threadId: conversationId,
      agentId: null,
      message: message || "Image message",
    });

    const data = await chatGraph.invoke(
      {
        messages: [new HumanMessage(limitMessageContent(composedMessage))],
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
    const { message, agentId, threadId, approvalDecision, editedActions, imageUrl } = req.body;
    const userId = req.user._id.toString();
    const isApprovalResponse = Object.prototype.hasOwnProperty.call(
      req.body,
      "approvalDecision",
    );

    if (
      !isApprovalResponse &&
      (typeof message !== "string" || !message.trim()) &&
      !imageUrl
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
      await upsertConversation({
        userId: req.user._id,
        threadId: conversationId,
        agentId: agent._id,
        message: message || "Image message",
      });

      const state = await agentGraph.getState(config);
      const pendingApproval = findPendingApproval(state);
      if (pendingApproval) {
        return res.status(202).json({ pendingApproval });
      }
    }

    const composedMessage = composePromptWithImage(message, imageUrl);
    const resumePayload =
      approvalDecision === true && Array.isArray(editedActions) && editedActions.length > 0
        ? { approved: true, editedActions }
        : approvalDecision;
    const graphInput = isApprovalResponse
      ? new Command({ resume: resumePayload })
      : {
          messages: [
            new HumanMessage(limitMessageContent(composedMessage)),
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

export const streamChat = async (req, res) => {
  const { message, agentId, threadId, approvalDecision, editedActions, imageUrl } = req.body || {};
  const userId = req.user._id.toString();
  const isApprovalResponse = Object.prototype.hasOwnProperty.call(
    req.body || {},
    "approvalDecision",
  );

  if (
    !isApprovalResponse &&
    (typeof message !== "string" || !message.trim()) &&
    !imageUrl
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

  if (threadId !== undefined && (typeof threadId !== "string" || !threadId.trim())) {
    return res.status(400).json({
      success: false,
      message: "threadId must be a non-empty string",
    });
  }

  let agent = null;
  if (agentId) {
    if (typeof agentId !== "string" || !agentId.trim()) {
      return res.status(400).json({
        success: false,
        message: "agentId must be a non-empty string",
      });
    }
    agent = await Agent.findOne({ _id: agentId, userId: req.user._id });
    if (!agent) {
      return res.status(404).json({
        success: false,
        message: "Selected agent not found",
      });
    }
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  try {
    const graph = agent ? await createAgentGraph(agent, req.user._id) : chatGraph;
    const conversationId = resolveThreadId(
      threadId,
      userId,
      agent?._id?.toString(),
    );
    const checkpointThreadId = agent
      ? buildAgentMemoryKey(
          buildUserScopedThreadId(userId, conversationId),
          agent._id.toString(),
        )
      : buildUserScopedThreadId(userId, conversationId);

    const config = {
      configurable: { thread_id: checkpointThreadId },
      ...(agent ? { recursionLimit: 5 } : {}),
    };

    if (!isApprovalResponse) {
      const threadDoc = await upsertConversation({
        userId: req.user._id,
        threadId: conversationId,
        agentId: agent?._id || null,
        message: message || "Image message",
      });
      writeSseEvent(res, "thread", {
        threadId: threadDoc.threadId,
        title: threadDoc.title,
        agentId: threadDoc.agentId,
        updatedAt: threadDoc.updatedAt,
      });

      if (agent) {
        const currentState = await graph.getState(config);
        const existingPending = findPendingApproval(currentState);
        if (existingPending) {
          writeSseEvent(res, "approval", { pendingApproval: existingPending });
          return res.end();
        }
      }
    }

    const composedMessage = composePromptWithImage(message, imageUrl);
    const resumePayload =
      approvalDecision === true && Array.isArray(editedActions) && editedActions.length > 0
        ? { approved: true, editedActions }
        : approvalDecision;
    const graphInput = isApprovalResponse
      ? new Command({ resume: resumePayload })
      : {
          messages: [new HumanMessage(limitMessageContent(composedMessage))],
        };

    const stream = await graph.stream(graphInput, {
      ...config,
      streamMode: "messages",
    });

    let accumulated = "";
    for await (const [chunk, metadata] of stream) {
      const nodeName = metadata?.langgraph_node;
      if (nodeName && nodeName !== "chatNode") continue;

      const msgType = typeof chunk?._getType === "function" ? chunk._getType() : chunk?.type;
      if (msgType === "tool" || msgType === "human") continue;

      const delta = extractChunkText(chunk?.content);
      if (delta) {
        accumulated += delta;
        writeSseEvent(res, "token", { content: delta });
      }
    }

    const finalState = await graph.getState(config);
    const pendingApproval = findPendingApproval(finalState);
    if (pendingApproval) {
      writeSseEvent(res, "approval", { pendingApproval });
      return res.end();
    }

    if (!accumulated) {
      const msgs = finalState?.values?.messages || [];
      accumulated = extractChunkText(msgs[msgs.length - 1]?.content);
    }

    writeSseEvent(res, "done", { lastMessage: accumulated });
    return res.end();
  } catch (error) {
    writeSseEvent(res, "error", {
      message: error.message || "Streaming error occurred",
    });
    return res.end();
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
        const rawContent = typeof msg.content === "string" ? msg.content : "";

        // Skip intermediate AI tool-call messages with no visible text
        if (type === "ai" && !rawContent.trim()) return null;

        if (type === "human") {
          const attachMatch = rawContent.match(
            /\s*\[Attached image URL[^\]]*:\s*(https?:\/\/[^\s\]]+)\]\s*/i,
          );
          if (attachMatch) {
            const cleanText = rawContent.replace(attachMatch[0], "").trim();
            return {
              id: msg.id || `${checkpointThreadId}-${index}`,
              role: "user",
              content: cleanText,
              image: { name: "Attached image", url: attachMatch[1] },
            };
          }
        }

        return {
          id: msg.id || `${checkpointThreadId}-${index}`,
          role: type === "human" ? "user" : "assistant",
          content: rawContent,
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
