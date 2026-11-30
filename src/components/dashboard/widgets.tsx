import { useState, type ComponentType } from "react";
import { Link } from "@tanstack/react-router";
import { Area, AreaChart } from "recharts";
import { ArrowUpRight, ChevronRight, Sparkles } from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import {
  categoryTotals, dailyBalance, detectAnomalies, fmt, forecastNextMonth, monthLabel, percentChange,
  savingsRate, shiftMonth, summarize, topAlert, type Transaction,
} from "@/lib/finance-store";
import { goalProgress, type Goal } from "@/lib/planning";
import { cn } from "@/lib/utils";
import { Delta, EmptyNote, ExpandButton, Gauge, IconTile, WidgetCard } from "./primitives";

/** Everything a widget may read. Transactions are already filtered to the selected month. */
export type WidgetCtx = {
  month: string;
  txs: Transaction[];
  prevTxs: Transaction[];
  allTxs: Transaction[];
  monthlyBudget: number;
  goals: Goal[];
  onEditBudget: () => void;
};
export type WidgetProps = { ctx: WidgetCtx; onExpand?: (() => void) | undefined; expanded?: boolean };

/* ---------- AI Insights ---------- */

export type Insight = { title: string; body: string };

export function buildInsights({ txs, allTxs, month, monthlyBudget }: WidgetCtx): Insight[] {
  const anomalies = detectAnomalies(txs, monthlyBudget);
  const top = topAlert(txs, monthlyBudget);
  const out: Insight[] = [];
  if (anomalies.length === 0 || top.title !== "Spending looks healthy") out.push(top);
  for (const a of anomalies) out.push({ title: a.title, body: a.detail });
  const f = forecastNextMonth(allTxs, month);
  if (f) {
    out.push({
      title: `Expect about ${fmt(f.total)} next month`,
      body: `Based on your average of the last ${f.basisMonths} month${f.basisMonths > 1 ? "s" : ""}, mostly ${f.byCategory[0]?.category ?? "spending"}.`,
    });
  }
  return out.filter((x, i, a) => a.findIndex((y) => y.title === x.title) === i);
}

export function AiInsightsWidget({ ctx, onExpand, expanded }: WidgetProps) {
  const insights = buildInsights(ctx);
  const [i, setI] = useState(0);
  const at = Math.min(i, insights.length - 1);
  const shown = expanded ? insights : insights.slice(at, at + 1);
  return (
    <section aria-label="AI Insights" className="ai-card relative flex h-full min-h-[200px] flex-col rounded-2xl p-4 text-white transition-transform hover:-translate-y-0.5">
      <header className="mb-3 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium">
          <Sparkles className="size-3.5" aria-hidden /> AI Insights
        </span>
        {onExpand && <ExpandButton label="AI Insights" onClick={onExpand} className="text-white/80 hover:bg-white/15 hover:text-white" />}
      </header>
      <div className="flex-1 space-y-3">
        {shown.map((x) => (
          <div key={x.title}>
            <h3 className="text-lg font-semibold leading-snug">{x.title}</h3>
            <p className="mt-1 text-[13px] text-white/80">{x.body}</p>
          </div>
        ))}
      </div>
      <footer className="mt-4 flex items-center justify-between">
        {!expanded && insights.length > 1 ? (
          <div className="flex gap-1.5" role="tablist" aria-label="Insight pages">
            {insights.map((x, n) => (
              <button key={x.title} role="tab" aria-selected={n === at} aria-label={`Insight ${n + 1} of ${insights.length}`} onClick={() => setI(n)}
                className={cn("h-1.5 rounded-full transition-all", n === at ? "w-5 bg-white" : "w-1.5 bg-white/40 hover:bg-white/70")} />
            ))}
          </div>
        ) : <span />}
        <Link to="/insights" aria-label="Open AI Insights" className="grid size-8 place-items-center rounded-full bg-white/15 transition-colors hover:bg-white/25">
          <ArrowUpRight className="size-4" />
        </Link>
      </footer>
    </section>
  );
}

/* ---------- Balance Overview ---------- */

const balanceConfig = { balance: { label: "Balance", color: "var(--chart-1)" } } satisfies ChartConfig;

export function BalanceWidget({ ctx, onExpand, expanded }: WidgetProps) {
  const { balance } = summarize(ctx.txs);
  const change = percentChange(balance, summarize(ctx.prevTxs).balance);
  const data = dailyBalance(ctx.txs);
  const categories = new Set(ctx.txs.map((t) => t.category)).size;
  return (
    <WidgetCard title="Balance Overview" onExpand={onExpand}>
      <p className="text-3xl font-semibold tracking-tight">{fmt(balance)}</p>
      <Delta value={change} />
      <dl className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
        <div className="rounded-lg bg-secondary px-2.5 py-1.5"><dt className="text-muted-foreground">Transactions</dt><dd className="text-sm font-semibold">{ctx.txs.length}</dd></div>
        <div className="rounded-lg bg-secondary px-2.5 py-1.5"><dt className="text-muted-foreground">Categories</dt><dd className="text-sm font-semibold">{categories}</dd></div>
      </dl>
      {ctx.txs.length === 0 ? <EmptyNote>No activity in this month.</EmptyNote> : (
        <ChartContainer config={balanceConfig} className={cn("mt-3 w-full", expanded ? "h-56" : "h-20")}>
          <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="balance-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-balance)" stopOpacity={0.45} />
                <stop offset="100%" stopColor="var(--color-balance)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => `Day ${p?.[0]?.payload?.day ?? ""}`} />} />
            <Area dataKey="balance" type="monotone" stroke="var(--color-balance)" strokeWidth={2} fill="url(#balance-fill)" isAnimationActive={false} />
          </AreaChart>
        </ChartContainer>
      )}
    </WidgetCard>
  );
}

/* ---------- Earnings ---------- */

export function EarningsWidget({ ctx, onExpand }: WidgetProps) {
  const { income, expenses } = summarize(ctx.txs);
  const change = percentChange(income, summarize(ctx.prevTxs).income);
  const kept = Math.max(0, savingsRate(income, expenses));
  return (
    <WidgetCard title="Earnings" onExpand={onExpand}>
      <p className="text-3xl font-semibold tracking-tight">{fmt(income)}</p>
      <Delta value={change} />
      <div className="mt-4 flex-1">
        {income === 0 ? <EmptyNote>No income logged this month.</EmptyNote> : <Gauge value={kept} label="Income kept" caption="of income kept" />}
      </div>
      <ul className="mt-3 flex justify-center gap-4 text-[11px] text-muted-foreground">
        <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-chart-1" /> Kept {fmt(Math.max(0, income - expenses))}</li>
        <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-secondary ring-1 ring-border" /> Spent {fmt(expenses)}</li>
      </ul>
    </WidgetCard>
  );
}

/* ---------- Transactions ---------- */

const shortDate = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

export function TransactionsWidget({ ctx, onExpand, expanded }: WidgetProps) {
  const rows = [...ctx.txs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, expanded ? 30 : 6);
  return (
    <WidgetCard title="Transactions" onExpand={onExpand}>
      {rows.length === 0 ? <EmptyNote>Nothing logged this month yet.</EmptyNote> : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="pb-2 font-medium">Transaction</th>
                <th scope="col" className="hidden pb-2 font-medium sm:table-cell">Category</th>
                <th scope="col" className="hidden pb-2 font-medium sm:table-cell">Date</th>
                <th scope="col" className="pb-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((t) => (
                <tr key={t.id} className="transition-colors hover:bg-secondary/50">
                  <td className="py-2 pr-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <IconTile category={t.category} />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{t.description}</p>
                        <p className="text-[11px] text-muted-foreground sm:hidden">{t.category} · {shortDate(t.date)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden py-2 pr-2 text-muted-foreground sm:table-cell">{t.category}</td>
                  <td className="hidden py-2 pr-2 text-muted-foreground sm:table-cell">{shortDate(t.date)}</td>
                  <td className={cn("py-2 text-right font-semibold tabular-nums", t.type === "income" ? "text-income" : "text-foreground")}>
                    {t.type === "income" ? "+" : "−"}{fmt(t.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Link to="/transactions" className="mt-auto flex items-center justify-end gap-1 pt-3 text-[12px] font-medium text-chart-2 hover:underline">
        View all <ChevronRight className="size-3.5" />
      </Link>
    </WidgetCard>
  );
}

/* ---------- Spending ---------- */

export function SpendingWidget({ ctx, onExpand, expanded }: WidgetProps) {
  const { expenses } = summarize(ctx.txs);
  const change = percentChange(expenses, summarize(ctx.prevTxs).expenses);
  const cats = categoryTotals(ctx.txs).slice(0, expanded ? 12 : 5);
  return (
    <WidgetCard title="Spending" onExpand={onExpand}>
      <p className="text-3xl font-semibold tracking-tight">{fmt(expenses)}</p>
      <Delta value={change} kind="expense" />
      {cats.length === 0 ? <EmptyNote>No expenses this month.</EmptyNote> : (
        <ul className="mt-4 space-y-3">
          {cats.map((c) => (
            <li key={c.category} className="flex items-center gap-2.5">
              <IconTile category={c.category} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2 text-[13px]">
                  <span className="truncate font-medium">{c.category}</span>
                  <span className="tabular-nums text-muted-foreground">{fmt(c.total)}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-secondary">
                  <div className="h-1.5 rounded-full bg-gradient-to-r from-chart-3 to-chart-1" style={{ width: `${Math.max(3, (c.total / expenses) * 100)}%` }} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  );
}

/* ---------- Extra widgets (addable) ---------- */

export function BudgetWidget({ ctx, onExpand }: WidgetProps) {
  const { expenses } = summarize(ctx.txs);
  const pct = Math.min(100, (expenses / ctx.monthlyBudget) * 100);
  const tone = expenses > ctx.monthlyBudget ? "bg-expense" : expenses >= ctx.monthlyBudget * 0.8 ? "bg-chart-5" : "bg-chart-1";
  return (
    <WidgetCard title="Monthly Budget" onExpand={onExpand}>
      <p className="text-3xl font-semibold tracking-tight">{fmt(expenses)}</p>
      <p className="text-[11px] text-muted-foreground">of {fmt(ctx.monthlyBudget)} budget</p>
      <div className="mt-4 h-2 rounded-full bg-secondary" role="progressbar" aria-label="Budget used" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <div className={cn("h-2 rounded-full", tone)} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-[13px] text-muted-foreground">
        {expenses <= ctx.monthlyBudget ? `${fmt(ctx.monthlyBudget - expenses)} left this month` : `${fmt(expenses - ctx.monthlyBudget)} over budget`}
      </p>
      <button onClick={ctx.onEditBudget} className="mt-auto self-start pt-3 text-[12px] font-medium text-chart-2 hover:underline">Edit budget</button>
    </WidgetCard>
  );
}

export function GoalsWidget({ ctx, onExpand, expanded }: WidgetProps) {
  const goals = ctx.goals.slice(0, expanded ? 12 : 3);
  return (
    <WidgetCard title="Savings Goals" onExpand={onExpand}>
      {goals.length === 0 ? (
        <EmptyNote>No goals yet. <Link to="/goals" className="text-chart-2 underline">Create one</Link></EmptyNote>
      ) : (
        <ul className="space-y-3">
          {goals.map((g) => {
            const p = goalProgress(g);
            return (
              <li key={g.id}>
                <div className="flex items-baseline justify-between gap-2 text-[13px]">
                  <span className="truncate font-medium">{g.name}</span>
                  <span className="tabular-nums text-muted-foreground">{p.pct}%</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-secondary">
                  <div className={cn("h-1.5 rounded-full", p.status === "done" ? "bg-income" : "bg-chart-1")} style={{ width: `${p.pct}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">{fmt(g.saved)} of {fmt(g.target)}</p>
              </li>
            );
          })}
        </ul>
      )}
    </WidgetCard>
  );
}

export function ForecastWidget({ ctx, onExpand }: WidgetProps) {
  const f = forecastNextMonth(ctx.allTxs, ctx.month);
  return (
    <WidgetCard title="Next Month Forecast" onExpand={onExpand}>
      {!f ? <EmptyNote>Forecasts appear after a full month of expenses.</EmptyNote> : (
        <>
          <p className="text-3xl font-semibold tracking-tight">{fmt(f.total)}</p>
          <p className="text-[11px] text-muted-foreground">expected in {monthLabel(shiftMonth(ctx.month, 1), { month: "long" })}</p>
          <p className={cn("mt-2 text-[13px]", f.total > ctx.monthlyBudget ? "text-expense" : "text-income")}>
            {f.total > ctx.monthlyBudget ? `${fmt(f.total - ctx.monthlyBudget)} over` : `${fmt(ctx.monthlyBudget - f.total)} under`} your budget
          </p>
          <ul className="mt-3 space-y-1.5">
            {f.byCategory.slice(0, 3).map((c) => (
              <li key={c.category} className="flex justify-between text-[13px]"><span>{c.category}</span><span className="tabular-nums text-muted-foreground">{fmt(c.total)}</span></li>
            ))}
          </ul>
        </>
      )}
    </WidgetCard>
  );
}

/* ---------- Registry ---------- */

export type WidgetId = "ai" | "balance" | "earnings" | "transactions" | "spending" | "budget" | "goals" | "forecast";

export const WIDGETS: { id: WidgetId; title: string; description: string; span: string; Component: ComponentType<WidgetProps>; byDefault: boolean }[] = [
  { id: "ai", title: "AI Insights", description: "Short, rule-based insights about this month.", span: "md:col-span-6 lg:col-span-4", Component: AiInsightsWidget, byDefault: true },
  { id: "balance", title: "Balance Overview", description: "Net balance, change and a daily curve.", span: "md:col-span-6 lg:col-span-4", Component: BalanceWidget, byDefault: true },
  { id: "earnings", title: "Earnings", description: "Income and how much of it you kept.", span: "md:col-span-12 lg:col-span-4", Component: EarningsWidget, byDefault: true },
  { id: "transactions", title: "Transactions", description: "Your latest income and expenses.", span: "md:col-span-12 lg:col-span-8", Component: TransactionsWidget, byDefault: true },
  { id: "spending", title: "Spending", description: "Total spend and top categories.", span: "md:col-span-12 lg:col-span-4", Component: SpendingWidget, byDefault: true },
  { id: "budget", title: "Monthly Budget", description: "Progress against your overall monthly budget.", span: "md:col-span-6 lg:col-span-4", Component: BudgetWidget, byDefault: false },
  { id: "goals", title: "Savings Goals", description: "Progress on your savings goals.", span: "md:col-span-6 lg:col-span-4", Component: GoalsWidget, byDefault: false },
  { id: "forecast", title: "Next Month Forecast", description: "Predicted spending from recent months.", span: "md:col-span-6 lg:col-span-4", Component: ForecastWidget, byDefault: false },
];
export const DEFAULT_WIDGETS: WidgetId[] = WIDGETS.filter((w) => w.byDefault).map((w) => w.id);
