import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { LayoutDashboard, ArrowLeftRight, PiggyBank, Sparkles, BarChart3, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFinance } from "@/lib/finance-store";
import { QuickAddDialog } from "./QuickAddDialog";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { to: "/budgets", label: "Budgets", icon: PiggyBank },
  { to: "/insights", label: "AI Insights", icon: Sparkles },
  { to: "/reports", label: "Reports", icon: BarChart3 },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { setQuickAddOpen } = useFinance();
  return (
    <div className="min-h-screen bg-sidebar md:grid md:grid-cols-[88px_minmax(0,1fr)] md:p-3 md:pl-0">
      <aside className="hidden md:flex flex-col items-center gap-8 py-6 text-sidebar-foreground sticky top-3 h-[calc(100vh-1.5rem)]">
        <Link to="/" aria-label="Ledgerly home" className="grid size-11 place-items-center rounded-2xl bg-sidebar-primary text-sidebar-primary-foreground font-bold text-lg">L</Link>
        <nav className="flex flex-col gap-3">
          {nav.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} activeOptions={{ exact: to === "/" }} aria-label={label} title={label}
              className="grid size-11 place-items-center rounded-2xl text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              activeProps={{ className: "bg-sidebar-accent text-sidebar-primary" }}>
              <Icon className="size-5" />
            </Link>
          ))}
        </nav>
        <Button onClick={() => setQuickAddOpen(true)} size="icon" aria-label="Quick add" title="Quick add"
          className="mt-auto size-11 rounded-2xl bg-accent text-accent-foreground hover:bg-accent/90">
          <Plus className="size-5" />
        </Button>
      </aside>
      <main className="min-h-screen bg-background pb-24 md:min-h-0 md:rounded-[2rem] md:pb-0">{children}</main>
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 bg-sidebar text-sidebar-foreground">
        {nav.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} activeOptions={{ exact: to === "/" }} aria-label={label}
            className="flex flex-col items-center gap-1 py-2.5 text-[10px] text-sidebar-foreground/60"
            activeProps={{ className: "text-sidebar-primary" }}>
            <Icon className="size-5" />{label.replace("AI ", "")}
          </Link>
        ))}
      </nav>
      <Button onClick={() => setQuickAddOpen(true)} size="icon" aria-label="Quick add" className="md:hidden fixed bottom-20 right-4 z-40 size-14 rounded-full bg-accent text-accent-foreground shadow-lg">
        <Plus className="size-6" />
      </Button>
      <QuickAddDialog />
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 px-5 md:px-10 pt-8 pb-6">
      <div className="min-w-0">
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight truncate">{title}</h1>
        {subtitle && <p className="text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
