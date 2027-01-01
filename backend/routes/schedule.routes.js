import express from "express";
import { protect } from "../middleware/protect.js";
import {
  createSchedule,
  deleteSchedule,
  listSchedules,
  runScheduleNow,
  toggleSchedule,
  updateSchedule,
} from "../controllers/schedule.controller.js";

const scheduleRouter = express.Router();

scheduleRouter.use(protect);

scheduleRouter.get("/", listSchedules);
scheduleRouter.post("/", createSchedule);
scheduleRouter.put("/:id", updateSchedule);
scheduleRouter.patch("/:id/toggle", toggleSchedule);
scheduleRouter.post("/:id/run", runScheduleNow);
scheduleRouter.delete("/:id", deleteSchedule);

export default scheduleRouter;
