# Pocketwise Dashboard (Ledgerly)

AI expense manager: dashboard, global quick-add, transactions, category budgets, AI insights and reports.

## Stack
TanStack Start + React 19, Tailwind v4, shadcn/ui, Recharts, Vitest.

## Development
```sh
npm install
npm run dev
npm test
```

## AI suggestions
`src/lib/insights.functions.ts` calls the Anthropic Messages API server-side. Set `ANTHROPIC_API_KEY` in a local `.env` (never commit it). Without it, the Insights page shows a friendly "unavailable" message and the rest of the app works.
