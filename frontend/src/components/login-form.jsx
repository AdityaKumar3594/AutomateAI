
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

import { Field, FieldGroup } from "@/components/ui/field";

export function LoginForm({
  className,
  feedback,
  isLoading,
  onGoogleSignIn,
  ...props
}) {
  return (
    <div className={cn("flex flex-col", className)} {...props}>
      <Card className="w-full gap-7 rounded-[22px] border border-white/[0.09] bg-[#202124] px-2 py-8 text-white shadow-none sm:py-11">

        {/* Header */}
        <CardHeader className="gap-3 px-5 text-center">

          <CardTitle className="text-2xl font-semibold tracking-tight text-white sm:text-[23px]">
            Welcome to Automate AI
          </CardTitle>

          <CardDescription className="text-sm text-[#a1a1aa] sm:text-[14px]">
            Sign in to build and manage your AI agents.
          </CardDescription>

        </CardHeader>

        {/* Login Actions */}
        <CardContent className="px-5 sm:px-9">
          <FieldGroup className="gap-4">

            {/* Feedback */}
            {feedback && (
              <p
                role={feedback.type === "error" ? "alert" : "status"}
                className={cn(
                  "text-center text-sm",
                  feedback.type === "error"
                    ? "text-red-400"
                    : "text-emerald-400"
                )}
              >
                {feedback.message}
              </p>
            )}

            {/* Google Login */}
            <Field>
              <Button
                type="button"
                variant="outline"
                disabled={isLoading}
                onClick={onGoogleSignIn}
                className="h-11 w-full rounded-xl border border-white/10 bg-[#292a2d] text-sm font-medium text-white shadow-none transition-all hover:border-white/20 hover:bg-[#323338]"
              >
                {isLoading ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    className="size-4"
                    aria-hidden="true"
                  >
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.99 7.28-2.65l-3.57-2.77c-.99.66-2.25 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.12-1.44.34-2.11V7.05H2.15A11 11 0 0 0 1 12c0 1.78.43 3.46 1.15 4.95l3.69-2.84Z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.36c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1a11 11 0 0 0-9.85 6.05l3.69 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
                      fill="#EA4335"
                    />
                  </svg>
                )}

                Login with Google
              </Button>
            </Field>

          </FieldGroup>
        </CardContent>

      </Card>
    </div>
  );
}
