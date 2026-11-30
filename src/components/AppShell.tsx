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

/** `short` is the label on the narrow mobile bar; the full label is still the accessible name. */
const nav = [
  { to: "/", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { to: "/insights", label: "AI Insights", short: "Insights", icon: Sparkles },
  { to: "/transactions", label: "Transactions", short: "Activity", icon: ArrowLeftRight },
  { to: "/budgets", label: "Budgets", short: "Budgets", icon: PiggyBank },
  { to: "/reports", label: "Reports", short: "Reports", icon: BarChart3 },
  { to: "/goals", label: "Goals", short: "Goals", icon: Target },
] as const;

const navClass = "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground";
const navActive = "bg-sidebar-accent text-sidebar-accent-foreground ring-1 ring-primary/40";

function Brand() {
  return (
    <Link to="/" aria-label="Ledgerly home" className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-xl bg-primary text-base font-bold text-primary-foreground">L</span>
      <span className="font-display text-lg font-semibold tracking-tight">Ledgerly</span>
    </Link>
  );
}

/*
 * Layout frame
 *  - below lg (1024px): top bar + bottom tab bar + floating quick-add button, no sidebar
 *  - lg and up: fixed-width sidebar and the page area
 *  - the whole app is capped at 1760px and page content at 1360px, centred, so ultrawide
 *    screens do not stretch cards across the screen
 *  - horizontal padding comes from the page frame only (px-4 phones, px-6 tablets, px-8 desktop);
 *    pages must not add their own
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { setQuickAddOpen, transactions, ready } = useFinance();
  const { user, signOut } = useAuth();
  const { pathname } = useLocation();
  const showingDemo = transactions.some((t) => t.id.startsWith("seed"));
  const today = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  return (
    <div className="mx-auto min-h-screen w-full max-w-[1760px] lg:grid lg:grid-cols-[clamp(220px,18%,260px)_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col gap-5 border-r border-sidebar-border bg-sidebar/80 p-4 text-sidebar-foreground backdrop-blur lg:flex">
        <Brand />

        <div className="flex items-center gap-3 rounded-xl bg-secondary/60 p-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground" aria-hidden>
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

      <main className="min-w-0 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-10">
        <div className="mx-auto w-full max-w-[1360px] px-4 sm:px-6 xl:px-8">
          {/* Top bar for screens without the sidebar. */}
          <div className="flex items-center justify-between pt-4 lg:hidden">
            <Brand />
            <Link to="/settings" aria-label="Settings" className="grid size-10 place-items-center rounded-lg bg-secondary text-foreground"><Settings className="size-[18px]" /></Link>
          </div>
          {!ready ? <PageSkeleton /> : (
            <>
              {showingDemo && (
                <p className="mt-4 flex items-start gap-2 rounded-xl bg-secondary/70 px-3 py-2 text-xs text-muted-foreground lg:mt-6">
                  <Info className="mt-0.5 size-3.5 shrink-0" /> <span>Sample data is loaded so you can explore. Use Settings, then Start fresh, to track your own.</span>
                </p>
              )}
              {/* Keyed by path so each page fades in; motion-reduce users get no animation. */}
              <div key={pathname} className="animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">{children}</div>
            </>
          )}
        </div>
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-sidebar-border bg-sidebar/95 pb-[env(safe-area-inset-bottom)] text-sidebar-foreground backdrop-blur lg:hidden">
        {nav.map(({ to, label, short, icon: Icon }) => (
          <Link key={to} to={to} activeOptions={{ exact: to === "/" }} aria-label={label}
            className="flex min-w-0 flex-col items-center gap-1 px-1 py-2.5 text-[10px] text-sidebar-foreground/60 sm:text-[11px]"
            activeProps={{ className: "text-chart-2" }}>
            <Icon className="size-5" /><span className="max-w-full truncate">{short}</span>
          </Link>
        ))}
      </nav>
      <Button onClick={() => setQuickAddOpen(true)} size="icon" aria-label="Quick add"
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-40 size-14 rounded-full shadow-lg shadow-primary/40 sm:right-6 lg:hidden">
        <Plus className="size-6" />
      </Button>
      <QuickAddDialog />
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 pb-5 pt-5 sm:gap-4 lg:pt-8">
      <div className="min-w-0">
        <h1 className="truncate text-xl font-semibold tracking-tight sm:text-[22px] lg:text-[26px]">{title}</h1>
        {subtitle && <p className="mt-1 text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
