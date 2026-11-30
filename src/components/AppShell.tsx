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
    <div className="min-h-screen md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="hidden md:flex flex-col gap-8 bg-sidebar text-sidebar-foreground p-6 sticky top-0 h-screen">
        <div>
          <p className="font-display text-2xl leading-none">Ledgerly</p>
          <p className="text-xs text-sidebar-foreground/60 mt-1">AI expense manager</p>
        </div>
        <nav className="flex flex-col gap-1">
          {nav.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} activeOptions={{ exact: to === "/" }}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              activeProps={{ className: "bg-sidebar-accent text-sidebar-primary font-medium" }}>
              <Icon className="size-4 shrink-0" />{label}
            </Link>
          ))}
        </nav>
        <Button onClick={() => setQuickAddOpen(true)} className="mt-auto bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90">
          <Plus className="size-4" /> Quick add
        </Button>
      </aside>
      <main className="pb-24 md:pb-0">{children}</main>
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 border-t bg-background">
        {nav.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} activeOptions={{ exact: to === "/" }} aria-label={label}
            className="flex flex-col items-center gap-1 py-2 text-[10px] text-muted-foreground"
            activeProps={{ className: "text-primary" }}>
            <Icon className="size-5" />{label.replace("AI ", "")}
          </Link>
        ))}
      </nav>
      <Button onClick={() => setQuickAddOpen(true)} size="icon" aria-label="Quick add" className="md:hidden fixed bottom-20 right-4 z-40 size-14 rounded-full shadow-lg">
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
        <h1 className="font-display text-4xl md:text-5xl tracking-tight truncate">{title}</h1>
        {subtitle && <p className="text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
