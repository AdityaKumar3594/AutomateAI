import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import api, { clearAuthToken, setAuthToken } from "../api.js";
import { auth, googleProvider } from "../src/firebase.js";

export async function login(token) {
  const { data } = await api.post("/api/auth/login", { token });
  if (data?.token) {
    setAuthToken(data.token);
  }
  return data;
}

async function createBackendSession(credential) {
  const token = await credential.user.getIdToken();
  return login(token);
}

export async function loginWithEmail(email, password) {
  const credential = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password,
  );
  return createBackendSession(credential);
}

export async function loginWithGoogle() {
  const credential = await signInWithPopup(auth, googleProvider);
  return createBackendSession(credential);
}

export function resetPassword(email) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function logout() {
  try {
    const { data } = await api.post("/api/auth/logout");
    return data;
  } finally {
    clearAuthToken();
    await signOut(auth);
  }
}

export async function getCurrentUser() {
  const { data } = await api.get("/api/auth/me");
  return data.user;
}

export function getAuthErrorMessage(error) {
  switch (error?.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "The email or password you entered is incorrect.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/popup-closed-by-user":
      return "The Google sign-in window was closed before sign-in finished.";
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in window. Allow pop-ups and try again.";
    case "auth/network-request-failed":
      return "A network error interrupted sign-in. Check your connection and try again.";
  }

  if (error?.response?.status >= 500) {
    return "The sign-in service is temporarily unavailable. Please try again later.";
  }

  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  if (error?.code === "ERR_NETWORK" || error?.request) {
    return "Unable to reach the sign-in service. Check your connection and try again.";
  }

  return error?.message || "Sign-in failed. Please try again.";
}