## Project rules
- Finance data lives in a React context (src/lib/finance-store.tsx) seeded with demo data; why: demo mode with no sign-in for now, swap for Cloud tables when accounts arrive.
- Quick-add dialog is mounted once in AppShell and opened via store `setQuickAddOpen`; why: one global entry point from any page.
- Transactions filters (q, type, category) live in URL search params, all optional; why: shareable/back-button friendly and plain links need no search.
- AI saving suggestions run server-side in src/lib/insights.functions.ts via the Anthropic Messages API (ANTHROPIC_API_KEY env var); trends and anomaly rules stay client-side pure functions in finance-store; why: AI key stays on server, rules are instant and testable.
- Category budgets live in finance-store (categoryBudgets); alert thresholds come from budgetStatus (warning >=80%, over >100%); why: one rule shared by Budgets page and tests.
