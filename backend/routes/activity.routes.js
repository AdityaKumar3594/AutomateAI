import express from "express";
import {
  clearActivities,
  createActivity,
  deleteActivity,
  getActivities,
} from "../controllers/activity.controller.js";
import protect from "../middleware/protect.js";

const activityRouter = express.Router();

activityRouter.use(protect);

activityRouter.get("/", getActivities);
activityRouter.post("/", createActivity);
activityRouter.delete("/:id", deleteActivity);
activityRouter.delete("/", clearActivities);

export default activityRouter;
