import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/AppShell";

export const Route = createFileRoute("/transactions")({
  head: () => ({
    meta: [
      { title: "Transactions — Ledgerly" },
      { name: "description", content: "Every income and expense, searchable and editable." },
      { property: "og:title", content: "Transactions — Ledgerly" },
      { property: "og:description", content: "Every income and expense, searchable and editable." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="Transactions" subtitle="Every income and expense, searchable and editable." />
      <div className="mx-5 md:mx-10 rounded-xl border border-dashed p-10 text-center text-muted-foreground">Coming next.</div>
    </div>
  );
}
