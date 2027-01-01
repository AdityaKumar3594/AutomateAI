import mongoose from "mongoose";

const scheduleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    prompt: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    agentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Agent",
      default: null,
    },
    frequency: {
      type: String,
      enum: ["interval", "hourly", "daily", "weekly"],
      default: "daily",
      required: true,
    },
    intervalMinutes: {
      type: Number,
      default: 60,
      min: 5,
      max: 1440,
    },
    timeOfDay: {
      type: String,
      default: "09:00",
      trim: true,
    },
    dayOfWeek: {
      type: Number,
      default: 1,
      min: 0,
      max: 6,
    },
    timezone: {
      type: String,
      default: "Asia/Kolkata",
      trim: true,
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    lastRunAt: {
      type: Date,
      default: null,
    },
    lastStatus: {
      type: String,
      enum: ["never", "running", "success", "needs_approval", "error"],
      default: "never",
    },
    lastOutput: {
      type: String,
      default: "",
      maxlength: 1500,
    },
    lastThreadId: {
      type: String,
      default: "",
    },
    nextRunAt: {
      type: Date,
      required: true,
      index: true,
    },
    runCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

scheduleSchema.index({ enabled: 1, nextRunAt: 1 });

const Schedule = mongoose.model("Schedule", scheduleSchema);

export default Schedule;
