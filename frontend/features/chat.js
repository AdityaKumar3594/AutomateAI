import api, { getAuthToken } from "../api.js";

const getApiBaseUrl = () =>
  import.meta.env.DEV
    ? ""
    : import.meta.env.VITE_SERVER_URL || "http://localhost:8000";

export const chat = async (message, threadId, imageUrl) => {
  try {
    const { data } = await api.post("/api/chat", {
      message,
      threadId,
      ...(imageUrl ? { imageUrl } : {}),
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
  imageUrl,
  editedActions,
) => {
  try {
    const { data } = await api.post("/api/chat/agent", {
      ...(message ? { message } : {}),
      ...(agentId ? { agentId } : {}),
      ...(threadId ? { threadId } : {}),
      ...(imageUrl ? { imageUrl } : {}),
      ...(typeof approvalDecision === "boolean" ? { approvalDecision } : {}),
      ...(Array.isArray(editedActions) && editedActions.length > 0
        ? { editedActions }
        : {}),
    });
    return data;
  } catch (error) {
    console.log("Error sending message:", error);
    throw error;
  }
};

export const streamChat = async ({
  message,
  agentId,
  threadId,
  imageUrl,
  approvalDecision,
  editedActions,
  onToken,
  onApproval,
  onThread,
  onDone,
  onError,
  signal,
}) => {
  const token = getAuthToken();
  const response = await fetch(`${getApiBaseUrl()}/api/chat/stream`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    signal,
    body: JSON.stringify({
      ...(message ? { message } : {}),
      ...(agentId ? { agentId } : {}),
      ...(threadId ? { threadId } : {}),
      ...(imageUrl ? { imageUrl } : {}),
      ...(typeof approvalDecision === "boolean" ? { approvalDecision } : {}),
      ...(Array.isArray(editedActions) && editedActions.length > 0
        ? { editedActions }
        : {}),
    }),
  });

  if (!response.ok) {
    let errorMessage = `Request failed (${response.status})`;
    try {
      const errorData = await response.json();
      if (errorData?.message) errorMessage = errorData.message;
    } catch {
      // ignore json parse error
    }
    throw new Error(errorMessage);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const dispatchEvent = (rawBlock) => {
    const lines = rawBlock.split("\n");
    let eventName = "message";
    const dataLines = [];

    for (const line of lines) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;

    let payload;
    try {
      payload = JSON.parse(dataLines.join("\n"));
    } catch {
      return;
    }

    if (eventName === "token") onToken?.(payload?.content || "");
    else if (eventName === "approval") onApproval?.(payload?.pendingApproval);
    else if (eventName === "thread") onThread?.(payload);
    else if (eventName === "done") onDone?.(payload?.lastMessage || "");
    else if (eventName === "error") onError?.(payload?.message || "Stream error");
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundaryIndex = buffer.indexOf("\n\n");
    while (boundaryIndex !== -1) {
      const block = buffer.slice(0, boundaryIndex).trim();
      buffer = buffer.slice(boundaryIndex + 2);
      if (block) dispatchEvent(block);
      boundaryIndex = buffer.indexOf("\n\n");
    }
  }

  if (buffer.trim()) {
    dispatchEvent(buffer.trim());
  }
};

export const uploadChatImage = async (file) => {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.readAsDataURL(file);
  });

  const { data } = await api.post("/api/chat/upload", {
    dataUrl,
    fileName: file.name,
    mimeType: file.type,
  });

  return data;
};

export const listThreads = async (agentId) => {
  try {
    const { data } = await api.get("/api/chat/threads", {
      params: { agentId: agentId || "default" },
    });
    return data?.threads || [];
  } catch (error) {
    console.log("Error listing threads:", error);
    return [];
  }
};

export const createThread = async (agentId, title) => {
  const { data } = await api.post("/api/chat/threads", {
    agentId: agentId || null,
    ...(title ? { title } : {}),
  });
  return data?.thread;
};

export const renameThread = async (threadId, title) => {
  const { data } = await api.patch(`/api/chat/threads/${encodeURIComponent(threadId)}`, {
    title,
  });
  return data?.thread;
};

export const deleteThread = async (threadId) => {
  const { data } = await api.delete(`/api/chat/threads/${encodeURIComponent(threadId)}`);
  return data;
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
