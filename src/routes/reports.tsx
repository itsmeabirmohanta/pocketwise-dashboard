import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { Download, TrendingDown, TrendingUp, PiggyBank, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { PageHeader } from "@/components/AppShell";
import {
  categoryTotals,
  fmt,
  fmtWhole,
  lastMonths,
  monthLabel,
  monthlySeries,
  savingsRate,
  summarize,
  transactionsToCsv,
  useFinance,
} from "@/lib/finance-store";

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

const flowConfig = {
  income: { label: "Income", color: "var(--chart-4)" },
  expenses: { label: "Expenses", color: "var(--chart-1)" },
} satisfies ChartConfig;
const savingsConfig = { savings: { label: "Saved", color: "var(--chart-2)" } } satisfies ChartConfig;

type Range = "monthly" | "yearly";

function Page() {
  const { transactions, month } = useFinance();
  const [range, setRange] = useState<Range>("monthly");

  const year = month.slice(0, 4);
  // Monthly view: the last 6 months. Yearly view: January to December of the current year.
  const months = useMemo(
    () => (range === "monthly" ? lastMonths(month, 6) : Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`)),
    [range, month, year],
  );
  const series = useMemo(() => monthlySeries(transactions, months), [transactions, months]);
  const inRange = useMemo(() => transactions.filter((t) => months.some((m) => t.date.startsWith(m))), [transactions, months]);

  const { income, expenses } = summarize(inRange);
  const saved = income - expenses;
  const rate = savingsRate(income, expenses);
  const cats = categoryTotals(inRange);
  const topSpend = cats[0]?.total ?? 0;
  const monthsWithData = series.filter((s) => s.income > 0 || s.expenses > 0).length || 1;
  const avgSpend = expenses / monthsWithData;

  const cur = series.find((s) => s.month === month);
  const prevKey = lastMonths(month, 2)[0];
  const prev = prevKey ? monthlySeries(transactions, [prevKey])[0] : undefined;
  const spendChange = cur && prev && prev.expenses > 0 ? ((cur.expenses - prev.expenses) / prev.expenses) * 100 : null;

  const periodLabel = range === "monthly" ? "Last 6 months" : `Year ${year}`;
  const noData = inRange.length === 0;

  function exportCsv() {
    const blob = new Blob([transactionsToCsv(inRange)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ledgerly-${range}-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="pb-10">
      <PageHeader
        title="Reports"
        subtitle={periodLabel}
        action={
          <div className="flex items-center gap-2">
            <Tabs value={range} onValueChange={(v) => setRange(v as Range)}>
              <TabsList>
                <TabsTrigger value="monthly">Monthly</TabsTrigger>
                <TabsTrigger value="yearly">Yearly</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button variant="outline" onClick={exportCsv} disabled={noData} aria-label="Export CSV">
              <Download className="size-4" /> <span className="hidden sm:inline">Export CSV</span>
            </Button>
          </div>
        }
      />

      {noData ? (
        <div className="mx-5 md:mx-8 rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          No transactions in this period yet. Add some with the + button.
        </div>
      ) : (
        <div className="px-5 md:px-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Stat icon={Wallet} label="Income" value={fmt(income)} tone="text-income" />
          <Stat icon={TrendingDown} label="Expenses" value={fmt(expenses)} tone="text-expense"
            note={range === "monthly" && spendChange !== null ? `${spendChange >= 0 ? "+" : ""}${spendChange.toFixed(0)}% vs last month` : `${fmt(avgSpend)} / month avg`} />
          <Stat icon={PiggyBank} label="Saved" value={fmt(saved)} tone={saved >= 0 ? "text-income" : "text-expense"} note={`${rate}% savings rate`} />
          <Stat icon={TrendingUp} label="Biggest category" value={cats[0]?.category ?? "—"} tone="text-foreground" note={cats[0] ? fmt(topSpend) : ""} />

          <section className="sm:col-span-2 lg:col-span-4 rounded-2xl bg-card shadow-card p-6">
            <h2 className="font-semibold text-xl">Income vs expenses</h2>
            <p className="text-sm text-muted-foreground">{periodLabel}, by month</p>
            <ChartContainer config={flowConfig} className="mt-4 h-72 w-full">
              <BarChart data={series}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={fmtWhole} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar isAnimationActive={false} dataKey="income" fill="var(--color-income)" radius={6} />
                <Bar isAnimationActive={false} dataKey="expenses" fill="var(--color-expenses)" radius={6} />
              </BarChart>
            </ChartContainer>
          </section>

          <section className="sm:col-span-2 rounded-2xl bg-card shadow-card p-6">
            <h2 className="font-semibold text-xl">Savings trend</h2>
            <p className="text-sm text-muted-foreground">Income minus expenses each month</p>
            <ChartContainer config={savingsConfig} className="mt-4 h-60 w-full">
              <LineChart data={series}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={fmtWhole} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line isAnimationActive={false} dataKey="savings" type="monotone" stroke="var(--color-savings)" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ChartContainer>
          </section>

          <section className="sm:col-span-2 rounded-2xl bg-card shadow-card p-6">
            <h2 className="font-semibold text-xl">Spending by category</h2>
            <p className="text-sm text-muted-foreground">{periodLabel}</p>
            {cats.length === 0 ? (
              <p className="mt-4 text-muted-foreground">No expenses in this period.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {cats.map((c) => (
                  <li key={c.category}>
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2 text-sm">
                      <span className="font-medium truncate">{c.category}</span>
                      <span className="text-muted-foreground">{fmt(c.total)} · {Math.round((c.total / expenses) * 100)}%</span>
                    </div>
                    <Progress value={(c.total / topSpend) * 100} className="mt-1.5 h-2" aria-label={`${c.category} share of spending`} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          {range === "yearly" && (
            <p className="sm:col-span-2 lg:col-span-4 text-xs text-muted-foreground">
              Months after {monthLabel(month, { month: "long" })} have no data yet, so they show as zero.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value, tone, note }: { icon: typeof Wallet; label: string; value: string; tone: string; note?: string }) {
  return (
    <div className="rounded-2xl bg-card shadow-card p-5">
      <p className="text-xs text-muted-foreground flex items-center gap-1.5"><Icon className={`size-4 ${tone}`} /> {label}</p>
      <p className={`mt-2 text-2xl font-semibold truncate ${tone}`}>{value}</p>
      {note && <p className="text-xs text-muted-foreground mt-1">{note}</p>}
    </div>
  );
}
