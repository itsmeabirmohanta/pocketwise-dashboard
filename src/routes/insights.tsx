import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/AppShell";

export const Route = createFileRoute("/insights")({
  head: () => ({
    meta: [
      { title: "AI Insights — Ledgerly" },
      { name: "description", content: "Spending analysis, predictions and saving tips." },
      { property: "og:title", content: "AI Insights — Ledgerly" },
      { property: "og:description", content: "Spending analysis, predictions and saving tips." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="AI Insights" subtitle="Spending analysis, predictions and saving tips." />
      <div className="mx-5 md:mx-10 rounded-xl border border-dashed p-10 text-center text-muted-foreground">Coming next.</div>
    </div>
  );
}
