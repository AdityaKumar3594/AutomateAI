import express from "express";
import {
  connectGoogle,
  connectMeta,
  disconnectIntegration,
  getIntegrations,
  googleCallback,
  metaCallback,
} from "../controllers/integration.controller.js";
import protect from "../middleware/protect.js";

const integrationRouter = express.Router();

integrationRouter.get("/", protect, getIntegrations);
integrationRouter.delete("/:provider", protect, disconnectIntegration);

integrationRouter.get("/google/connect", protect, connectGoogle);
integrationRouter.get("/google/callback", googleCallback);

integrationRouter.get("/meta/connect", protect, connectMeta);
integrationRouter.get("/meta/callback", metaCallback);
integrationRouter.get("/instagram/callback", metaCallback);

export default integrationRouter;
