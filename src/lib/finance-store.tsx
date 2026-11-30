import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type TxType = "income" | "expense";
export type Transaction = {
  id: string;
  type: TxType;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  description: string;
};

export const EXPENSE_CATEGORIES = ["Food", "Travel", "Shopping", "Education", "Bills", "Entertainment", "Health", "Other"];
export const INCOME_CATEGORIES = ["Salary", "Freelance", "Allowance", "Gift", "Other"];

const seed: Transaction[] = [
  { id: "t1", type: "income", amount: 3200, category: "Salary", date: "2026-11-01", description: "Monthly salary" },
  { id: "t2", type: "expense", amount: 950, category: "Bills", date: "2026-11-02", description: "Rent share" },
  { id: "t3", type: "expense", amount: 64.5, category: "Food", date: "2026-11-05", description: "Groceries" },
  { id: "t4", type: "income", amount: 420, category: "Freelance", date: "2026-11-09", description: "Logo design gig" },
  { id: "t5", type: "expense", amount: 120, category: "Education", date: "2026-11-12", description: "Online course" },
  { id: "t6", type: "expense", amount: 38.2, category: "Food", date: "2026-11-18", description: "Food delivery" },
  { id: "t7", type: "expense", amount: 210, category: "Shopping", date: "2026-11-21", description: "Winter jacket" },
  { id: "t8", type: "expense", amount: 42.9, category: "Food", date: "2026-11-24", description: "Food delivery" },
  { id: "t9", type: "expense", amount: 55, category: "Travel", date: "2026-11-26", description: "Train pass" },
  { id: "t10", type: "expense", amount: 31.4, category: "Food", date: "2026-11-28", description: "Food delivery" },
];

type Store = {
  transactions: Transaction[];
  monthlyBudget: number;
  categoryBudgets: Record<string, number>;
  setCategoryBudget: (category: string, limit: number | null) => void;
  addTransaction: (t: Omit<Transaction, "id">) => void;
  updateTransaction: (t: Transaction) => void;
  deleteTransaction: (id: string) => void;
  quickAddOpen: boolean;
  setQuickAddOpen: (o: boolean) => void;
};

const Ctx = createContext<Store | null>(null);

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>(seed);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [categoryBudgets, setCategoryBudgets] = useState<Record<string, number>>({
    Food: 150, Shopping: 200, Bills: 1000, Education: 150, Travel: 100, Entertainment: 80,
  });
  const value = useMemo<Store>(
    () => ({
      transactions,
      monthlyBudget: 2000,
      categoryBudgets,
      setCategoryBudget: (category, limit) =>
        setCategoryBudgets((prev) => {
          const next = { ...prev };
          if (limit === null) delete next[category];
          else next[category] = limit;
          return next;
        }),
      addTransaction: (t) =>
        setTransactions((prev) => [{ ...t, id: `t${Date.now()}` }, ...prev]),
      updateTransaction: (t) => setTransactions((prev) => prev.map((x) => (x.id === t.id ? t : x))),
      deleteTransaction: (id) => setTransactions((prev) => prev.filter((x) => x.id !== id)),
      quickAddOpen,
      setQuickAddOpen,
    }),
    [transactions, quickAddOpen, categoryBudgets],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFinance() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useFinance must be used inside FinanceProvider");
  return c;
}

export function summarize(txs: Transaction[]) {
  let income = 0;
  let expenses = 0;
  for (const t of txs) {
    if (t.type === "income") income += t.amount;
    else expenses += t.amount;
  }
  return { income, expenses, balance: income - expenses };
}

export function topAlert(txs: Transaction[], budget: number) {
  const { expenses } = summarize(txs);
  const byCat: Record<string, { total: number; count: number }> = {};
  for (const t of txs) {
    if (t.type !== "expense") continue;
    const e = byCat[t.category] ?? { total: 0, count: 0 };
    e.total += t.amount;
    e.count += 1;
    byCat[t.category] = e;
  }
  const delivery = txs.filter((t) => t.type === "expense" && /delivery/i.test(t.description));
  if (delivery.length >= 3) {
    const total = delivery.reduce((s, t) => s + t.amount, 0);
    return {
      title: `${delivery.length} food deliveries this month`,
      body: `You've spent ${fmt(total)} on delivery. Cooking twice more a week could save about ${fmt(total * 0.4)}.`,
    };
  }
  if (expenses > budget * 0.8) {
    return { title: "Close to your budget", body: `You've used ${Math.round((expenses / budget) * 100)}% of this month's budget.` };
  }
  return { title: "Spending looks healthy", body: "No unusual patterns spotted this month." };
}

export const fmt = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

export type TxFilters = { q: string; type: "all" | TxType; category: string };

export function filterTransactions(txs: Transaction[], f: TxFilters) {
  const q = f.q.trim().toLowerCase();
  return txs
    .filter((t) => f.type === "all" || t.type === f.type)
    .filter((t) => f.category === "all" || t.category === f.category)
    .filter((t) => !q || t.description.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function categoryTotals(txs: Transaction[]) {
  const m: Record<string, number> = {};
  for (const t of txs) if (t.type === "expense") m[t.category] = (m[t.category] ?? 0) + t.amount;
  return Object.entries(m).map(([category, total]) => ({ category, total })).sort((a, b) => b.total - a.total);
}

/** Weekly expense totals by week-of-month (1-5). */
export function weeklyExpenses(txs: Transaction[]) {
  const weeks = [0, 0, 0, 0, 0];
  for (const t of txs) {
    if (t.type !== "expense") continue;
    const day = Number(t.date.slice(8, 10));
    const i = Math.min(4, Math.floor((day - 1) / 7));
    weeks[i] = (weeks[i] ?? 0) + t.amount;
  }
  return weeks.map((total, i) => ({ week: `Week ${i + 1}`, total: Math.round(total * 100) / 100 }));
}

export type Anomaly = { id: string; severity: "high" | "medium"; title: string; detail: string };

/** Flags: a single expense > 2x the category average (with 2+ others), repeat small spends (3+ same description), budget past 80%. */
export function detectAnomalies(txs: Transaction[], budget: number): Anomaly[] {
  const out: Anomaly[] = [];
  const exp = txs.filter((t) => t.type === "expense");
  const byCat: Record<string, Transaction[]> = {};
  for (const t of exp) (byCat[t.category] ??= []).push(t);
  for (const [cat, list] of Object.entries(byCat)) {
    if (list.length < 3) continue;
    for (const t of list) {
      const others = list.filter((x) => x.id !== t.id);
      const avg = others.reduce((s, x) => s + x.amount, 0) / others.length;
      if (t.amount > avg * 2) out.push({ id: `big-${t.id}`, severity: "high", title: `Unusually large ${cat} expense`, detail: `${t.description} (${fmt(t.amount)}) is over twice your usual ${cat} spend of ${fmt(avg)}.` });
    }
  }
  const byDesc: Record<string, Transaction[]> = {};
  for (const t of exp) (byDesc[t.description.toLowerCase()] ??= []).push(t);
  for (const list of Object.values(byDesc)) {
    const first = list[0];
    if (list.length >= 3 && first) {
      const total = list.reduce((s, x) => s + x.amount, 0);
      out.push({ id: `rep-${first.description}`, severity: "medium", title: `Frequent: ${first.description}`, detail: `${list.length} times this month, totalling ${fmt(total)}.` });
    }
  }
  const spent = exp.reduce((s, t) => s + t.amount, 0);
  if (spent > budget * 0.8) out.push({ id: "budget", severity: spent > budget ? "high" : "medium", title: spent > budget ? "Over budget" : "Budget nearly used", detail: `${fmt(spent)} of ${fmt(budget)} spent (${Math.round((spent / budget) * 100)}%).` });
  return out;
}

export type BudgetStatus = "ok" | "warning" | "over";
/** warning at 80% or more of the limit, over when spent exceeds the limit. */
export function budgetStatus(spent: number, limit: number): BudgetStatus {
  if (spent > limit) return "over";
  if (spent >= limit * 0.8) return "warning";
  return "ok";
}
