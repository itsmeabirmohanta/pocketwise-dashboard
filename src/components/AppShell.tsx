import { Link, useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
  LayoutDashboard, ArrowLeftRight, PiggyBank, Sparkles, BarChart3, Plus, LogOut, Target, Settings, Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFinance } from "@/lib/finance-store";
import { useAuth } from "@/lib/auth";
import { QuickAddDialog } from "./QuickAddDialog";
import { PageSkeleton } from "./PageSkeleton";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/insights", label: "AI Insights", icon: Sparkles },
  { to: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { to: "/budgets", label: "Budgets", icon: PiggyBank },
  { to: "/reports", label: "Reports", icon: BarChart3 },
  { to: "/goals", label: "Goals", icon: Target },
] as const;

const navClass = "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground";
const navActive = "bg-sidebar-accent text-sidebar-accent-foreground ring-1 ring-primary/40";

function Brand() {
  return (
    <Link to="/" aria-label="Ledgerly home" className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-chart-1 to-purple text-base font-bold text-white shadow-[0_6px_18px_-6px] shadow-primary">L</span>
      <span className="font-display text-lg font-semibold tracking-tight">Ledgerly</span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { setQuickAddOpen, transactions, ready } = useFinance();
  const { user, signOut } = useAuth();
  const { pathname } = useLocation();
  const showingDemo = transactions.some((t) => t.id.startsWith("seed"));
  const today = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  return (
    <div className="min-h-screen md:grid md:grid-cols-[minmax(232px,18%)_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col gap-5 border-r border-sidebar-border bg-sidebar/80 p-4 text-sidebar-foreground backdrop-blur md:flex">
        <Brand />

        <div className="flex items-center gap-3 rounded-xl bg-secondary/60 p-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-chart-3 to-purple text-sm font-semibold text-white" aria-hidden>
            {(user?.name ?? "?").charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">{today}</p>
            <p className="truncate text-[13px] font-semibold">Welcome, {user?.name}</p>
          </div>
        </div>

        <Button onClick={() => setQuickAddOpen(true)} className="w-full justify-start"><Plus className="size-4" /> Quick add</Button>

        <nav aria-label="Main" className="flex flex-col gap-1">
          {nav.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} activeOptions={{ exact: to === "/" }} className={navClass} activeProps={{ className: navActive }}>
              <Icon className="size-[18px]" /> {label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto space-y-3">
          <div className="ai-card rounded-2xl p-4 text-white">
            <Sparkles className="size-5" aria-hidden />
            <p className="mt-2 text-[13px] font-semibold">Save smarter with AI</p>
            <p className="mt-0.5 text-[11px] text-white/75">Get saving suggestions based on your own spending.</p>
            <Link to="/insights" className="mt-3 inline-flex h-8 items-center rounded-lg bg-white px-3 text-xs font-semibold text-[oklch(0.3_0.15_270)] transition-colors hover:bg-white/90">
              Get suggestions
            </Link>
          </div>
          <div className="flex gap-1">
            <Link to="/settings" className={`${navClass} flex-1`} activeProps={{ className: navActive }}><Settings className="size-[18px]" /> Settings</Link>
            <Button onClick={signOut} variant="ghost" size="icon" aria-label="Sign out" title={`Sign out ${user?.name ?? ""}`} className="size-10 rounded-xl text-sidebar-foreground/70 hover:bg-sidebar-accent/60">
              <LogOut className="size-[18px]" />
            </Button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 pb-24 md:pb-6">
        {/* Mobile top bar: the sidebar is hidden below md. */}
        <div className="flex items-center justify-between px-5 pt-4 md:hidden">
          <Brand />
          <Link to="/settings" aria-label="Settings" className="grid size-9 place-items-center rounded-lg bg-secondary text-foreground"><Settings className="size-4" /></Link>
        </div>
        {!ready ? <PageSkeleton /> : (
          <>
            {showingDemo && (
              <p className="mx-5 mt-4 flex items-center gap-2 rounded-xl bg-secondary/70 px-3 py-2 text-xs text-muted-foreground md:mx-8">
                <Info className="size-3.5 shrink-0" /> Sample data is loaded so you can explore. Use Settings, then Start fresh, to track your own.
              </p>
            )}
            {/* Keyed by path so each page fades in; motion-reduce users get no animation. */}
            <div key={pathname} className="animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">{children}</div>
          </>
        )}
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur md:hidden">
        {nav.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} activeOptions={{ exact: to === "/" }} aria-label={label}
            className="flex flex-col items-center gap-1 py-2.5 text-[10px] text-sidebar-foreground/60"
            activeProps={{ className: "text-chart-2" }}>
            <Icon className="size-5" />{label.replace("AI ", "")}
          </Link>
        ))}
      </nav>
      <Button onClick={() => setQuickAddOpen(true)} size="icon" aria-label="Quick add" className="fixed bottom-20 right-4 z-40 size-14 rounded-full shadow-lg shadow-primary/40 md:hidden">
        <Plus className="size-6" />
      </Button>
      <QuickAddDialog />
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 px-5 pb-5 pt-6 md:px-8">
      <div className="min-w-0">
        <h1 className="truncate text-[22px] font-semibold tracking-tight md:text-[26px]">{title}</h1>
        {subtitle && <p className="mt-1 text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
