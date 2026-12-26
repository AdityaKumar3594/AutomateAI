import Activity from "../models/activity.model.js";

/**
 * Best-effort server-side activity logger.
 * Never throws so logging failures cannot break the primary user action.
 */
export const recordServerActivity = async ({
  userId,
  type,
  title,
  description = "",
  app = "system",
  status = "success",
  metadata = {},
  agentId = null,
  threadId = null,
}) => {
  try {
    if (!userId || !type || !title) return null;
    return await Activity.create({
      userId,
      type,
      title: String(title).trim().slice(0, 200),
      description: String(description || "").slice(0, 1000),
      app,
      status,
      metadata: metadata && typeof metadata === "object" ? metadata : {},
      agentId: agentId || null,
      threadId: threadId || null,
    });
  } catch (error) {
    console.warn(`[Activity Log] Skipped logging (${type}): ${error.message || error}`);
    return null;
  }
};
