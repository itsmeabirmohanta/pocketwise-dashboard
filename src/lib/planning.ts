import type { Transaction, TxType } from "./finance-store";

/* ---------- Savings goals ---------- */

export type Goal = {
  id: string;
  name: string;
  target: number;
  saved: number;
  /** YYYY-MM-DD, or "" for no deadline. */
  deadline: string;
};

export type GoalProgress = {
  pct: number;
  remaining: number;
  status: "done" | "overdue" | "active";
  monthsLeft: number | null;
  /** Amount to set aside each month to finish by the deadline; null without a usable deadline. */
  perMonth: number | null;
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export function goalProgress(g: Goal, today: Date = new Date()): GoalProgress {
  const remaining = Math.max(0, r2(g.target - g.saved));
  const pct = g.target > 0 ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
  if (remaining === 0) return { pct: 100, remaining, status: "done", monthsLeft: null, perMonth: null };
  if (!g.deadline) return { pct, remaining, status: "active", monthsLeft: null, perMonth: null };
  const d = new Date(`${g.deadline}T00:00`);
  const monthsLeft = (d.getFullYear() - today.getFullYear()) * 12 + (d.getMonth() - today.getMonth());
  if (monthsLeft < 0 || (monthsLeft === 0 && d.getDate() < today.getDate())) {
    return { pct, remaining, status: "overdue", monthsLeft: 0, perMonth: null };
  }
  const months = Math.max(1, monthsLeft);
  return { pct, remaining, status: "active", monthsLeft: months, perMonth: r2(remaining / months) };
}

/* ---------- Recurring transactions ---------- */

export type RecurringRule = {
  id: string;
  type: TxType;
  amount: number;
  category: string;
  description: string;
  /** Day of month 1-31; clamped to the month's length (31 becomes 28 in February). */
  day: number;
  active: boolean;
};

export const recurringKey = (ruleId: string, ym: string) => `${ruleId}@${ym}`;

/**
 * Transactions that should exist for the current month and have not been created yet.
 * `applied` holds keys already generated, so a transaction the user deleted is not recreated.
 */
export function dueRecurring(
  rules: RecurringRule[],
  applied: ReadonlySet<string>,
  today: Date = new Date(),
): { transactions: Transaction[]; keys: string[] } {
  const y = today.getFullYear();
  const m = today.getMonth();
  const ym = `${y}-${String(m + 1).padStart(2, "0")}`;
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const transactions: Transaction[] = [];
  const keys: string[] = [];
  for (const r of rules) {
    if (!r.active) continue;
    const key = recurringKey(r.id, ym);
    const day = Math.min(Math.max(1, r.day), daysInMonth);
    if (applied.has(key) || day > today.getDate()) continue;
    keys.push(key);
    transactions.push({
      id: `rec-${key}`,
      type: r.type,
      amount: r.amount,
      category: r.category,
      description: r.description,
      date: `${ym}-${String(day).padStart(2, "0")}`,
    });
  }
  return { transactions, keys };
}

export type Upcoming = { rule: RecurringRule; date: string; daysUntil: number };

const dueOn = (y: number, m: number, day: number) => new Date(y, m, Math.min(Math.max(1, day), new Date(y, m + 1, 0).getDate()));
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * Active rules that will next post strictly after today, soonest first. A rule whose day is
 * today or earlier this month has already posted, so its next date is next month.
 */
export function upcomingRecurring(rules: RecurringRule[], today: Date = new Date(), limit = 5): Upcoming[] {
  const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const out: Upcoming[] = [];
  for (const rule of rules) {
    if (!rule.active) continue;
    let due = dueOn(t0.getFullYear(), t0.getMonth(), rule.day);
    if (due <= t0) due = dueOn(t0.getFullYear(), t0.getMonth() + 1, rule.day);
    out.push({ rule, date: isoDay(due), daysUntil: Math.round((due.getTime() - t0.getTime()) / 86400000) });
  }
  return out.sort((a, b) => a.daysUntil - b.daysUntil).slice(0, limit);
}

/* ---------- Currency ---------- */

export const CURRENCIES = ["USD", "EUR", "GBP", "INR", "JPY", "AUD", "CAD"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const isCurrency = (v: unknown): v is Currency => CURRENCIES.includes(v as Currency);
