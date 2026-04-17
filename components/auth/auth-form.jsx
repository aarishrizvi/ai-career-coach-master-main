"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AuthForm({ mode }) {
  const isSignIn = mode === "sign-in";
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const redirectTo = useMemo(() => {
    return searchParams.get("redirectTo") || "/dashboard";
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const supabase = createSupabaseBrowserClient();

    setLoading(true);
    try {
      if (isSignIn) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          throw error;
        }

        toast.success("Signed in successfully");
        router.push(redirectTo);
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) {
          throw error;
        }

        toast.success("Account created successfully");
        router.push("/onboarding");
      }
      router.refresh();
    } catch (error) {
      toast.error(error.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-lg border bg-card p-6 shadow-sm">
      <h1 className="mb-1 text-2xl font-semibold">
        {isSignIn ? "Welcome back" : "Create your account"}
      </h1>
      <p className="mb-6 text-sm text-muted-foreground">
        {isSignIn
          ? "Sign in to continue your career journey."
          : "Get started with personalized AI career coaching."}
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            minLength={6}
            required
          />
        </div>

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {isSignIn ? "Signing in..." : "Creating account..."}
            </>
          ) : isSignIn ? (
            "Sign In"
          ) : (
            "Sign Up"
          )}
        </Button>
      </form>

      <p className="mt-4 text-sm text-muted-foreground">
        {isSignIn ? "Need an account?" : "Already have an account?"} {" "}
        <Link
          href={isSignIn ? "/sign-up" : "/sign-in"}
          className="font-medium text-primary hover:underline"
        >
          {isSignIn ? "Sign up" : "Sign in"}
        </Link>
      </p>
    </div>
  );
}
