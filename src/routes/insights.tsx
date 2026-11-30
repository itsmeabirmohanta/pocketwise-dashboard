import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Sparkles, TrendingUp, TrendingDown, Loader2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { categoryTotals, detectAnomalies, fmt, forecastNextMonth, monthLabel, shiftMonth, weeklyExpenses, useFinance } from "@/lib/finance-store";
import { getAiInsights } from "@/lib/insights.functions";

export const Route = createFileRoute("/insights")({
  head: () => ({
    meta: [
      { title: "AI Insights — Ledgerly" },
      { name: "description", content: "Spending trends, unusual-activity alerts and AI saving suggestions." },
      { property: "og:title", content: "AI Insights — Ledgerly" },
      { property: "og:description", content: "Spending trends, unusual-activity alerts and AI saving suggestions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InsightsPage,
});

const chartConfig = { total: { label: "Spent", color: "var(--chart-1)" } } satisfies ChartConfig;

function InsightsPage() {
  const { transactions: allTransactions, month, monthTransactions: transactions, monthlyBudget, currency } = useFinance();
  const forecast = forecastNextMonth(allTransactions, month);
  const weeks = weeklyExpenses(transactions);
  const cats = categoryTotals(transactions);
  const anomalies = detectAnomalies(transactions, monthlyBudget);
  const totalSpent = cats.reduce((s, c) => s + c.total, 0);
  const active = weeks.filter((w) => w.total > 0);
  const last = active.at(-1)?.total ?? 0;
  const prev = active.at(-2)?.total ?? 0;
  const change = prev ? ((last - prev) / prev) * 100 : 0;
  const dayOfMonth = Math.max(...transactions.map((t) => Number(t.date.slice(8, 10))), 1);
  const projected = (totalSpent / dayOfMonth) * 30;

  const fetchTips = useServerFn(getAiInsights);
  const ai = useMutation({
    mutationFn: () => fetchTips({ data: { transactions: transactions.map(({ id: _id, ...t }) => t), monthlyBudget, currency } }),
  });

  return (
    <div className="pb-10">
      <PageHeader title="AI Insights" subtitle="Patterns, warnings and ways to save" />
      <div className="grid gap-5 xl:grid-cols-3 [&>*]:min-w-0">
        <Stat label="Latest week vs previous" value={`${change >= 0 ? "+" : ""}${change.toFixed(0)}%`}
          icon={change >= 0 ? TrendingUp : TrendingDown} tone={change >= 0 ? "text-expense" : "text-income"} />
        <Stat label="Projected month spend" value={fmt(projected)} icon={TrendingUp}
          tone={projected > monthlyBudget ? "text-expense" : "text-income"} note={`Budget ${fmt(monthlyBudget)}`} />
        <Stat label="Top category" value={cats[0]?.category ?? "—"} icon={Sparkles} tone="text-foreground"
          note={cats[0] ? `${fmt(cats[0].total)} · ${Math.round((cats[0].total / totalSpent) * 100)}% of spending` : ""} />

        <section className="xl:col-span-2 rounded-2xl bg-card shadow-card p-6">
          <h2 className="font-semibold text-xl">Spending trend</h2>
          <p className="text-sm text-muted-foreground">Expenses by week this month</p>
          <ChartContainer config={chartConfig} className="mt-4 h-64 w-full">
            <BarChart data={weeks}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="week" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={50} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar isAnimationActive={false} dataKey="total" fill="var(--color-total)" radius={6} />
            </BarChart>
          </ChartContainer>
        </section>

        <section className="rounded-2xl bg-card shadow-card p-6">
          <h2 className="font-semibold text-xl">By category</h2>
          <ul className="mt-4 space-y-3">
            {cats.map((c) => (
              <li key={c.category}>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] text-sm"><span className="truncate">{c.category}</span><span>{fmt(c.total)}</span></div>
                <div className="mt-1 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${(c.total / totalSpent) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>

        <section className="xl:col-span-3 rounded-2xl bg-card shadow-card p-6">
          <h2 className="font-semibold text-xl flex items-center gap-2"><TrendingUp className="size-5 text-chart-2" /> Spending forecast</h2>
          {!forecast ? <p className="text-muted-foreground mt-3">Not enough history yet. Forecasts appear after a full month of expenses.</p> : (
            <div className="mt-3 grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <div>
                <p className="text-sm text-muted-foreground">Expected in {monthLabel(shiftMonth(month, 1), { month: "long" })}</p>
                <p className={`text-3xl font-semibold mt-1 ${forecast.total > monthlyBudget ? "text-expense" : "text-income"}`}>{fmt(forecast.total)}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {forecast.total > monthlyBudget ? `${fmt(forecast.total - monthlyBudget)} over` : `${fmt(monthlyBudget - forecast.total)} under`} your {fmt(monthlyBudget)} budget · average of the last {forecast.basisMonths} month{forecast.basisMonths > 1 ? "s" : ""}
                </p>
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {forecast.byCategory.slice(0, 6).map((c) => (
                  <li key={c.category} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-xl bg-muted px-4 py-2.5 text-sm">
                    <span className="truncate">{c.category}</span><span className="font-medium">{fmt(c.total)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="xl:col-span-3 rounded-2xl bg-card shadow-card p-6">
          <h2 className="font-semibold text-xl flex items-center gap-2"><AlertTriangle className="size-5 text-expense" /> Unusual activity</h2>
          {anomalies.length === 0 ? <p className="text-muted-foreground mt-3">Nothing unusual this month.</p> : (
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {anomalies.map((a) => (
                <li key={a.id} className={`rounded-xl border-l-4 bg-muted/50 p-4 ${a.severity === "high" ? "border-l-expense" : "border-l-chart-5"}`}>
                  <p className="font-medium">{a.title}</p>
                  <p className="text-sm text-muted-foreground mt-1">{a.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="xl:col-span-3 rounded-2xl ai-card text-white p-6">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
            <div className="min-w-0">
              <h2 className="font-semibold text-2xl flex items-center gap-2"><Sparkles className="size-5" /> Actionable suggestions</h2>
              <p className="text-sm opacity-80">AI reads your transactions and suggests concrete ways to save.</p>
            </div>
            <Button onClick={() => ai.mutate()} disabled={ai.isPending} className="bg-white text-[oklch(0.3_0.15_270)] hover:bg-white/90">
              {ai.isPending ? <><Loader2 className="size-4 animate-spin" /> Analyzing</> : ai.data ? "Refresh" : "Get suggestions"}
            </Button>
          </div>
          {ai.data?.error && <p className="mt-4 text-sm">{ai.data.error}</p>}
          {ai.isError && <p className="mt-4 text-sm">Something went wrong. Please try again.</p>}
          {ai.data && ai.data.tips.length > 0 && (
            <ul className="mt-5 grid gap-3 md:grid-cols-2">
              {ai.data.tips.map((t) => (
                <li key={t.title} className="rounded-xl bg-background/70 text-foreground p-4">
                  <p className="font-medium">{t.title}</p>
                  <p className="text-sm text-muted-foreground mt-1">{t.detail}</p>
                  {t.estimatedMonthlySaving > 0 && <p className="text-sm text-income font-medium mt-2">Save ~{fmt(t.estimatedMonthlySaving)}/month</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, icon: Icon, tone, note }: { label: string; value: string; icon: typeof TrendingUp; tone: string; note?: string }) {
  return (
    <div className="rounded-2xl bg-card shadow-card p-6">
      <p className="text-sm text-muted-foreground flex items-center gap-1.5"><Icon className={`size-4 ${tone}`} />{label}</p>
      <p className={`font-semibold text-3xl mt-2 ${tone}`}>{value}</p>
      {note && <p className="text-xs text-muted-foreground mt-1">{note}</p>}
    </div>
  );
}
