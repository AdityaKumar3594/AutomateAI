import mongoose from "mongoose";
import Agent from "../models/agent.model.js";
import Schedule from "../models/schedule.model.js";
import { executeScheduleById } from "../utils/scheduleRunner.js";
import { computeNextRunAt, sanitizeSchedulePayload } from "../utils/scheduleUtils.js";

const validateOwnedAgent = async (agentId, userId) => {
  if (!agentId) return null;
  if (!mongoose.Types.ObjectId.isValid(agentId)) {
    throw new Error("Invalid agentId");
  }
  const agent = await Agent.findOne({ _id: agentId, userId });
  if (!agent) {
    throw new Error("Selected agent not found");
  }
  return agent._id;
};

export const listSchedules = async (req, res) => {
  try {
    const schedules = await Schedule.find({ userId: req.user._id })
      .populate("agentId", "name tools")
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, schedules });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to load schedules",
    });
  }
};

export const createSchedule = async (req, res) => {
  try {
    const { error, data } = sanitizeSchedulePayload(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    let resolvedAgentId = null;
    try {
      resolvedAgentId = await validateOwnedAgent(data.agentId, req.user._id);
    } catch (agentErr) {
      return res.status(400).json({ success: false, message: agentErr.message });
    }

    const nextRunAt = computeNextRunAt(data, new Date());
    const schedule = await Schedule.create({
      ...data,
      agentId: resolvedAgentId,
      userId: req.user._id,
      nextRunAt,
    });

    const populated = await Schedule.findById(schedule._id).populate(
      "agentId",
      "name tools",
    );
    return res.status(201).json({ success: true, schedule: populated });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create schedule",
    });
  }
};

export const updateSchedule = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid schedule ID" });
    }

    const { error, data } = sanitizeSchedulePayload(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    let resolvedAgentId = null;
    try {
      resolvedAgentId = await validateOwnedAgent(data.agentId, req.user._id);
    } catch (agentErr) {
      return res.status(400).json({ success: false, message: agentErr.message });
    }

    const nextRunAt = computeNextRunAt(data, new Date());
    const updated = await Schedule.findOneAndUpdate(
      { _id: id, userId: req.user._id },
      {
        $set: {
          ...data,
          agentId: resolvedAgentId,
          nextRunAt,
        },
      },
      { new: true },
    ).populate("agentId", "name tools");

    if (!updated) {
      return res.status(404).json({ success: false, message: "Schedule not found" });
    }

    return res.status(200).json({ success: true, schedule: updated });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update schedule",
    });
  }
};

export const toggleSchedule = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid schedule ID" });
    }

    const existing = await Schedule.findOne({ _id: id, userId: req.user._id });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Schedule not found" });
    }

    const nextEnabled =
      typeof req.body?.enabled === "boolean" ? req.body.enabled : !existing.enabled;
    existing.enabled = nextEnabled;
    if (nextEnabled) {
      existing.nextRunAt = computeNextRunAt(existing, new Date());
    }
    await existing.save();

    const populated = await Schedule.findById(existing._id).populate(
      "agentId",
      "name tools",
    );
    return res.status(200).json({ success: true, schedule: populated });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to toggle schedule",
    });
  }
};

export const deleteSchedule = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid schedule ID" });
    }

    const deleted = await Schedule.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Schedule not found" });
    }

    return res.status(200).json({ success: true, message: "Schedule deleted" });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to delete schedule",
    });
  }
};

export const runScheduleNow = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid schedule ID" });
    }

    const owned = await Schedule.findOne({ _id: id, userId: req.user._id });
    if (!owned) {
      return res.status(404).json({ success: false, message: "Schedule not found" });
    }

    const executed = await executeScheduleById(owned._id, { manual: true });
    if (!executed) {
      return res.status(409).json({
        success: false,
        message: "This schedule is already running.",
      });
    }

    const populated = await Schedule.findById(executed._id).populate(
      "agentId",
      "name tools",
    );
    return res.status(200).json({ success: true, schedule: populated });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to run schedule",
    });
  }
};
