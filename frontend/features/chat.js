import api from "../api.js";

export const chat = async (message, agentId) => {
  try {
    const { data } = await api.post("/api/chat", {
      message,
      ...(agentId ? { agentId } : {}),
    });
    return data;
  } catch (error) {
    console.log("Error sending message:", error);
    throw error;
  }
};

export const getChatHistory = async (agentId) => {
  try {
    const { data } = await api.get("/api/chat/history", {
      params: agentId ? { agentId } : {},
    });
    return data?.messages || [];
  } catch (error) {
    console.log("Error fetching chat history:", error);
    return [];
  }
};
