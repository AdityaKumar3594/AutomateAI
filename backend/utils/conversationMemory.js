function requireIdentifier(value, name) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new TypeError(`${name} must be a non-empty string`);
  }

  return value.trim();
}

export function buildAgentMemoryKey(threadId, agentId) {
  const validThreadId = requireIdentifier(threadId, "threadId");
  const validAgentId = requireIdentifier(agentId, "agentId");

  return `${validThreadId}:${validAgentId}`;
}

export function buildUserScopedThreadId(userId, threadId) {
  const validUserId = requireIdentifier(userId, "userId");
  const validThreadId = requireIdentifier(threadId, "threadId");

  return `${validUserId}:${validThreadId}`;
}

export function resolveThreadId(threadId, userId, agentId) {
  if (threadId === undefined) {
    return `${requireIdentifier(userId, "userId")}_${agentId || "default"}`;
  }

  return requireIdentifier(threadId, "threadId");
}
