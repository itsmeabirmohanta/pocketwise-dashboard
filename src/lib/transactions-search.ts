import type { TxType } from "./finance-store";

export type TxSearch = { q?: string; type?: TxType; category?: string };

/**
 * Parses the /transactions URL. Only non-default filters are kept, so a plain /transactions
 * link stays plain: returning defaults here makes the router rewrite the URL to
 * ?q=&type=all&category=all on every visit.
 */
export function parseTransactionsSearch(s: Record<string, unknown>): TxSearch {
  const out: TxSearch = {};
  if (typeof s["q"] === "string" && s["q"] !== "") out.q = s["q"];
  if (s["type"] === "income" || s["type"] === "expense") out.type = s["type"];
  if (typeof s["category"] === "string" && s["category"] !== "" && s["category"] !== "all") out.category = s["category"];
  return out;
}

/** The inverse: merge a change into the current filters, dropping any that are back at default. */
export function nextTransactionsSearch(
  prev: TxSearch,
  patch: { q?: string; type?: "all" | TxType; category?: string },
): TxSearch {
  const q = patch.q ?? prev.q ?? "";
  const type = patch.type ?? prev.type ?? "all";
  const category = patch.category ?? prev.category ?? "all";
  return parseTransactionsSearch({ q, type, category });
}
