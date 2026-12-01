import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "automate-ai-3208a.firebaseapp.com",
  projectId: "automate-ai-3208a",
  storageBucket: "automate-ai-3208a.firebasestorage.app",
  messagingSenderId: "87014171969",
  appId: "1:87014171969:web:701f0413897ab900aaedc0",
  measurementId: "G-796Z78BPWV"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);


export const auth=getAuth(app);
export const googleProvider=new GoogleAuthProvider();
