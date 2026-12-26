import mongoose from "mongoose";
import Activity, {
  ACTIVITY_APPS,
  ACTIVITY_STATUSES,
  ACTIVITY_TYPES,
} from "../models/activity.model.js";

export const getActivities = async (req, res) => {
  try {
    const parsedLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 100)
      : 50;

    const activities = await Activity.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      data: activities,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to fetch activities: ${error.message || error}`,
    });
  }
};

export const createActivity = async (req, res) => {
  try {
    const {
      type,
      title,
      description = "",
      app = "system",
      status = "success",
      metadata = {},
      agentId = null,
      threadId = null,
    } = req.body || {};

    if (!type || !ACTIVITY_TYPES.includes(type)) {
      return res.status(400).json({
        success: false,
        message: `Invalid activity type. Allowed: ${ACTIVITY_TYPES.join(", ")}`,
      });
    }

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Activity title is required",
      });
    }

    if (!ACTIVITY_APPS.includes(app)) {
      return res.status(400).json({
        success: false,
        message: `Invalid app. Allowed: ${ACTIVITY_APPS.join(", ")}`,
      });
    }

    if (!ACTIVITY_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed: ${ACTIVITY_STATUSES.join(", ")}`,
      });
    }

    // Never trust userId from the client body; always scope to req.user._id
    const activity = await Activity.create({
      userId: req.user._id,
      type,
      title: title.trim().slice(0, 200),
      description: typeof description === "string" ? description.slice(0, 1000) : "",
      app,
      status,
      metadata: metadata && typeof metadata === "object" && !Array.isArray(metadata) ? metadata : {},
      agentId: agentId && mongoose.isValidObjectId(agentId) ? agentId : null,
      threadId: typeof threadId === "string" && threadId.trim() ? threadId.trim() : null,
    });

    return res.status(201).json({
      success: true,
      data: activity,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to create activity: ${error.message || error}`,
    });
  }
};

export const deleteActivity = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: "Activity not found",
      });
    }

    const deleted = await Activity.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Activity not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: deleted,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to delete activity: ${error.message || error}`,
    });
  }
};

export const clearActivities = async (req, res) => {
  try {
    const result = await Activity.deleteMany({ userId: req.user._id });
    return res.status(200).json({
      success: true,
      data: { deletedCount: result.deletedCount || 0 },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to clear activities: ${error.message || error}`,
    });
  }
};
