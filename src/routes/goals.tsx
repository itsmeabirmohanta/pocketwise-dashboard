import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Pause, Pencil, Play, Plus, Repeat, Target, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, fmt, useFinance, type TxType } from "@/lib/finance-store";
import { goalProgress, type Goal } from "@/lib/planning";

export const Route = createFileRoute("/goals")({
  head: () => ({
    meta: [
      { title: "Goals — Ledgerly" },
      { name: "description", content: "Savings goals and recurring transactions." },
      { property: "og:title", content: "Goals — Ledgerly" },
      { property: "og:description", content: "Savings goals and recurring transactions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GoalsPage,
});

function GoalsPage() {
  const { goals, recurring, deleteGoal, toggleRecurring, deleteRecurring } = useFinance();
  const [goalDialog, setGoalDialog] = useState<Goal | "new" | null>(null);
  const [ruleOpen, setRuleOpen] = useState(false);

  return (
    <div className="pb-10">
      <PageHeader title="Goals" subtitle="Save for what matters and automate the regulars" />
      <div className="px-5 md:px-8 space-y-8">
        <section aria-labelledby="goals-h">
          <div className="flex items-center justify-between mb-3">
            <h2 id="goals-h" className="font-semibold text-xl flex items-center gap-2"><Target className="size-5" /> Savings goals</h2>
            <Button onClick={() => setGoalDialog("new")}><Plus className="size-4" /> New goal</Button>
          </div>
          {goals.length === 0 ? (
            <p className="rounded-2xl bg-card shadow-card p-8 text-center text-muted-foreground">No goals yet. Create one, such as a laptop or an emergency fund.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {goals.map((g) => {
                const p = goalProgress(g);
                return (
                  <article key={g.id} className="rounded-2xl bg-card shadow-card p-5">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                      <h3 className="font-semibold text-xl truncate">{g.name}</h3>
                      <div className="flex shrink-0">
                        <Button variant="ghost" size="icon" aria-label={`Edit ${g.name}`} onClick={() => setGoalDialog(g)}><Pencil className="size-4" /></Button>
                        <Button variant="ghost" size="icon" aria-label={`Delete ${g.name}`} onClick={() => { deleteGoal(g.id); toast.success("Goal deleted"); }}><Trash2 className="size-4" /></Button>
                      </div>
                    </div>
                    <p className="mt-2"><span className="font-semibold text-2xl">{fmt(g.saved)}</span> <span className="text-sm text-muted-foreground">of {fmt(g.target)}</span></p>
                    <Progress value={p.pct} className="mt-3 h-2.5 bg-muted" aria-label={`${g.name} progress`}
                      indicatorClassName={p.status === "done" ? "bg-income" : p.status === "overdue" ? "bg-expense" : "bg-primary"} />
                    <p className={`text-sm mt-2 ${p.status === "overdue" ? "text-expense" : "text-muted-foreground"}`}>
                      {p.status === "done" && "Goal reached"}
                      {p.status === "overdue" && `Deadline passed · ${fmt(p.remaining)} still to go`}
                      {p.status === "active" && p.perMonth !== null && `Save ${fmt(p.perMonth)}/month for ${p.monthsLeft} month${p.monthsLeft === 1 ? "" : "s"} to finish on time`}
                      {p.status === "active" && p.perMonth === null && `${fmt(p.remaining)} to go · no deadline`}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section aria-labelledby="rec-h">
          <div className="flex items-center justify-between mb-3">
            <h2 id="rec-h" className="font-semibold text-xl flex items-center gap-2"><Repeat className="size-5" /> Recurring transactions</h2>
            <Button onClick={() => setRuleOpen(true)}><Plus className="size-4" /> Add recurring</Button>
          </div>
          <div className="rounded-2xl bg-card shadow-card">
            {recurring.length === 0 ? (
              <p className="p-8 text-center text-muted-foreground">Rent, salary, subscriptions: add them once and they appear every month.</p>
            ) : (
              <ul className="divide-y">
                {recurring.map((r) => (
                  <li key={r.id} className={`grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 px-5 py-3 ${r.active ? "" : "opacity-60"}`}>
                    <div className="min-w-0">
                      <p className="font-medium truncate">{r.description}</p>
                      <p className="text-xs text-muted-foreground">{r.category} · day {r.day} of each month{r.active ? "" : " · paused"}</p>
                    </div>
                    <p className={`font-semibold text-lg ${r.type === "income" ? "text-income" : "text-expense"}`}>{r.type === "income" ? "+" : "−"}{fmt(r.amount)}</p>
                    <div className="flex shrink-0">
                      <Button variant="ghost" size="icon" aria-label={`${r.active ? "Pause" : "Resume"} ${r.description}`} onClick={() => toggleRecurring(r.id)}>
                        {r.active ? <Pause className="size-4" /> : <Play className="size-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Delete ${r.description}`} onClick={() => { deleteRecurring(r.id); toast.success("Recurring transaction deleted"); }}><Trash2 className="size-4" /></Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
      {goalDialog && <GoalDialog key={goalDialog === "new" ? "new" : goalDialog.id} goal={goalDialog === "new" ? null : goalDialog} onClose={() => setGoalDialog(null)} />}
      {ruleOpen && <RuleDialog onClose={() => setRuleOpen(false)} />}
    </div>
  );
}

function GoalDialog({ goal, onClose }: { goal: Goal | null; onClose: () => void }) {
  const { addGoal, updateGoal } = useFinance();
  const [name, setName] = useState(goal?.name ?? "");
  const [target, setTarget] = useState(goal ? String(goal.target) : "");
  const [saved, setSaved] = useState(goal ? String(goal.saved) : "0");
  const [deadline, setDeadline] = useState(goal?.deadline ?? "");

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const t = Number(target);
    const s = Number(saved);
    if (!name.trim()) { toast.error("Give the goal a name"); return; }
    if (!t || t <= 0) { toast.error("Enter a target above zero"); return; }
    if (Number.isNaN(s) || s < 0) { toast.error("Saved amount cannot be negative"); return; }
    const next = { name: name.trim(), target: t, saved: s, deadline };
    if (goal) updateGoal({ ...next, id: goal.id }); else addGoal(next);
    toast.success(goal ? "Goal updated" : "Goal created");
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-semibold text-2xl">{goal ? "Edit goal" : "New goal"}</DialogTitle>
          <DialogDescription>Set a target and, optionally, a deadline.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="g-name">Name</Label><Input id="g-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Emergency fund" autoFocus /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="g-target">Target</Label><Input id="g-target" type="number" min="0" step="1" value={target} onChange={(e) => setTarget(e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="g-saved">Saved so far</Label><Input id="g-saved" type="number" min="0" step="1" value={saved} onChange={(e) => setSaved(e.target.value)} /></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="g-deadline">Deadline (optional)</Label><Input id="g-deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></div>
          <Button type="submit" className="w-full">Save goal</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RuleDialog({ onClose }: { onClose: () => void }) {
  const { addRecurring } = useFinance();
  const [type, setType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [day, setDay] = useState("1");
  const [description, setDescription] = useState("");
  const cats = type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(amount);
    const d = Number(day);
    if (!n || n <= 0) { toast.error("Enter an amount above zero"); return; }
    if (!category) { toast.error("Pick a category"); return; }
    if (!Number.isInteger(d) || d < 1 || d > 31) { toast.error("Day must be between 1 and 31"); return; }
    addRecurring({ type, amount: n, category, day: d, description: description.trim() || category });
    toast.success("Recurring transaction added");
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-semibold text-2xl">Add recurring</DialogTitle>
          <DialogDescription>Created automatically on this day each month.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <ToggleGroup type="single" value={type} onValueChange={(v) => { if (v) { setType(v as TxType); setCategory(""); } }} className="grid w-full grid-cols-2" variant="outline">
            <ToggleGroupItem value="expense" className="data-[state=on]:bg-expense data-[state=on]:text-background">Expense</ToggleGroupItem>
            <ToggleGroupItem value="income" className="data-[state=on]:bg-income data-[state=on]:text-background">Income</ToggleGroupItem>
          </ToggleGroup>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="r-amount">Amount</Label><Input id="r-amount" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus /></div>
            <div className="space-y-1.5"><Label htmlFor="r-day">Day of month</Label><Input id="r-day" type="number" min="1" max="31" step="1" value={day} onChange={(e) => setDay(e.target.value)} /></div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="r-category">Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger id="r-category" className="w-full"><SelectValue placeholder="Choose" /></SelectTrigger>
              <SelectContent>{cats.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label htmlFor="r-desc">Description</Label><Input id="r-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Rent, Netflix, Salary" /></div>
          <Button type="submit" className="w-full">Save recurring</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
