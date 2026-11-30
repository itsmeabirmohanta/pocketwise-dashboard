import { describe, expect, it } from "vitest";
import { budgetStatus } from "@/lib/finance-store";

describe("budgetStatus", () => {
  it("is ok below 80%", () => expect(budgetStatus(79, 100)).toBe("ok"));
  it("warns from 80% up to the limit", () => {
    expect(budgetStatus(80, 100)).toBe("warning");
    expect(budgetStatus(100, 100)).toBe("warning");
  });
  it("is over above the limit", () => expect(budgetStatus(100.01, 100)).toBe("over"));
});
