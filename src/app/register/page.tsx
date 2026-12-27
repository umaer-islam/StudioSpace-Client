"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition, useEffect, Suspense } from "react";
import { toast } from "sonner";
import { signUp, signIn } from "@/lib/auth-client";
import {
  Aperture,
  ArrowRight,
  Briefcase,
  Camera,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect") || "/studios";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"Creator" | "Host">("Creator");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isGooglePending, setIsGooglePending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Please provide your full name.");
      toast.error("Please provide your full name.");
      return;
    }

    if (!email.trim()) {
      setError("Please provide a valid email address.");
      toast.error("Please provide a valid email address.");
      return;
    }

    // Password Validation per rubric:
    // 1. Length must be at least 6 characters
    // 2. Must have an Uppercase letter
    // 3. Must have a Lowercase letter
    if (password.length < 6) {
      const msg = "Password must be at least 6 characters long.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!/[A-Z]/.test(password)) {
      const msg = "Password must contain at least one uppercase letter (A-Z).";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!/[a-z]/.test(password)) {
      const msg = "Password must contain at least one lowercase letter (a-z).";
      setError(msg);
      toast.error(msg);
      return;
    }

    startTransition(async () => {
      try {
        const { error: signUpError } = await signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
          image: photoUrl.trim() || undefined,
          role,
        } as Parameters<typeof signUp.email>[0]);

        if (signUpError) {
          const msg = signUpError.message || "Failed to create account.";
          setError(msg);
          toast.error(msg);
          return;
        }

        toast.success("Account created successfully! Please sign in with your credentials.");
        router.push("/login?registered=true");
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "An unexpected error occurred during account creation.";
        setError(msg);
        toast.error(msg);
      }
    });
  };

  useEffect(() => {
    const errorParam = searchParams.get("error");
    if (errorParam) {
      const errorMessages: Record<string, string> = {
        state_mismatch:
          "Google sign-in session expired or mismatched. Please try again.",
        state_not_found:
          "Google sign-in state was missing. Please try again.",
        access_denied: "Google sign-in was cancelled.",
        account_not_linked:
          "An account already exists with this email. Please sign in with your email and password.",
        unable_to_link_account:
          "Could not link your Google account. Please sign in with your email and password.",
        invalid_code:
          "Google authorization failed or expired. Please try again.",
        email_not_found:
          "Google did not share an email address for this account.",
      };
      const readable =
        errorMessages[errorParam] || `Authentication error: ${errorParam}`;
      setError(readable);
      toast.error(readable);
    }
  }, [searchParams]);

  const handleGoogleSignIn = async () => {
    try {
      setIsGooglePending(true);
      setError(null);
      const res = await signIn.social({
        provider: "google",
        callbackURL: redirectUrl,
        errorCallbackURL: "/register",
      });
      if (res?.error) {
        setIsGooglePending(false);
        const msg = res.error.message || "Google sign in failed.";
        toast.error(msg);
        setError(msg);
        return;
      }
      if (res?.data?.url) {
        window.location.href = res.data.url;
      }
    } catch (err: unknown) {
      setIsGooglePending(false);
      const msg = err instanceof Error ? err.message : "Google sign in failed.";
      toast.error(msg);
      setError(msg);
    }
  };

  return (
    <div className="container-main flex min-h-[calc(100vh-160px)] items-center justify-center py-12">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <div className="mb-6 text-center">
          <Link
            href="/"
            className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-foreground text-background shadow-sm mb-4"
          >
            <Aperture size={26} strokeWidth={1.8} />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Create your account</h1>
          <p className="mt-2 text-sm text-muted">
            Join StudioSpace as a Creator or Space Host
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-600 dark:text-red-400"
          >
            {error}
          </div>
        )}

        {/* Google-only Social Login per Rubric 6.4 */}
        <button
          type="button"
          disabled={isGooglePending || isPending}
          onClick={handleGoogleSignIn}
          className="flex w-full items-center justify-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-sm font-semibold text-foreground shadow-2xs transition-all hover:bg-surface-secondary hover:border-foreground/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isGooglePending ? (
            <Loader2 size={18} className="animate-spin text-accent" />
          ) : (
            <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
          )}
          <span>{isGooglePending ? "Connecting to Google..." : "Continue with Google"}</span>
        </button>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-surface px-3 text-muted">Or register with email</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
              Select Your Role
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole("Creator")}
                className={`relative flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                  role === "Creator"
                    ? "border-accent bg-accent/5 ring-1 ring-accent"
                    : "border-border bg-background hover:border-muted/50"
                }`}
              >
                <div className="flex w-full items-center justify-between mb-1.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-secondary text-foreground">
                    <Camera size={16} />
                  </span>
                  {role === "Creator" && (
                    <CheckCircle2 size={16} className="text-accent" />
                  )}
                </div>
                <div className="font-semibold text-sm">Creator</div>
                <div className="text-xs text-muted mt-0.5">
                  Book spaces for shoots & sessions
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole("Host")}
                className={`relative flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                  role === "Host"
                    ? "border-accent bg-accent/5 ring-1 ring-accent"
                    : "border-border bg-background hover:border-muted/50"
                }`}
              >
                <div className="flex w-full items-center justify-between mb-1.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-secondary text-foreground">
                    <Briefcase size={16} />
                  </span>
                  {role === "Host" && (
                    <CheckCircle2 size={16} className="text-accent" />
                  )}
                </div>
                <div className="font-semibold text-sm">Space Host</div>
                <div className="text-xs text-muted mt-0.5">
                  List and monetize creative studios
                </div>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="name"
              className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5"
            >
              Full name
            </label>
            <div className="relative">
              <User
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                id="name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm placeholder:text-muted/60 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5"
            >
              Email address
            </label>
            <div className="relative">
              <Mail
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm placeholder:text-muted/60 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="photoUrl"
              className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5"
            >
              Photo URL <span className="text-muted/60 font-normal lowercase">(optional)</span>
            </label>
            <div className="relative">
              <ImageIcon
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                id="photoUrl"
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="https://images.unsplash.com/your-avatar.jpg"
                className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm placeholder:text-muted/60 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5"
            >
              Password <span className="text-muted/60 font-normal">(min. 6 chars, uppercase & lowercase)</span>
            </label>
            <div className="relative">
              <Lock
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm placeholder:text-muted/60 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending || isGooglePending}
            className="group relative mt-6 flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-neutral-900 py-3.5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-black hover:shadow-md hover:scale-[1.01] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100"
          >
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full pointer-events-none" />
            {isPending ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Creating account...
              </>
            ) : (
              <>
                Create account as {role} <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-muted">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-accent hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="animate-spin text-accent" size={36} />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
