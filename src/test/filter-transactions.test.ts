import { describe, expect, it } from "vitest";
import { filterTransactions, type Transaction } from "@/lib/finance-store";

const txs: Transaction[] = [
  { id: "1", type: "expense", amount: 10, category: "Food", date: "2026-11-01", description: "Lunch" },
  { id: "2", type: "income", amount: 99, category: "Salary", date: "2026-11-03", description: "Pay" },
  { id: "3", type: "expense", amount: 5, category: "Travel", date: "2026-11-02", description: "Bus" },
];

describe("filterTransactions", () => {
  it("matches search text in description", () => {
    expect(filterTransactions(txs, { q: "bus", type: "all", category: "all" }).map((t) => t.id)).toEqual(["3"]);
  });
  it("filters by type and sorts newest first", () => {
    expect(filterTransactions(txs, { q: "", type: "expense", category: "all" }).map((t) => t.id)).toEqual(["3", "1"]);
  });
  it("filters by category", () => {
    expect(filterTransactions(txs, { q: "", type: "all", category: "Salary" }).map((t) => t.id)).toEqual(["2"]);
  });
});
