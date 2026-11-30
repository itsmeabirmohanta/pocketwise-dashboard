import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/AppShell";

export const Route = createFileRoute("/budgets")({
  head: () => ({
    meta: [
      { title: "Budgets — Ledgerly" },
      { name: "description", content: "Set monthly limits per category and track them." },
      { property: "og:title", content: "Budgets — Ledgerly" },
      { property: "og:description", content: "Set monthly limits per category and track them." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="Budgets" subtitle="Set monthly limits per category and track them." />
      <div className="mx-5 md:mx-10 rounded-xl border border-dashed p-10 text-center text-muted-foreground">Coming next.</div>
    </div>
  );
}
