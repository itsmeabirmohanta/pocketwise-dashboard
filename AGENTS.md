<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Finance data lives in a React context (src/lib/finance-store.tsx) seeded with demo data; why: demo mode with no sign-in for now, swap for Cloud tables when accounts arrive.
- Quick-add dialog is mounted once in AppShell and opened via store `setQuickAddOpen`; why: one global entry point from any page.
- Transactions filters (q, type, category) live in URL search params, all optional; why: shareable/back-button friendly and plain links need no search.
- AI saving suggestions run server-side in src/lib/insights.functions.ts via @lovable.dev/ai-gateway (Responses, json_schema); trends and anomaly rules stay client-side pure functions in finance-store; why: AI key stays on server, rules are instant and testable.
- Category budgets live in finance-store (categoryBudgets); alert thresholds come from budgetStatus (warning >=80%, over >100%); why: one rule shared by Budgets page and tests.
