import { applicationDefault, initializeApp } from "firebase-admin/app";

export const app = initializeApp({
  credential: applicationDefault(),
  projectId: process.env.FIREBASE_PROJECT_ID || "automate-ai-3208a",
});
