
import React, { useState } from "react";
import { Workflow } from "lucide-react";
import { LoginForm } from "@/components/login-form";
import { useDispatch } from "react-redux";
import { setUserData } from "../redux/userSlice.js";

import {
  loginWithGoogle,
  getAuthErrorMessage,
} from "../../features/auth.js";

const Login = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const dispatch = useDispatch();

  // Google Login
  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true);
      setFeedback(null);

      const data = await loginWithGoogle();

      setFeedback({
        type: "success",
        message: "Login successful!",
      });

      console.log("Logged in user:", data.user);

      dispatch(setUserData(data.user));

    } catch (error) {
      setFeedback({
        type: "error",
        message: getAuthErrorMessage(error),
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-zinc-950 px-4 py-12 text-zinc-50">
      <div className="flex w-full max-w-[460px] flex-col items-center gap-6">
        {/* Logo */}
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-black shadow-sm">
            <Workflow className="h-6 w-6" />
          </div>

          <h1 className="text-sm font-medium tracking-tight text-zinc-50">
            Automate AI
          </h1>
        </div>

        {/* Login card */}
        <div className="w-full">
          <LoginForm
            onGoogleSignIn={handleGoogleLogin}
            isLoading={isLoading}
            feedback={feedback}
          />
        </div>
      </div>
    </main>
  );
};

export default Login;
