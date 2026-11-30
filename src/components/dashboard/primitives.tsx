import type { ReactNode } from "react";
import {
  Briefcase, CircleEllipsis, Clapperboard, Gift, GraduationCap, HeartPulse, Laptop, Maximize2,
  Plane, Receipt, ShoppingBag, Utensils, Wallet, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/** Icon for a transaction category; unknown categories fall back to a neutral glyph. */
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Food: Utensils, Travel: Plane, Shopping: ShoppingBag, Education: GraduationCap, Bills: Receipt,
  Entertainment: Clapperboard, Health: HeartPulse, Salary: Briefcase, Freelance: Laptop,
  Allowance: Wallet, Gift, Other: CircleEllipsis,
};
export const categoryIcon = (category: string): LucideIcon => CATEGORY_ICONS[category] ?? CircleEllipsis;

/** Rounded square holding a category icon, used in lists across widgets. */
export function IconTile({ category, className }: { category: string; className?: string }) {
  const Icon = categoryIcon(category);
  return (
    <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg bg-secondary text-chart-2", className)}>
      <Icon className="size-4" aria-hidden />
    </span>
  );
}

/** The one card shell every dashboard widget uses, so spacing, borders and hover stay consistent. */
export function WidgetCard({
  title, icon, onExpand, className, children,
}: { title: string; icon?: ReactNode; onExpand?: (() => void) | undefined; className?: string; children: ReactNode }) {
  return (
    <section
      aria-label={title}
      className={cn("flex h-full flex-col rounded-2xl bg-card p-4 shadow-card transition-colors hover:bg-popover", className)}
    >
      <header className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold">{icon}{title}</h2>
        {onExpand && <ExpandButton label={title} onClick={onExpand} />}
      </header>
      {children}
    </section>
  );
}

export function ExpandButton({ label, onClick, className }: { label: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Expand ${label}`}
      className={cn("grid size-7 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring", className)}
    >
      <Maximize2 className="size-3.5" />
    </button>
  );
}

/** Signed percent with an up/down tone; "expense" flips the colours because lower spend is good. */
export function Delta({ value, kind = "money", suffix = "vs last month" }: { value: number | null; kind?: "money" | "expense"; suffix?: string }) {
  if (value === null) return <span className="text-[11px] text-muted-foreground">No earlier month to compare</span>;
  const good = kind === "expense" ? value <= 0 : value >= 0;
  return (
    <span className="text-[11px] text-muted-foreground">
      <span className={cn("font-medium", good ? "text-income" : "text-expense")}>{value >= 0 ? "+" : ""}{value.toFixed(1)}%</span> {suffix}
    </span>
  );
}

/** Semi-circular progress gauge. `value` is 0-100; the arc is blue to cyan on a dark track. */
export function Gauge({ value, label, caption }: { value: number; label: string; caption: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="relative mx-auto w-full max-w-[220px]" role="img" aria-label={`${label}: ${Math.round(pct)}%`}>
      <svg viewBox="0 0 140 80" className="w-full overflow-visible">
        <defs>
          <linearGradient id="gauge-fill" x1="0" x2="1">
            <stop offset="0%" stopColor="var(--chart-3)" />
            <stop offset="100%" stopColor="var(--chart-2)" />
          </linearGradient>
        </defs>
        <path d="M 10 70 A 60 60 0 0 1 130 70" pathLength={100} fill="none" stroke="var(--secondary)" strokeWidth="10" strokeLinecap="round" />
        {pct > 0 && (
          <path d="M 10 70 A 60 60 0 0 1 130 70" pathLength={100} fill="none" stroke="url(#gauge-fill)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${pct} 100`} />
        )}
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <p className="text-2xl font-semibold leading-none">{Math.round(pct)}%</p>
        <p className="mt-1 text-[11px] text-muted-foreground">{caption}</p>
      </div>
    </div>
  );
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="my-auto py-6 text-center text-[13px] text-muted-foreground">{children}</p>;
}
