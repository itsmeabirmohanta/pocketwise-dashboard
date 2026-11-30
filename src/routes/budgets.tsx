import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, CircleCheck, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EXPENSE_CATEGORIES, budgetStatus, categoryTotals, fmt, useFinance, type BudgetStatus } from "@/lib/finance-store";

export const Route = createFileRoute("/budgets")({
  head: () => ({
    meta: [
      { title: "Budgets — Ledgerly" },
      { name: "description", content: "Set monthly limits per category and see how close you are." },
      { property: "og:title", content: "Budgets — Ledgerly" },
      { property: "og:description", content: "Set monthly limits per category and see how close you are." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BudgetsPage,
});

const barTone: Record<BudgetStatus, string> = { ok: "bg-income", warning: "bg-chart-5", over: "bg-expense" };

function BudgetsPage() {
  const { monthTransactions: transactions, categoryBudgets, setCategoryBudget } = useFinance();
  const [editing, setEditing] = useState<{ category: string; isNew: boolean } | null>(null);
  const spentBy = Object.fromEntries(categoryTotals(transactions).map((c) => [c.category, c.total]));
  const rows = Object.entries(categoryBudgets).map(([category, limit]) => {
    const spent = spentBy[category] ?? 0;
    return { category, limit, spent, status: budgetStatus(spent, limit) };
  }).sort((a, b) => b.spent / b.limit - a.spent / a.limit);
  const alerts = rows.filter((r) => r.status !== "ok");
  const totalLimit = rows.reduce((s, r) => s + r.limit, 0);
  const totalSpent = rows.reduce((s, r) => s + r.spent, 0);
  const unbudgeted = EXPENSE_CATEGORIES.filter((c) => !(c in categoryBudgets));

  return (
    <div className="pb-10">
      <PageHeader title="Budgets" subtitle={`${fmt(totalSpent)} of ${fmt(totalLimit)} across ${rows.length} categories`}
        action={unbudgeted.length > 0 && <Button onClick={() => setEditing({ category: unbudgeted[0] ?? "", isNew: true })}><Plus className="size-4" /> Add budget</Button>} />
      <div className="px-5 md:px-8 space-y-5">
        <section className="rounded-2xl bg-card shadow-card p-6">
          <h2 className="font-semibold text-xl flex items-center gap-2">
            {alerts.length ? <AlertTriangle className="size-5 text-expense" /> : <CircleCheck className="size-5 text-income" />} Budget alerts
          </h2>
          {alerts.length === 0 ? <p className="text-muted-foreground mt-2">Every category is comfortably within its limit.</p> : (
            <ul className="mt-3 grid gap-3 md:grid-cols-2">
              {alerts.map((a) => (
                <li key={a.category} className={`rounded-xl border-l-4 bg-muted/50 p-4 ${a.status === "over" ? "border-l-expense" : "border-l-chart-5"}`}>
                  <p className="font-medium">{a.status === "over" ? `${a.category} is over budget` : `${a.category} is nearly used up`}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {a.status === "over" ? `${fmt(a.spent - a.limit)} over your ${fmt(a.limit)} limit.` : `${Math.round((a.spent / a.limit) * 100)}% used · ${fmt(a.limit - a.spent)} left.`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((r) => {
            const pct = Math.min(100, (r.spent / r.limit) * 100);
            return (
              <article key={r.category} className="rounded-2xl bg-card shadow-card p-5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                  <h3 className="font-semibold text-xl truncate">{r.category}</h3>
                  <div className="flex shrink-0">
                    <Button variant="ghost" size="icon" aria-label={`Edit ${r.category} budget`} onClick={() => setEditing({ category: r.category, isNew: false })}><Pencil className="size-4" /></Button>
                    <Button variant="ghost" size="icon" aria-label={`Remove ${r.category} budget`} onClick={() => { setCategoryBudget(r.category, null); toast.success(`${r.category} budget removed`); }}><Trash2 className="size-4" /></Button>
                  </div>
                </div>
                <p className="mt-2"><span className="font-semibold text-2xl">{fmt(r.spent)}</span> <span className="text-sm text-muted-foreground">of {fmt(r.limit)}</span></p>
                <div className="mt-3 h-2.5 rounded-full bg-muted" role="progressbar" aria-label={`${r.category} budget used`} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
                  <div className={`h-2.5 rounded-full ${barTone[r.status]}`} style={{ width: `${pct}%` }} />
                </div>
                <p className={`text-sm mt-2 ${r.status === "over" ? "text-expense" : "text-muted-foreground"}`}>
                  {r.status === "over" ? `${fmt(r.spent - r.limit)} over` : `${fmt(r.limit - r.spent)} left`}
                </p>
              </article>
            );
          })}
        </section>
      </div>
      {editing && <BudgetDialog key={editing.category + editing.isNew} initial={editing} options={editing.isNew ? unbudgeted : [editing.category]} onClose={() => setEditing(null)} />}
    </div>
  );
}

function BudgetDialog({ initial, options, onClose }: { initial: { category: string; isNew: boolean }; options: string[]; onClose: () => void }) {
  const { categoryBudgets, setCategoryBudget } = useFinance();
  const [category, setCategory] = useState(initial.category);
  const [limit, setLimit] = useState(String(categoryBudgets[initial.category] ?? ""));
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(limit);
    if (!n || n <= 0) { toast.error("Enter a limit above zero"); return; }
    setCategoryBudget(category, n);
    toast.success(`${category} budget saved`);
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-semibold text-2xl">{initial.isNew ? "Add budget" : `Edit ${category} budget`}</DialogTitle>
          <DialogDescription>Monthly spending limit for this category.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          {initial.isNew && (
            <div className="space-y-1.5">
              <Label htmlFor="b-cat">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="b-cat" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{options.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="b-limit">Monthly limit</Label>
            <Input id="b-limit" type="number" step="1" min="0" value={limit} onChange={(e) => setLimit(e.target.value)} className="font-semibold text-xl h-11" autoFocus />
          </div>
          <Button type="submit" className="w-full">Save budget</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
