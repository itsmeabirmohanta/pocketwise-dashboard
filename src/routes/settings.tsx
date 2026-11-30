import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { useFinance } from "@/lib/finance-store";
import { CURRENCIES, isCurrency } from "@/lib/planning";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Ledgerly" },
      { name: "description", content: "Profile, currency and data options." },
      { property: "og:title", content: "Settings — Ledgerly" },
      { property: "og:description", content: "Profile, currency and data options." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user, signOut } = useAuth();
  const { currency, setCurrency, resetDemo, clearAll } = useFinance();
  return (
    <div className="pb-10">
      <PageHeader title="Settings" subtitle="Profile, currency and your data" />
      <div className="px-5 md:px-8 max-w-2xl space-y-5">
        <section className="rounded-2xl bg-card shadow-card p-6">
          <h2 className="font-semibold text-xl">Profile</h2>
          <p className="mt-2 font-medium">{user?.name}</p>
          <p className="text-sm text-muted-foreground">{user?.email}</p>
          <Button variant="outline" className="mt-4" onClick={signOut}>Sign out</Button>
        </section>
        <section className="rounded-2xl bg-card shadow-card p-6 space-y-2">
          <Label htmlFor="currency" className="font-semibold text-xl">Currency</Label>
          <Select value={currency} onValueChange={(v) => isCurrency(v) && setCurrency(v)}>
            <SelectTrigger id="currency" className="w-full sm:w-60"><SelectValue /></SelectTrigger>
            <SelectContent>{CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
          <p className="text-sm text-muted-foreground">Only changes how amounts are shown; nothing is converted.</p>
        </section>
        <section className="rounded-2xl bg-card shadow-card p-6">
          <h2 className="font-semibold text-xl">Your data</h2>
          <p className="text-sm text-muted-foreground mt-1">Stored in this browser only, separately for each account.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => { if (window.confirm("Replace everything with the demo data?")) { resetDemo(); toast.success("Demo data restored"); } }}>Restore demo data</Button>
            <Button variant="outline" onClick={() => { if (window.confirm("Delete all transactions, goals and recurring rules? Budgets are kept.")) { clearAll(); toast.success("All data cleared"); } }}>Start fresh</Button>
          </div>
        </section>
      </div>
    </div>
  );
}
