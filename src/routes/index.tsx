import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles, ArrowUpRight, ArrowDownRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/AppShell";
import { fmt, summarize, topAlert, useFinance } from "@/lib/finance-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Ledgerly" },
      { name: "description", content: "Your balance, income, expenses, budget and AI alerts at a glance." },
      { property: "og:title", content: "Dashboard — Ledgerly" },
      { property: "og:description", content: "Your balance, income, expenses, budget and AI alerts at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { transactions, monthlyBudget, setQuickAddOpen } = useFinance();
  const { income, expenses, balance } = summarize(transactions);
  const used = Math.min(100, (expenses / monthlyBudget) * 100);
  const alert = topAlert(transactions, monthlyBudget);
  const recent = [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  return (
    <div className="pb-10">
      <PageHeader title="Good morning" subtitle="November 2026 · demo mode"
        action={<Button onClick={() => setQuickAddOpen(true)} className="hidden md:inline-flex"><Plus className="size-4" /> Add transaction</Button>} />
      <div className="px-5 md:px-10 grid gap-5 lg:grid-cols-3">
        <section className="lg:col-span-2 rounded-3xl bg-primary text-primary-foreground p-7">
          <p className="text-sm opacity-70">Current balance</p>
          <p className="font-semibold text-5xl md:text-6xl mt-2">{fmt(balance)}</p>
          <div className="grid grid-cols-2 gap-4 mt-8">
            <div className="rounded-2xl bg-primary-foreground/10 p-4">
              <p className="text-xs opacity-70 flex items-center gap-1"><ArrowUpRight className="size-3.5" /> Income</p>
              <p className="font-semibold text-2xl mt-1">{fmt(income)}</p>
            </div>
            <div className="rounded-2xl bg-primary-foreground/10 p-4">
              <p className="text-xs opacity-70 flex items-center gap-1"><ArrowDownRight className="size-3.5" /> Expenses</p>
              <p className="font-semibold text-2xl mt-1">{fmt(expenses)}</p>
            </div>
          </div>
        </section>

        <section className="rounded-3xl bg-accent text-accent-foreground p-6 flex flex-col">
          <p className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5"><Sparkles className="size-4" /> AI alert</p>
          <h2 className="font-semibold text-2xl mt-3">{alert.title}</h2>
          <p className="text-sm mt-2 opacity-80">{alert.body}</p>
          <Link to="/insights" className="mt-auto pt-4 text-sm font-medium underline underline-offset-4">See all insights</Link>
        </section>

        <section className="lg:col-span-3 rounded-3xl bg-card shadow-card p-6">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2">
            <h2 className="font-semibold text-xl">Monthly budget</h2>
            <p className="text-sm text-muted-foreground">{fmt(expenses)} of {fmt(monthlyBudget)}</p>
          </div>
          <Progress value={used} className="mt-4 h-3" aria-label="Budget used" />
          <p className="text-sm text-muted-foreground mt-2">
            {expenses <= monthlyBudget ? `${fmt(monthlyBudget - expenses)} left this month` : `${fmt(expenses - monthlyBudget)} over budget`}
          </p>
        </section>

        <section className="lg:col-span-3 rounded-3xl bg-card shadow-card p-6">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline">
            <h2 className="font-semibold text-xl">Recent transactions</h2>
            <Link to="/transactions" className="text-sm text-muted-foreground hover:text-foreground">View all</Link>
          </div>
          <ul className="mt-3 divide-y">
            {recent.map((t) => (
              <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium truncate">{t.description}</p>
                  <p className="text-xs text-muted-foreground">{t.category} · {new Date(t.date + "T00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
                </div>
                <p className={`font-semibold text-lg ${t.type === "income" ? "text-income" : "text-expense"}`}>
                  {t.type === "income" ? "+" : "−"}{fmt(t.amount)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
