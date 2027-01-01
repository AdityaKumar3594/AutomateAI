import { HumanMessage } from "@langchain/core/messages";
import Agent from "../models/agent.model.js";
import Schedule from "../models/schedule.model.js";
import chatGraph from "./chatGraph.js";
import { createAgentGraph } from "./agentGraph.js";
import { recordServerActivity } from "./activityLogger.js";
import {
  buildAgentMemoryKey,
  buildUserScopedThreadId,
} from "./conversationMemory.js";
import { limitMessageContent } from "./messageContent.js";
import { computeNextRunAt } from "./scheduleUtils.js";

const POLL_INTERVAL_MS = 60 * 1000;
let schedulerTimer = null;

const findPendingApproval = (data) =>
  data?.__interrupt__?.find(
    (pending) => pending.value?.type === "action_approval",
  )?.value;

const extractText = (content) => {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === "string" ? part : part?.text || ""))
      .join("");
  }
  return "";
};

export const executeScheduleById = async (scheduleId, { manual = false } = {}) => {
  const now = new Date();
  const query = manual
    ? { _id: scheduleId, lastStatus: { $ne: "running" } }
    : {
        _id: scheduleId,
        enabled: true,
        nextRunAt: { $lte: now },
        lastStatus: { $ne: "running" },
      };

  const schedule = await Schedule.findOneAndUpdate(
    query,
    { $set: { lastStatus: "running" } },
    { new: true },
  );

  if (!schedule) return null;

  const userId = schedule.userId.toString();
  const threadId = `schedule-${schedule._id}-${Date.now()}`;
  let status = "success";
  let output = "";

  try {
    let graph = chatGraph;
    let agent = null;
    let checkpointThreadId = buildUserScopedThreadId(userId, threadId);

    if (schedule.agentId) {
      agent = await Agent.findOne({ _id: schedule.agentId, userId: schedule.userId });
      if (!agent) {
        throw new Error("Assigned agent was deleted or is no longer accessible.");
      }
      graph = await createAgentGraph(agent, schedule.userId);
      checkpointThreadId = buildAgentMemoryKey(
        buildUserScopedThreadId(userId, threadId),
        agent._id.toString(),
      );
    }

    const result = await graph.invoke(
      { messages: [new HumanMessage(limitMessageContent(schedule.prompt))] },
      {
        configurable: { thread_id: checkpointThreadId },
        ...(agent ? { recursionLimit: 5 } : {}),
      },
    );

    const pendingApproval = findPendingApproval(result);
    if (pendingApproval) {
      status = "needs_approval";
      const actionNames = (pendingApproval.actions || [])
        .map((a) => a.name.replaceAll("_", " "))
        .join(", ");
      output = `Paused for safety approval before running: ${actionNames || "external action"}.`;
    } else {
      const lastMsg = result?.messages?.[result.messages.length - 1];
      output = extractText(lastMsg?.content).trim() || "Completed.";
    }
  } catch (error) {
    status = "error";
    output = error?.message || "Scheduled automation failed.";
    console.error(`[Scheduler] Run failed for schedule=${schedule._id}: ${output}`);
  }

  const truncatedOutput = output.slice(0, 1400);
  const nextRunAt = computeNextRunAt(
    {
      frequency: schedule.frequency,
      intervalMinutes: schedule.intervalMinutes,
      timeOfDay: schedule.timeOfDay,
      dayOfWeek: schedule.dayOfWeek,
      timezone: schedule.timezone,
    },
    new Date(),
  );

  const updated = await Schedule.findByIdAndUpdate(
    schedule._id,
    {
      $set: {
        lastRunAt: new Date(),
        lastStatus: status,
        lastOutput: truncatedOutput,
        lastThreadId: threadId,
        nextRunAt,
      },
      $inc: { runCount: 1 },
    },
    { new: true },
  );

  await recordServerActivity({
    userId: schedule.userId,
    agentId: schedule.agentId || null,
    type: "action",
    title: `Schedule: ${schedule.name}`,
    description: truncatedOutput.slice(0, 160),
    app: "system",
    status: status === "error" ? "failed" : "success",
    metadata: {
      scheduleId: schedule._id.toString(),
      manual,
      runStatus: status,
      threadId,
    },
  });

  return updated;
};

export const runDueSchedules = async () => {
  try {
    const due = await Schedule.find({
      enabled: true,
      nextRunAt: { $lte: new Date() },
      lastStatus: { $ne: "running" },
    })
      .select("_id")
      .limit(10);

    for (const item of due) {
      await executeScheduleById(item._id, { manual: false });
    }
  } catch (error) {
    console.error(`[Scheduler] Poll error: ${error?.message || error}`);
  }
};

export const startScheduler = () => {
  if (schedulerTimer) return schedulerTimer;
  schedulerTimer = setInterval(runDueSchedules, POLL_INTERVAL_MS);
  if (typeof schedulerTimer.unref === "function") {
    schedulerTimer.unref();
  }
  console.info("[Scheduler] Background automation runner started (60s interval)");
  return schedulerTimer;
};
