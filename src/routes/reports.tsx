import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/AppShell";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reports — Ledgerly" },
      { name: "description", content: "Monthly and yearly charts of your money." },
      { property: "og:title", content: "Reports — Ledgerly" },
      { property: "og:description", content: "Monthly and yearly charts of your money." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="Reports" subtitle="Monthly and yearly charts of your money." />
      <div className="mx-5 md:mx-10 rounded-xl border border-dashed p-10 text-center text-muted-foreground">Coming next.</div>
    </div>
  );
}
