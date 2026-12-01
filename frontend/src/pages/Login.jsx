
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
    <main className="relative isolate flex min-h-screen w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_80%_60%_at_50%_20%,#2b2f3a_0%,#191b21_55%,#121317_100%)] px-4 py-12 text-white">

      {/* Background overlay */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.35)_100%)]" />

      {/* Background glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-500/10 blur-[120px]" />

      <div className="relative z-10 flex w-full max-w-[520px] flex-col items-center gap-5">

        {/* Logo */}
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-black">
            <Workflow className="h-7 w-7" />
          </div>

          <h1 className="text-sm font-medium text-white">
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
