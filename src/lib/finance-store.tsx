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
  const value = useMemo<Store>(
    () => ({
      transactions,
      monthlyBudget: 2000,
      addTransaction: (t) =>
        setTransactions((prev) => [{ ...t, id: `t${Date.now()}` }, ...prev]),
      updateTransaction: (t) => setTransactions((prev) => prev.map((x) => (x.id === t.id ? t : x))),
      deleteTransaction: (id) => setTransactions((prev) => prev.filter((x) => x.id !== id)),
      quickAddOpen,
      setQuickAddOpen,
    }),
    [transactions, quickAddOpen],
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
