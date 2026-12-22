import api from "../api.js";

export const chat = async (message, threadId) => {
  try {
    const { data } = await api.post("/api/chat", {
      message,
      threadId,
    });
    return data;
  } catch (error) {
    console.log("Error sending message:", error);
    throw error;
  }
};


export const agentchat = async (
  message,
  agentId,
  threadId,
  approvalDecision,
) => {
  try {
    const { data } = await api.post("/api/chat/agent", {
      ...(message ? { message } : {}),
      ...(agentId ? { agentId } : {}),
      ...(threadId ? { threadId } : {}),
      ...(typeof approvalDecision === "boolean" ? { approvalDecision } : {}),
    });
    return data;
  } catch (error) {
    console.log("Error sending message:", error);
    throw error;
  }
};

export const getChatHistory = async (agentId, threadId) => {
  try {
    const { data } = await api.get("/api/chat/history", {
      params: {
        ...(agentId ? { agentId } : {}),
        ...(threadId ? { threadId } : {}),
      },
    });
    return {
      messages: data?.messages || [],
      pendingApproval: data?.pendingApproval || null,
    };
  } catch (error) {
    console.log("Error fetching chat history:", error);
    return { messages: [], pendingApproval: null };
  }
};
