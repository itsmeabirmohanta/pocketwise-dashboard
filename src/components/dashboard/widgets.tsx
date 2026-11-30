import { useState, type ComponentType } from "react";
import { Link } from "@tanstack/react-router";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import { ArrowUpRight, ChevronRight, Sparkles } from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import {
  avgDailySpend, budgetStatus, categoryTotals, dailyBalance, dailySpending, detectAnomalies, fmt, fmtWhole,
  forecastNextMonth, largestExpense, lastMonths, monthLabel, monthlySeries, percentChange, savingsRate,
  shiftMonth, summarize, topAlert, type Transaction,
} from "@/lib/finance-store";
import { goalProgress, upcomingRecurring, type Goal, type RecurringRule } from "@/lib/planning";
import { cn } from "@/lib/utils";
import { Delta, EmptyNote, ExpandButton, Gauge, IconTile, WidgetCard } from "./primitives";

/** Everything a widget may read. Transactions are already filtered to the selected month. */
export type WidgetCtx = {
  month: string;
  txs: Transaction[];
  prevTxs: Transaction[];
  allTxs: Transaction[];
  monthlyBudget: number;
  categoryBudgets: Record<string, number>;
  goals: Goal[];
  recurring: RecurringRule[];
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
            <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => `Day ${p?.[0]?.payload?.day ?? ""}`} />} />
            <Area dataKey="balance" type="monotone" stroke="var(--color-balance)" strokeWidth={2} fill="var(--color-balance)" fillOpacity={0.14} isAnimationActive={false} />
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
                  <div className="h-1.5 rounded-full bg-chart-1" style={{ width: `${Math.max(3, (c.total / expenses) * 100)}%` }} />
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

/* ---------- Key metrics ---------- */

export function MetricsWidget({ ctx, onExpand }: WidgetProps) {
  const { income, expenses } = summarize(ctx.txs);
  const big = largestExpense(ctx.txs);
  const left = ctx.monthlyBudget - expenses;
  const rate = savingsRate(income, expenses);
  const items: { label: string; value: string; note: string; tone?: string | undefined }[] = [
    { label: "Savings rate", value: income > 0 ? `${rate}%` : "—", note: income > 0 ? `${fmt(income - expenses)} kept` : "No income yet", tone: income > 0 && rate < 0 ? "text-expense" : undefined },
    { label: "Average daily spend", value: fmt(avgDailySpend(expenses, ctx.month)), note: "per day this month" },
    { label: "Largest expense", value: big ? fmt(big.amount) : "—", note: big ? big.description : "No expenses yet" },
    { label: "Budget left", value: fmt(Math.max(0, left)), note: left < 0 ? `${fmt(-left)} over budget` : `of ${fmt(ctx.monthlyBudget)}`, tone: left < 0 ? "text-expense" : undefined },
  ];
  return (
    <WidgetCard title="Key metrics" onExpand={onExpand}>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4 md:gap-x-0 md:divide-x">
        {items.map((m) => (
          <div key={m.label} className="min-w-0 md:px-6 md:first:pl-0 md:last:pr-0">
            <dt className="text-xs text-muted-foreground">{m.label}</dt>
            <dd className={cn("mt-1 text-2xl font-semibold tracking-tight tabular-nums", m.tone)}>{m.value}</dd>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{m.note}</p>
          </div>
        ))}
      </dl>
    </WidgetCard>
  );
}

/* ---------- Cash flow (last 6 months) ---------- */

const flowConfig = {
  income: { label: "Income", color: "var(--chart-4)" },
  expenses: { label: "Expenses", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function CashFlowWidget({ ctx, onExpand, expanded }: WidgetProps) {
  const data = monthlySeries(ctx.allTxs, lastMonths(ctx.month, 6));
  const empty = data.every((d) => d.income === 0 && d.expenses === 0);
  return (
    <WidgetCard title="Cash flow, last 6 months" onExpand={onExpand}>
      {empty ? <EmptyNote>No activity in the last 6 months.</EmptyNote> : (
        <>
          <ChartContainer config={flowConfig} className={cn("w-full", expanded ? "h-72" : "h-48")}>
            <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent formatter={(v, name) => <span>{flowConfig[name as keyof typeof flowConfig]?.label ?? name}: {fmtWhole(Number(v))}</span>} />} />
              <Bar dataKey="income" fill="var(--color-income)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="expenses" fill="var(--color-expenses)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ChartContainer>
          <ul className="mt-3 flex gap-4 text-xs text-muted-foreground">
            <li className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-chart-4" /> Income</li>
            <li className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-chart-1" /> Expenses</li>
          </ul>
        </>
      )}
    </WidgetCard>
  );
}

/* ---------- Budget health (per-category limits) ---------- */

const statusBar = { ok: "bg-chart-1", warning: "bg-chart-5", over: "bg-expense" } as const;

export function BudgetHealthWidget({ ctx, onExpand, expanded }: WidgetProps) {
  const spent = Object.fromEntries(categoryTotals(ctx.txs).map((c) => [c.category, c.total]));
  const rows = Object.entries(ctx.categoryBudgets)
    .map(([category, limit]) => ({ category, limit, spent: spent[category] ?? 0 }))
    .map((r) => ({ ...r, status: budgetStatus(r.spent, r.limit), pct: r.spent / r.limit }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, expanded ? 12 : 5);
  const flagged = rows.filter((r) => r.status !== "ok").length;
  return (
    <WidgetCard title="Budget health" onExpand={onExpand}>
      {rows.length === 0 ? (
        <EmptyNote>No category budgets yet. <Link to="/budgets" className="text-chart-2 underline">Set some</Link></EmptyNote>
      ) : (
        <>
          <p className="mb-3 text-xs text-muted-foreground">{flagged === 0 ? "Every category is within its limit." : `${flagged} categor${flagged === 1 ? "y needs" : "ies need"} attention.`}</p>
          <ul className="space-y-3">
            {rows.map((r) => (
              <li key={r.category}>
                <div className="flex items-baseline justify-between gap-2 text-[13px]">
                  <span className="truncate">{r.category}</span>
                  <span className={cn("tabular-nums", r.status === "over" ? "text-expense" : "text-muted-foreground")}>{fmt(r.spent)} / {fmt(r.limit)}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-secondary" role="progressbar" aria-label={`${r.category} budget used`} aria-valuenow={Math.round(Math.min(100, r.pct * 100))} aria-valuemin={0} aria-valuemax={100}>
                  <div className={cn("h-1.5 rounded-full", statusBar[r.status])} style={{ width: `${Math.min(100, r.pct * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <Link to="/budgets" className="mt-auto pt-4 text-[12px] font-medium text-chart-2 hover:underline">Manage budgets</Link>
    </WidgetCard>
  );
}

/* ---------- Upcoming recurring ---------- */

export function UpcomingWidget({ ctx, onExpand, expanded }: WidgetProps) {
  const items = upcomingRecurring(ctx.recurring, new Date(), expanded ? 12 : 5);
  return (
    <WidgetCard title="Upcoming" onExpand={onExpand}>
      {items.length === 0 ? (
        <EmptyNote>No recurring items. <Link to="/goals" className="text-chart-2 underline">Add one</Link></EmptyNote>
      ) : (
        <ul className="divide-y">
          {items.map(({ rule, date, daysUntil }) => (
            <li key={rule.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
              <div className="min-w-0">
                <p className="truncate font-medium">{rule.description}</p>
                <p className="text-xs text-muted-foreground">{daysUntil === 1 ? "Tomorrow" : `In ${daysUntil} days`} · {shortDate(date)}</p>
              </div>
              <span className={cn("tabular-nums", rule.type === "income" && "text-income")}>{rule.type === "income" ? "+" : "−"}{fmt(rule.amount)}</span>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  );
}

/* ---------- Top expenses ---------- */

export function TopExpensesWidget({ ctx, onExpand, expanded }: WidgetProps) {
  const rows = ctx.txs.filter((t) => t.type === "expense").sort((a, b) => b.amount - a.amount).slice(0, expanded ? 15 : 5);
  return (
    <WidgetCard title="Top expenses" onExpand={onExpand}>
      {rows.length === 0 ? <EmptyNote>No expenses this month.</EmptyNote> : (
        <ol className="divide-y">
          {rows.map((t, i) => (
            <li key={t.id} className="flex items-center gap-3 py-2.5 text-[13px]">
              <span className="w-4 text-xs tabular-nums text-muted-foreground">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{t.description}</p>
                <p className="text-xs text-muted-foreground">{t.category} · {shortDate(t.date)}</p>
              </div>
              <span className="tabular-nums">{fmt(t.amount)}</span>
            </li>
          ))}
        </ol>
      )}
    </WidgetCard>
  );
}

/* ---------- Daily spending ---------- */

const dailyConfig = { total: { label: "Spent", color: "var(--chart-1)" } } satisfies ChartConfig;

export function DailySpendingWidget({ ctx, onExpand, expanded }: WidgetProps) {
  const data = dailySpending(ctx.txs, ctx.month);
  const peak = data.reduce((m, d) => (d.total > m.total ? d : m), data[0] ?? { day: 1, total: 0 });
  return (
    <WidgetCard title="Daily spending" onExpand={onExpand}>
      {peak.total === 0 ? <EmptyNote>No expenses this month.</EmptyNote> : (
        <>
          <p className="mb-3 text-xs text-muted-foreground">Highest day: {shortDate(`${ctx.month}-${String(peak.day).padStart(2, "0")}`)} at {fmt(peak.total)}</p>
          <ChartContainer config={dailyConfig} className={cn("w-full", expanded ? "h-64" : "h-36")}>
            <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              <XAxis dataKey="day" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={16} />
              <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => `Day ${p?.[0]?.payload?.day ?? ""}`} />} />
              <Bar dataKey="total" fill="var(--color-total)" radius={[2, 2, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ChartContainer>
        </>
      )}
    </WidgetCard>
  );
}

/* ---------- Registry ---------- */

export type WidgetId =
  | "ai" | "balance" | "earnings" | "metrics" | "transactions" | "spending" | "cashflow" | "budgetHealth"
  | "upcoming" | "topExpenses" | "daily" | "budget" | "goals" | "forecast";

const THIRD = "md:col-span-6 xl:col-span-4";

export const WIDGETS: { id: WidgetId; title: string; description: string; span: string; Component: ComponentType<WidgetProps>; byDefault: boolean }[] = [
  { id: "ai", title: "AI Insights", description: "Short, rule-based insights about this month.", span: THIRD, Component: AiInsightsWidget, byDefault: true },
  { id: "balance", title: "Balance Overview", description: "Net balance, change and a daily curve.", span: THIRD, Component: BalanceWidget, byDefault: true },
  { id: "earnings", title: "Earnings", description: "Income and how much of it you kept.", span: "md:col-span-12 xl:col-span-4", Component: EarningsWidget, byDefault: true },
  { id: "metrics", title: "Key metrics", description: "Savings rate, daily average, largest expense and budget left.", span: "md:col-span-12", Component: MetricsWidget, byDefault: true },
  { id: "transactions", title: "Transactions", description: "Your latest income and expenses.", span: "md:col-span-12 xl:col-span-8", Component: TransactionsWidget, byDefault: true },
  { id: "spending", title: "Spending", description: "Total spend and top categories.", span: "md:col-span-12 xl:col-span-4", Component: SpendingWidget, byDefault: true },
  { id: "cashflow", title: "Cash flow", description: "Income against expenses for the last 6 months.", span: "md:col-span-12 xl:col-span-8", Component: CashFlowWidget, byDefault: true },
  { id: "budgetHealth", title: "Budget health", description: "How close each category is to its limit.", span: "md:col-span-12 xl:col-span-4", Component: BudgetHealthWidget, byDefault: true },
  { id: "upcoming", title: "Upcoming", description: "Recurring income and bills due soon.", span: THIRD, Component: UpcomingWidget, byDefault: false },
  { id: "topExpenses", title: "Top expenses", description: "Your biggest expenses this month.", span: THIRD, Component: TopExpensesWidget, byDefault: false },
  { id: "daily", title: "Daily spending", description: "What you spent on each day of the month.", span: "md:col-span-12 xl:col-span-4", Component: DailySpendingWidget, byDefault: false },
  { id: "budget", title: "Monthly Budget", description: "Progress against your overall monthly budget.", span: THIRD, Component: BudgetWidget, byDefault: false },
  { id: "goals", title: "Savings Goals", description: "Progress on your savings goals.", span: THIRD, Component: GoalsWidget, byDefault: false },
  { id: "forecast", title: "Next Month Forecast", description: "Predicted spending from recent months.", span: THIRD, Component: ForecastWidget, byDefault: false },
];
export const DEFAULT_WIDGETS: WidgetId[] = WIDGETS.filter((w) => w.byDefault).map((w) => w.id);
