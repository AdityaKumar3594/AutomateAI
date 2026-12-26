import mongoose from "mongoose";

export const ACTIVITY_TYPES = [
  "calendar_event",
  "email_sent",
  "instagram_post",
  "image_upload",
  "reminder",
  "other",
];

export const ACTIVITY_APPS = [
  "google_calendar",
  "gmail",
  "instagram",
  "cloudinary",
  "system",
];

export const ACTIVITY_STATUSES = ["success", "failed"];

const activitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ACTIVITY_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      default: "",
      maxlength: 1000,
    },
    app: {
      type: String,
      enum: ACTIVITY_APPS,
      default: "system",
    },
    status: {
      type: String,
      enum: ACTIVITY_STATUSES,
      default: "success",
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    agentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Agent",
      default: null,
    },
    threadId: {
      type: String,
      default: null,
    },
  },
  { timestamps: true },
);

activitySchema.index({ userId: 1, createdAt: -1 });

const Activity = mongoose.model("Activity", activitySchema);
export default Activity;
