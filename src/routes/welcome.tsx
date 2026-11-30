import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AuthHero } from "@/components/AuthHero";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth, validateSignIn, validateSignUp } from "@/lib/auth";

export const Route = createFileRoute("/welcome")({
  head: () => ({
    meta: [
      { title: "Sign in — Ledgerly" },
      { name: "description", content: "Track your money, understand your spending, improve your savings with AI." },
      { property: "og:title", content: "Ledgerly" },
      { property: "og:description", content: "Track your money, understand your spending, improve your savings with AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Welcome,
});

const field = "h-[54px] rounded-2xl border-0 bg-secondary px-4 text-[15px] shadow-none placeholder:text-muted-foreground/80 focus-visible:ring-2 focus-visible:ring-ring";

function Welcome() {
  const { signIn, signUp, continueAsGuest } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const signingIn = mode === "signin";
  const done = () => navigate({ to: "/", replace: true });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    // Validation errors show instantly. Only a valid submit waits: with no server, the short
    // pause stands in for the round trip so the user sees progress.
    const invalid = signingIn ? validateSignIn(email, password) : validateSignUp(name, email, password);
    setError(invalid);
    if (invalid) return;
    setBusy(true);
    setTimeout(() => {
      if (signingIn) signIn(email, password, remember); else signUp(name, email, password, remember);
      void done();
    }, 600);
  };

  return (
    <div className="min-h-screen text-foreground animate-in fade-in duration-500 motion-reduce:animate-none lg:grid lg:grid-cols-2">
      <main className="flex min-h-screen items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <h1 className="font-sans text-5xl font-light tracking-tight sm:text-6xl">{signingIn ? "Welcome" : "Join us"}</h1>
          <p className="mt-5 text-[17px] leading-snug text-muted-foreground">
            {signingIn ? "Sign in to pick up your budgets, goals and insights." : "Create an account to start tracking in under a minute."}
          </p>

          <form onSubmit={submit} className="mt-9 space-y-5" noValidate>
            {!signingIn && (
              <div className="space-y-2">
                <Label htmlFor="name" className="text-[15px] font-normal text-muted-foreground">Name</Label>
                <Input id="name" autoComplete="name" placeholder="Enter your name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[15px] font-normal text-muted-foreground">Email Address</Label>
              <Input id="email" type="email" autoComplete="email" placeholder="Enter your email address" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[15px] font-normal text-muted-foreground">Password</Label>
              <div className="relative">
                <Input id="password" type={showPw ? "text" : "password"} autoComplete={signingIn ? "current-password" : "new-password"}
                  placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${field} pr-12`} />
                <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground">
                  {showPw ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-[15px]">
              <label className="flex cursor-pointer items-center gap-3">
                <Checkbox checked={remember} onCheckedChange={(v) => setRemember(v === true)} className="size-[18px] rounded-full border-muted-foreground/60 shadow-none" />
                Keep me signed in
              </label>
              <button type="button" className="text-[oklch(0.74_0.15_290)] transition-opacity hover:opacity-80"
                onClick={() => toast.info("Password reset isn't available in demo mode.")}>
                Reset password
              </button>
            </div>

            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

            <Button type="submit" disabled={busy} className="h-[54px] w-full rounded-2xl text-base font-medium shadow-[0_8px_24px_-10px] shadow-primary">
              {busy ? <><Loader2 className="size-4 animate-spin" /> {signingIn ? "Signing in" : "Creating account"}</> : signingIn ? "Sign In" : "Create Account"}
            </Button>
          </form>

          <div className="my-6 flex items-center gap-4 text-sm text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> Or continue with <span className="h-px flex-1 bg-border" />
          </div>

          <Button type="button" variant="outline" disabled={busy} className="h-[54px] w-full rounded-2xl border-border bg-transparent text-base font-normal shadow-none hover:bg-secondary hover:text-foreground"
            onClick={() => { setBusy(true); setTimeout(() => { continueAsGuest(); void done(); }, 400); }}>
            Continue as guest with sample data
          </Button>

          <p className="mt-6 text-center text-[15px] text-muted-foreground">
            {signingIn ? "New to Ledgerly? " : "Already have an account? "}
            <button type="button" className="text-[oklch(0.74_0.15_290)] hover:underline" onClick={() => { setMode(signingIn ? "signup" : "signin"); setError(null); }}>
              {signingIn ? "Create Account" : "Sign In"}
            </button>
          </p>
          <p className="mt-8 text-center text-xs text-muted-foreground">Demo build: sign-in is simulated and your data stays in this browser.</p>
        </div>
      </main>

      <aside className="hidden p-4 lg:block"><AuthHero /></aside>
    </div>
  );
}
