import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Download, LayoutGrid, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/AppShell";
import { DEFAULT_WIDGETS, WIDGETS, type WidgetCtx, type WidgetId } from "@/components/dashboard/widgets";
import { useWidgetLayout } from "@/components/dashboard/layout";
import { useAuth } from "@/lib/auth";
import { lastMonths, monthLabel, shiftMonth, transactionsToCsv, useFinance } from "@/lib/finance-store";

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
  const { transactions, month: currentMonth, monthlyBudget, categoryBudgets, goals, recurring, setMonthlyBudget } = useFinance();
  const { user } = useAuth();
  const [month, setMonth] = useState(currentMonth);
  const [visible, setVisible] = useWidgetLayout(user?.email ?? "guest");
  const [expanded, setExpanded] = useState<WidgetId | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState("");
  const [greeting, setGreeting] = useState("Welcome back");
  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
  }, []);

  const months = useMemo(() => lastMonths(currentMonth, 12).reverse(), [currentMonth]);
  const ctx = useMemo<WidgetCtx>(() => {
    const prev = shiftMonth(month, -1);
    return {
      month,
      txs: transactions.filter((t) => t.date.startsWith(month)),
      prevTxs: transactions.filter((t) => t.date.startsWith(prev)),
      allTxs: transactions,
      monthlyBudget,
      categoryBudgets,
      goals,
      recurring,
      onEditBudget: () => { setBudgetDraft(String(monthlyBudget)); setBudgetOpen(true); },
    };
  }, [transactions, month, monthlyBudget, categoryBudgets, goals, recurring]);

  const shown = WIDGETS.filter((w) => visible.includes(w.id));
  const hidden = WIDGETS.filter((w) => !visible.includes(w.id));
  const open = WIDGETS.find((w) => w.id === expanded);
  const toggle = (id: WidgetId, on: boolean) => setVisible(on ? [...visible, id] : visible.filter((x) => x !== id));
  const idx = months.indexOf(month);

  function exportMonth() {
    const blob = new Blob([transactionsToCsv(ctx.txs)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ledgerly-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="pb-10">
      <PageHeader title={`${greeting}, ${user?.name ?? ""}`} subtitle="Here is how your money is moving" />

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" role="group" aria-label="Month filter">
            <Button variant="outline" size="icon" className="size-9" aria-label="Previous month" disabled={idx <= 0} onClick={() => setMonth(months[idx - 1] ?? month)}><ChevronLeft className="size-4" /></Button>
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger aria-label="Month" className="h-9 w-44"><SelectValue /></SelectTrigger>
              <SelectContent>{months.map((m) => <SelectItem key={m} value={m}>{monthLabel(m, { month: "long", year: "numeric" })}</SelectItem>)}</SelectContent>
            </Select>
            <Button variant="outline" size="icon" className="size-9" aria-label="Next month" disabled={idx === -1 || idx >= months.length - 1} onClick={() => setMonth(months[idx + 1] ?? month)}><ChevronRight className="size-4" /></Button>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportMonth} disabled={ctx.txs.length === 0} aria-label="Export month as CSV"><Download className="size-4" /> <span className="hidden lg:inline">Export</span></Button>
            <Button variant="outline" onClick={() => setManageOpen(true)}><LayoutGrid className="size-4" /> <span className="hidden sm:inline">Manage Widgets</span><span className="sm:hidden">Manage</span></Button>
            <Button onClick={() => setAddOpen(true)}><Plus className="size-4" /> <span className="hidden sm:inline">Add New Widget</span><span className="sm:hidden">Add</span></Button>
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-12 text-center text-muted-foreground">
            No widgets on your dashboard. <button className="text-chart-2 underline" onClick={() => setAddOpen(true)}>Add one</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {shown.map(({ id, span, Component }) => (
              <div key={id} className={`${span} min-w-0`}><Component ctx={ctx} onExpand={() => setExpanded(id)} /></div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!open} onOpenChange={(o) => !o && setExpanded(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto p-3">
          <DialogHeader className="sr-only"><DialogTitle>{open?.title}</DialogTitle><DialogDescription>Expanded view</DialogDescription></DialogHeader>
          {open && <open.Component ctx={ctx} expanded />}
        </DialogContent>
      </Dialog>

      <Dialog open={manageOpen} onOpenChange={setManageOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Manage widgets</DialogTitle><DialogDescription>Choose what appears on your dashboard.</DialogDescription></DialogHeader>
          <ul className="divide-y">
            {WIDGETS.map((w) => (
              <li key={w.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0"><p className="font-medium">{w.title}</p><p className="text-xs text-muted-foreground">{w.description}</p></div>
                <Switch checked={visible.includes(w.id)} onCheckedChange={(on) => toggle(w.id, on)} aria-label={`Show ${w.title}`} />
              </li>
            ))}
          </ul>
          <Button variant="outline" onClick={() => { setVisible(DEFAULT_WIDGETS); toast.success("Dashboard reset to default"); }}><RotateCcw className="size-4" /> Reset to default</Button>
        </DialogContent>
      </Dialog>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Add a widget</DialogTitle><DialogDescription>Pick a widget to put on your dashboard.</DialogDescription></DialogHeader>
          {hidden.length === 0 ? (
            <p className="py-6 text-center text-muted-foreground">Every available widget is already on your dashboard.</p>
          ) : (
            <ul className="space-y-2">
              {hidden.map((w) => (
                <li key={w.id} className="flex items-center justify-between gap-3 rounded-xl bg-secondary p-3">
                  <div className="min-w-0"><p className="font-medium">{w.title}</p><p className="text-xs text-muted-foreground">{w.description}</p></div>
                  <Button size="sm" onClick={() => { toggle(w.id, true); toast.success(`${w.title} added`); if (hidden.length === 1) setAddOpen(false); }}>Add</Button>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={budgetOpen} onOpenChange={setBudgetOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Monthly budget</DialogTitle><DialogDescription>The most you plan to spend in total each month.</DialogDescription></DialogHeader>
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault();
            const n = Number(budgetDraft);
            if (!n || n <= 0) { toast.error("Enter a budget above zero"); return; }
            setMonthlyBudget(n); setBudgetOpen(false); toast.success("Budget updated");
          }}>
            <Input aria-label="Monthly budget" type="number" min="1" step="1" value={budgetDraft} onChange={(e) => setBudgetDraft(e.target.value)} />
            <Button type="submit" className="w-full">Save budget</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
