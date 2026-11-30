import { describe, expect, it } from "vitest";
import { lastMonths, monthlySeries, savingsRate, shiftMonth, transactionsToCsv, type Transaction } from "@/lib/finance-store";

const t = (id: string, type: "income" | "expense", amount: number, date: string): Transaction => ({ id, type, amount, category: "Food", date, description: 'Say "hi"' });

describe("report helpers", () => {
  it("shifts months across year boundaries", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-11", 2)).toBe("2027-01");
  });
  it("lists the last n months oldest first", () => {
    expect(lastMonths("2026-02", 3)).toEqual(["2025-12", "2026-01", "2026-02"]);
  });
  it("builds a monthly series including empty months", () => {
    const s = monthlySeries([t("1", "income", 100, "2026-01-05"), t("2", "expense", 40, "2026-01-09")], ["2026-01", "2026-02"]);
    expect(s[0]).toMatchObject({ income: 100, expenses: 40, savings: 60 });
    expect(s[1]).toMatchObject({ income: 0, expenses: 0, savings: 0 });
  });
  it("computes savings rate and guards zero income", () => {
    expect(savingsRate(200, 50)).toBe(75);
    expect(savingsRate(0, 50)).toBe(0);
  });
  it("escapes quotes in CSV", () => {
    expect(transactionsToCsv([t("1", "expense", 5, "2026-01-01")])).toContain('"Say ""hi"""');
  });
});

import { forecastNextMonth } from "@/lib/finance-store";
describe("forecastNextMonth", () => {
  it("averages completed months per category and ignores the current month", () => {
    const f = forecastNextMonth(
      [t("1", "expense", 100, "2026-09-03"), t("2", "expense", 200, "2026-10-03"), t("3", "expense", 999, "2026-11-03")],
      "2026-11",
    );
    expect(f).toMatchObject({ total: 150, basisMonths: 2 });
  });
  it("returns null with no history", () => {
    expect(forecastNextMonth([t("1", "expense", 9, "2026-11-01")], "2026-11")).toBeNull();
  });
});
