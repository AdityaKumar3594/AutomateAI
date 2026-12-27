import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";

const resolveCredential = () => {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (parsed.private_key) {
        parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
      }
      return cert(parsed);
    } catch (error) {
      throw new Error(
        `Invalid FIREBASE_SERVICE_ACCOUNT_JSON: ${error.message}`,
      );
    }
  }
  return applicationDefault();
};

export const app = getApps().length
  ? getApps()[0]
  : initializeApp({
      credential: resolveCredential(),
      projectId: process.env.FIREBASE_PROJECT_ID || "automate-ai-3208a",
    });
