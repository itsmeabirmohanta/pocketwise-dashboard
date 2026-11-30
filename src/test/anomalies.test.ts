import { describe, expect, it } from "vitest";
import { detectAnomalies, type Transaction } from "@/lib/finance-store";

const e = (id: string, amount: number, description: string, category = "Food"): Transaction => ({ id, type: "expense", amount, category, date: "2026-11-10", description });

describe("detectAnomalies", () => {
  it("flags an expense over twice the category average", () => {
    const r = detectAnomalies([e("1", 10, "a"), e("2", 12, "b"), e("3", 50, "c")], 10000);
    expect(r.some((a) => a.id === "big-3")).toBe(true);
  });
  it("flags 3+ repeat spends with the same description", () => {
    const r = detectAnomalies([e("1", 5, "Coffee", "Other"), e("2", 5, "coffee", "Other"), e("3", 5, "Coffee", "Other")], 10000);
    expect(r.some((a) => a.title === "Frequent: Coffee")).toBe(true);
  });
  it("flags budget past 80% and over 100% as high", () => {
    expect(detectAnomalies([e("1", 85, "x")], 100).find((a) => a.id === "budget")?.severity).toBe("medium");
    expect(detectAnomalies([e("1", 120, "x")], 100).find((a) => a.id === "budget")?.severity).toBe("high");
  });
});
