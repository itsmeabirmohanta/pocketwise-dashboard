import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/**
 * Mock authentication for demo mode. There is no server and no real account: a "session"
 * is just a name and email kept in this browser's localStorage. No password is ever stored.
 * Swap this module for real auth when accounts arrive.
 */
export type User = { name: string; email: string };
type Status = "loading" | "signedOut" | "signedIn";

type Auth = {
  status: Status;
  user: User | null;
  /** `remember` false keeps the session only until the browser tab closes. */
  signIn: (email: string, password: string, remember?: boolean) => string | null;
  signUp: (name: string, email: string, password: string, remember?: boolean) => string | null;
  continueAsGuest: () => void;
  signOut: () => void;
};

const SESSION_KEY = "ledgerly:session";
const NAMES_KEY = "ledgerly:names";
const Ctx = createContext<Auth | null>(null);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const nameFromEmail = (email: string) => {
  const local = email.split("@")[0] ?? "there";
  return local.charAt(0).toUpperCase() + local.slice(1);
};

function readNames(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(NAMES_KEY) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

export function validateSignIn(email: string, password: string): string | null {
  if (!EMAIL_RE.test(email.trim().toLowerCase())) return "Enter a valid email address.";
  if (password.length < 6) return "Password must be at least 6 characters.";
  return null;
}

export function validateSignUp(name: string, email: string, password: string): string | null {
  if (!name.trim()) return "Tell us your name.";
  return validateSignIn(email, password);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>("loading");

  // Read the saved session after mount so server and first client render match.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
      const saved = raw ? (JSON.parse(raw) as User) : null;
      if (saved?.email) {
        setUser(saved);
        setStatus("signedIn");
        return;
      }
    } catch {
      /* ignore corrupt session */
    }
    setStatus("signedOut");
  }, []);

  const start = useCallback((u: User, remember = true) => {
    try {
      const keep = remember ? localStorage : sessionStorage;
      const drop = remember ? sessionStorage : localStorage;
      keep.setItem(SESSION_KEY, JSON.stringify(u));
      drop.removeItem(SESSION_KEY);
    } catch {
      /* storage unavailable: session lasts until reload */
    }
    setUser(u);
    setStatus("signedIn");
  }, []);

  const value = useMemo<Auth>(
    () => ({
      status,
      user,
      signIn: (email, password, remember = true) => {
        const bad = validateSignIn(email, password);
        if (bad) return bad;
        const e = email.trim().toLowerCase();
        start({ email: e, name: readNames()[e] ?? nameFromEmail(e) }, remember);
        return null;
      },
      signUp: (name, email, password, remember = true) => {
        const bad = validateSignUp(name, email, password);
        if (bad) return bad;
        const e = email.trim().toLowerCase();
        const n = name.trim();
        try {
          localStorage.setItem(NAMES_KEY, JSON.stringify({ ...readNames(), [e]: n }));
        } catch {
          /* storage unavailable */
        }
        start({ email: e, name: n }, remember);
        return null;
      },
      continueAsGuest: () => start({ email: "guest@ledgerly.demo", name: "Guest" }),
      signOut: () => {
        try {
          localStorage.removeItem(SESSION_KEY);
          sessionStorage.removeItem(SESSION_KEY);
        } catch {
          /* ignore */
        }
        setUser(null);
        setStatus("signedOut");
      },
    }),
    [status, user, start],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be used inside AuthProvider");
  return c;
}
