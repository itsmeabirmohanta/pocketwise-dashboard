import { describe, expect, it } from "vitest";
import { dueRecurring, goalProgress, recurringKey, type Goal, type RecurringRule } from "@/lib/planning";
import { forecastNextMonth, type Transaction } from "@/lib/finance-store";
import { validateSignIn, validateSignUp } from "@/lib/auth";

const day = (s: string) => new Date(`${s}T00:00`);

describe("goalProgress", () => {
  const base: Goal = { id: "g", name: "Laptop", target: 1000, saved: 250, deadline: "" };

  it("computes percent and remaining without a deadline", () => {
    expect(goalProgress(base, day("2026-05-10"))).toMatchObject({ pct: 25, remaining: 750, status: "active", perMonth: null });
  });

  it("spreads the remainder over the months left", () => {
    const p = goalProgress({ ...base, deadline: "2026-09-15" }, day("2026-05-10"));
    expect(p.monthsLeft).toBe(4);
    expect(p.perMonth).toBe(187.5);
  });

  it("treats a same-month deadline as one month to go", () => {
    expect(goalProgress({ ...base, deadline: "2026-05-28" }, day("2026-05-10")).perMonth).toBe(750);
  });

  it("is overdue after the deadline and done once the target is met", () => {
    expect(goalProgress({ ...base, deadline: "2026-04-01" }, day("2026-05-10")).status).toBe("overdue");
    expect(goalProgress({ ...base, saved: 1200 }, day("2026-05-10"))).toMatchObject({ status: "done", pct: 100, remaining: 0 });
  });
});

describe("dueRecurring", () => {
  const rule = (over: Partial<RecurringRule> = {}): RecurringRule => ({
    id: "r1", type: "expense", amount: 950, category: "Bills", description: "Rent", day: 2, active: true, ...over,
  });

  it("creates this month's transaction once its day has arrived", () => {
    const { transactions, keys } = dueRecurring([rule()], new Set(), day("2026-05-10"));
    expect(transactions).toHaveLength(1);
    expect(transactions[0]).toMatchObject({ date: "2026-05-02", amount: 950, type: "expense" });
    expect(keys).toEqual([recurringKey("r1", "2026-05")]);
  });

  it("waits for a later day, skips paused rules, and never repeats an applied one", () => {
    expect(dueRecurring([rule({ day: 20 })], new Set(), day("2026-05-10")).transactions).toHaveLength(0);
    expect(dueRecurring([rule({ active: false })], new Set(), day("2026-05-10")).transactions).toHaveLength(0);
    expect(dueRecurring([rule()], new Set([recurringKey("r1", "2026-05")]), day("2026-05-10")).transactions).toHaveLength(0);
  });

  it("clamps day 31 to the last day of a short month", () => {
    const { transactions } = dueRecurring([rule({ day: 31 })], new Set(), day("2026-02-28"));
    expect(transactions[0]?.date).toBe("2026-02-28");
  });
});

describe("forecastNextMonth", () => {
  const tx = (date: string, amount: number, category = "Food"): Transaction => ({ id: date + category, type: "expense", amount, category, date, description: "x" });

  it("averages the completed months and ignores the current one", () => {
    const f = forecastNextMonth([tx("2026-03-05", 100), tx("2026-04-05", 200), tx("2026-05-05", 999)], "2026-05");
    expect(f).toMatchObject({ total: 150, basisMonths: 2 });
    expect(f?.byCategory[0]).toEqual({ category: "Food", total: 150 });
  });

  it("uses only the n most recent months and returns null with no history", () => {
    const txs = [tx("2026-01-05", 1000), tx("2026-02-05", 10), tx("2026-03-05", 20), tx("2026-04-05", 30)];
    expect(forecastNextMonth(txs, "2026-05", 3)?.total).toBe(20);
    expect(forecastNextMonth([tx("2026-05-05", 50)], "2026-05")).toBeNull();
  });
});

describe("auth validation", () => {
  it("rejects bad emails and short passwords", () => {
    expect(validateSignIn("nope", "secret1")).toMatch(/email/i);
    expect(validateSignIn("a@b.co", "123")).toMatch(/6 characters/);
    expect(validateSignIn(" A@B.co ", "secret1")).toBeNull();
  });

  it("requires a name to sign up", () => {
    expect(validateSignUp("  ", "a@b.co", "secret1")).toMatch(/name/i);
    expect(validateSignUp("Ada", "a@b.co", "secret1")).toBeNull();
  });
});

import { dailyBalance, percentChange } from "@/lib/finance-store";
import { sanitizeLayout } from "@/components/dashboard/layout";

describe("dashboard helpers", () => {
  const t = (id: string, type: "income" | "expense", amount: number, date: string): Transaction => ({ id, type, amount, category: "Food", date, description: id });

  it("percentChange compares with the previous value and guards zero", () => {
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(50, 100)).toBe(-50);
    expect(percentChange(-50, -100)).toBe(50);
    expect(percentChange(10, 0)).toBeNull();
  });

  it("dailyBalance is a running net total through the last active day", () => {
    const out = dailyBalance([t("a", "income", 100, "2026-05-01"), t("b", "expense", 30, "2026-05-03"), t("c", "expense", 20, "2026-05-03")]);
    expect(out).toEqual([{ day: 1, balance: 100 }, { day: 2, balance: 100 }, { day: 3, balance: 50 }]);
    expect(dailyBalance([])).toEqual([{ day: 1, balance: 0 }]);
  });

  it("sanitizeLayout keeps known unique widget ids and rejects non-arrays", () => {
    expect(sanitizeLayout(["ai", "bogus", "ai", 3, "goals"])).toEqual(["ai", "goals"]);
    expect(sanitizeLayout("nope")).toBeNull();
    expect(sanitizeLayout([])).toEqual([]);
  });
});
