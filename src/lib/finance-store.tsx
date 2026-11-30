import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { dueRecurring, isCurrency, type Currency, type Goal, type RecurringRule } from "./planning";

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

/** YYYY-MM for a date. */
export const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
/** Shift a YYYY-MM key by a number of months. */
export function shiftMonth(ym: string, delta: number) {
  const [y, m] = ym.split("-").map(Number) as [number, number];
  return monthKey(new Date(y, m - 1 + delta, 1));
}
export const monthLabel = (ym: string, opts: Intl.DateTimeFormatOptions = { month: "short" }) =>
  new Date(`${ym}-01T00:00`).toLocaleDateString("en-US", opts);

/** Demo data: a full current month plus five months of history, relative to today. */
function buildSeed(cur: string): Transaction[] {
  // [monthsAgo, type, amount, category, day, description]
  const rows: [number, TxType, number, string, number, string][] = [
    [0, "income", 3200, "Salary", 1, "Monthly salary"],
    [0, "expense", 950, "Bills", 2, "Rent share"],
    [0, "expense", 64.5, "Food", 5, "Groceries"],
    [0, "income", 420, "Freelance", 9, "Logo design gig"],
    [0, "expense", 120, "Education", 12, "Online course"],
    [0, "expense", 38.2, "Food", 18, "Food delivery"],
    [0, "expense", 210, "Shopping", 21, "Winter jacket"],
    [0, "expense", 42.9, "Food", 24, "Food delivery"],
    [0, "expense", 55, "Travel", 26, "Train pass"],
    [0, "expense", 31.4, "Food", 28, "Food delivery"],
    [1, "income", 3200, "Salary", 1, "Monthly salary"],
    [1, "expense", 950, "Bills", 2, "Rent share"],
    [1, "expense", 180, "Food", 10, "Groceries"],
    [1, "expense", 60, "Entertainment", 14, "Concert tickets"],
    [1, "expense", 90, "Travel", 19, "Weekend trip"],
    [1, "income", 250, "Freelance", 22, "Website fix"],
    [1, "expense", 75, "Health", 25, "Pharmacy"],
    [2, "income", 3200, "Salary", 1, "Monthly salary"],
    [2, "expense", 950, "Bills", 2, "Rent share"],
    [2, "expense", 210, "Food", 11, "Groceries"],
    [2, "expense", 140, "Shopping", 17, "Sneakers"],
    [2, "expense", 45, "Entertainment", 23, "Streaming and games"],
    [3, "income", 3200, "Salary", 1, "Monthly salary"],
    [3, "expense", 950, "Bills", 2, "Rent share"],
    [3, "expense", 165, "Food", 9, "Groceries"],
    [3, "expense", 300, "Education", 15, "Textbooks"],
    [3, "income", 150, "Gift", 20, "Birthday gift"],
    [4, "income", 3200, "Salary", 1, "Monthly salary"],
    [4, "expense", 950, "Bills", 2, "Rent share"],
    [4, "expense", 190, "Food", 12, "Groceries"],
    [4, "expense", 120, "Travel", 18, "Bus pass"],
    [5, "income", 3200, "Salary", 1, "Monthly salary"],
    [5, "expense", 950, "Bills", 2, "Rent share"],
    [5, "expense", 170, "Food", 13, "Groceries"],
    [5, "expense", 85, "Health", 21, "Gym membership"],
  ];
  return rows.map(([ago, type, amount, category, day, description], i) => ({
    id: `seed${i}`,
    type,
    amount,
    category,
    description,
    date: `${shiftMonth(cur, -ago)}-${String(day).padStart(2, "0")}`,
  }));
}

const DEFAULT_MONTHLY_BUDGET = 2000;
const LEGACY_STORAGE_KEY = "ledgerly:v1";
const storageKey = (userKey: string) => `ledgerly:v2:${userKey}`;
const defaultBudgets: Record<string, number> = { Food: 150, Shopping: 200, Bills: 1000, Education: 150, Travel: 100, Entertainment: 80 };

type Store = {
  /** Every transaction, all months. */
  transactions: Transaction[];
  /** Current month (YYYY-MM) and only its transactions. */
  month: string;
  monthTransactions: Transaction[];
  /** False until saved data has been read from this browser. */
  ready: boolean;
  resetDemo: () => void;
  /** Remove every transaction, goal and rule so the user can start fresh. */
  clearAll: () => void;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  goals: Goal[];
  addGoal: (g: Omit<Goal, "id">) => void;
  updateGoal: (g: Goal) => void;
  deleteGoal: (id: string) => void;
  recurring: RecurringRule[];
  addRecurring: (r: Omit<RecurringRule, "id" | "active">) => void;
  toggleRecurring: (id: string) => void;
  deleteRecurring: (id: string) => void;
  monthlyBudget: number;
  setMonthlyBudget: (n: number) => void;
  categoryBudgets: Record<string, number>;
  setCategoryBudget: (category: string, limit: number | null) => void;
  addTransaction: (t: Omit<Transaction, "id">) => void;
  updateTransaction: (t: Transaction) => void;
  deleteTransaction: (id: string) => void;
  quickAddOpen: boolean;
  setQuickAddOpen: (o: boolean) => void;
};

const Ctx = createContext<Store | null>(null);

/** `userKey` (the signed-in email) keeps each account's data separate in this browser. */
export function FinanceProvider({ userKey, children }: { userKey: string; children: ReactNode }) {
  const month = monthKey(new Date());
  const [transactions, setTransactions] = useState<Transaction[]>(() => buildSeed(month));
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [categoryBudgets, setCategoryBudgets] = useState<Record<string, number>>(defaultBudgets);
  const [monthlyBudget, setMonthlyBudget] = useState(DEFAULT_MONTHLY_BUDGET);
  const [currency, setCurrencyState] = useState<Currency>("USD");
  const [goals, setGoals] = useState<Goal[]>([]);
  const [recurring, setRecurring] = useState<RecurringRule[]>([]);
  const [applied, setApplied] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  // fmt() is a plain function used everywhere, so it reads the active currency from here.
  activeCurrency = currency;

  // Load saved data after mount so the server and first client render match.
  useEffect(() => {
    try {
      // Fall back to the pre-accounts single-user key so existing demo data is not lost.
      const raw = localStorage.getItem(storageKey(userKey)) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as {
          transactions?: Transaction[]; categoryBudgets?: Record<string, number>; monthlyBudget?: number;
          currency?: unknown; goals?: Goal[]; recurring?: RecurringRule[]; applied?: string[];
        };
        if (typeof saved.monthlyBudget === "number" && saved.monthlyBudget > 0) setMonthlyBudget(saved.monthlyBudget);
        if (Array.isArray(saved.transactions)) setTransactions(saved.transactions);
        if (saved.categoryBudgets) setCategoryBudgets(saved.categoryBudgets);
        if (isCurrency(saved.currency)) setCurrencyState(saved.currency);
        if (Array.isArray(saved.goals)) setGoals(saved.goals);
        if (Array.isArray(saved.recurring)) setRecurring(saved.recurring);
        if (Array.isArray(saved.applied)) setApplied(saved.applied);
      }
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
  }, [userKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        storageKey(userKey),
        JSON.stringify({ transactions, categoryBudgets, monthlyBudget, currency, goals, recurring, applied }),
      );
    } catch {
      /* storage full or unavailable */
    }
  }, [hydrated, userKey, transactions, categoryBudgets, monthlyBudget, currency, goals, recurring, applied]);

  // Create this month's recurring transactions (once each) when data loads or rules change.
  useEffect(() => {
    if (!hydrated) return;
    const due = dueRecurring(recurring, new Set(applied));
    if (due.keys.length === 0) return;
    setTransactions((prev) => [...due.transactions, ...prev]);
    setApplied((prev) => [...prev, ...due.keys]);
  }, [hydrated, recurring, applied]);

  const value = useMemo<Store>(
    () => ({
      transactions,
      month,
      monthTransactions: transactions.filter((t) => t.date.startsWith(month)),
      resetDemo: () => {
        setTransactions(buildSeed(month));
        setCategoryBudgets(defaultBudgets);
        setMonthlyBudget(DEFAULT_MONTHLY_BUDGET);
      },
      ready: hydrated,
      clearAll: () => {
        setTransactions([]);
        setGoals([]);
        setRecurring([]);
        setApplied([]);
      },
      currency,
      setCurrency: setCurrencyState,
      goals,
      addGoal: (g) => setGoals((prev) => [...prev, { ...g, id: `g${Date.now()}` }]),
      updateGoal: (g) => setGoals((prev) => prev.map((x) => (x.id === g.id ? g : x))),
      deleteGoal: (id) => setGoals((prev) => prev.filter((x) => x.id !== id)),
      recurring,
      addRecurring: (r) => setRecurring((prev) => [...prev, { ...r, id: `r${Date.now()}`, active: true }]),
      toggleRecurring: (id) => setRecurring((prev) => prev.map((x) => (x.id === id ? { ...x, active: !x.active } : x))),
      deleteRecurring: (id) => setRecurring((prev) => prev.filter((x) => x.id !== id)),
      monthlyBudget,
      setMonthlyBudget,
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
    [transactions, quickAddOpen, categoryBudgets, monthlyBudget, month, currency, goals, recurring, hydrated],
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

let activeCurrency: Currency = "USD";
export const fmt = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: activeCurrency, maximumFractionDigits: 2 });

/** Whole-number amount for chart axes, in the active currency. */
export const fmtWhole = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: activeCurrency, maximumFractionDigits: 0 });

/** Percent change from prev to cur; null when there is no previous value to compare with. */
export const percentChange = (cur: number, prev: number): number | null =>
  prev === 0 ? null : r2(((cur - prev) / Math.abs(prev)) * 100);

/**
 * Running net balance (income minus expenses) at the end of each day from the 1st through the
 * last day that has activity, for transactions already filtered to one month.
 */
export function dailyBalance(txs: Transaction[]): { day: number; balance: number }[] {
  const lastDay = Math.max(1, ...txs.map((t) => Number(t.date.slice(8, 10))));
  const net = new Array<number>(lastDay + 1).fill(0);
  for (const t of txs) net[Number(t.date.slice(8, 10))]! += t.type === "income" ? t.amount : -t.amount;
  let run = 0;
  return Array.from({ length: lastDay }, (_, i) => {
    run += net[i + 1] ?? 0;
    return { day: i + 1, balance: r2(run) };
  });
}

export const daysInMonth = (ym: string) => {
  const [y, m] = ym.split("-").map(Number) as [number, number];
  return new Date(y, m, 0).getDate();
};

/** Average expense per day: through today for the current month, over the whole month otherwise. */
export function avgDailySpend(expenses: number, ym: string, today: Date = new Date()): number {
  const days = ym === monthKey(today) ? today.getDate() : daysInMonth(ym);
  return days > 0 ? r2(expenses / days) : 0;
}

/** The single biggest expense, or null when there are none. */
export function largestExpense(txs: Transaction[]): Transaction | null {
  let top: Transaction | null = null;
  for (const t of txs) if (t.type === "expense" && (!top || t.amount > top.amount)) top = t;
  return top;
}

/** Expense total for every day of the month (zeros included), for transactions in that month. */
export function dailySpending(txs: Transaction[], ym: string): { day: number; total: number }[] {
  const totals = new Array<number>(daysInMonth(ym) + 1).fill(0);
  for (const t of txs) if (t.type === "expense") totals[Number(t.date.slice(8, 10))]! += t.amount;
  return Array.from({ length: daysInMonth(ym) }, (_, i) => ({ day: i + 1, total: r2(totals[i + 1] ?? 0) }));
}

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

export type MonthPoint = { month: string; label: string; income: number; expenses: number; savings: number };
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Income, expenses and savings for each given YYYY-MM key, in order. */
export function monthlySeries(txs: Transaction[], months: string[]): MonthPoint[] {
  return months.map((m) => {
    const { income, expenses } = summarize(txs.filter((t) => t.date.startsWith(m)));
    return { month: m, label: monthLabel(m), income: r2(income), expenses: r2(expenses), savings: r2(income - expenses) };
  });
}

/** The last n month keys ending at `end` (inclusive), oldest first. */
export const lastMonths = (end: string, n: number) => Array.from({ length: n }, (_, i) => shiftMonth(end, i - (n - 1)));

/** Percent of income kept; 0 when there is no income. */
export const savingsRate = (income: number, expenses: number) =>
  income > 0 ? Math.round(((income - expenses) / income) * 100) : 0;

export function transactionsToCsv(txs: Transaction[]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [...txs]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((t) => [t.date, t.type, t.category, t.amount, t.description].map(esc).join(","));
  return ["date,type,category,amount,description", ...rows].join("\n");
}

export type Forecast = { total: number; basisMonths: number; byCategory: { category: string; total: number }[] };

/**
 * Predicts next month's spending: the average of up to `n` most recent completed months
 * (months before `current`) that have expenses, per category. Returns null with no history.
 */
export function forecastNextMonth(txs: Transaction[], current: string, n = 3): Forecast | null {
  const past = Array.from(new Set(txs.filter((t) => t.type === "expense" && t.date.slice(0, 7) < current).map((t) => t.date.slice(0, 7))))
    .sort()
    .slice(-n);
  if (past.length === 0) return null;
  const sums: Record<string, number> = {};
  for (const t of txs) {
    if (t.type !== "expense" || !past.includes(t.date.slice(0, 7))) continue;
    sums[t.category] = (sums[t.category] ?? 0) + t.amount;
  }
  const byCategory = Object.entries(sums)
    .map(([category, total]) => ({ category, total: r2(total / past.length) }))
    .sort((a, b) => b.total - a.total);
  return { total: r2(byCategory.reduce((x, c) => x + c.total, 0)), basisMonths: past.length, byCategory };
}
