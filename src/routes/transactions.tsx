import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Search, Pencil, Trash2, Plus } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  EXPENSE_CATEGORIES, INCOME_CATEGORIES, filterTransactions, fmt, summarize, useFinance,
  type Transaction, type TxType,
} from "@/lib/finance-store";

type Search = { q: string; type: "all" | TxType; category: string };

export const Route = createFileRoute("/transactions")({
  validateSearch: (s: Record<string, unknown>): Partial<Search> => {
    const type = s["type"];
    return {
      q: typeof s["q"] === "string" ? s["q"] : "",
      type: type === "income" || type === "expense" ? type : "all",
      category: typeof s["category"] === "string" ? s["category"] : "all",
    };
  },
  head: () => ({
    meta: [
      { title: "Transactions — Ledgerly" },
      { name: "description", content: "Search, filter and edit every income and expense." },
      { property: "og:title", content: "Transactions — Ledgerly" },
      { property: "og:description", content: "Search, filter and edit every income and expense." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TransactionsPage,
});

const ALL_CATS = Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]));

function TransactionsPage() {
  const raw = Route.useSearch();
  const search: Search = { q: raw.q ?? "", type: raw.type ?? "all", category: raw.category ?? "all" };
  const navigate = Route.useNavigate();
  const { transactions, setQuickAddOpen, deleteTransaction } = useFinance();
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [toDelete, setToDelete] = useState<Transaction | null>(null);
  const list = filterTransactions(transactions, search);
  const totals = summarize(list);
  const set = (patch: Partial<Search>) => navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });

  return (
    <div className="pb-10">
      <PageHeader title="Transactions" subtitle={`${list.length} shown · ${fmt(totals.income)} in · ${fmt(totals.expenses)} out`}
        action={<Button onClick={() => setQuickAddOpen(true)} className="hidden md:inline-flex"><Plus className="size-4" /> Add</Button>} />
      <div className="px-5 md:px-10 space-y-4">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_160px_180px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input aria-label="Search transactions" placeholder="Search description or category" className="pl-9"
              value={search.q} onChange={(e) => set({ q: e.target.value })} />
          </div>
          <Select value={search.type} onValueChange={(v) => set({ type: v as Search["type"] })}>
            <SelectTrigger aria-label="Type" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="expense">Expenses</SelectItem>
              <SelectItem value="income">Income</SelectItem>
            </SelectContent>
          </Select>
          <Select value={search.category} onValueChange={(v) => set({ category: v })}>
            <SelectTrigger aria-label="Category" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {ALL_CATS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-3xl bg-card shadow-card">
          {list.length === 0 ? (
            <div className="p-10 text-center text-muted-foreground">
              No transactions match.{" "}
              <button className="underline" onClick={() => set({ q: "", type: "all", category: "all" })}>Clear filters</button>
            </div>
          ) : (
            <ul className="divide-y">
              {list.map((t) => (
                <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 px-5 py-3">
                  <button onClick={() => setSelected(t)} className="min-w-0 text-left">
                    <p className="font-medium truncate">{t.description}</p>
                    <p className="text-xs text-muted-foreground">{t.category} · {formatDate(t.date)}</p>
                  </button>
                  <p className={`font-semibold text-lg ${t.type === "income" ? "text-income" : "text-expense"}`}>
                    {t.type === "income" ? "+" : "−"}{fmt(t.amount)}
                  </p>
                  <div className="flex shrink-0">
                    <Button variant="ghost" size="icon" aria-label={`Edit ${t.description}`} onClick={() => setSelected(t)}><Pencil className="size-4" /></Button>
                    <Button variant="ghost" size="icon" aria-label={`Delete ${t.description}`} onClick={() => setToDelete(t)}><Trash2 className="size-4" /></Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <EditSheet tx={selected} onClose={() => setSelected(null)} onDelete={(t) => setToDelete(t)} />

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this transaction?</AlertDialogTitle>
            <AlertDialogDescription>{toDelete ? `${toDelete.description} · ${fmt(toDelete.amount)}` : ""}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              if (toDelete) { deleteTransaction(toDelete.id); toast.success("Transaction deleted"); }
              setToDelete(null); setSelected(null);
            }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function formatDate(d: string) {
  return new Date(d + "T00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function EditSheet({ tx, onClose, onDelete }: { tx: Transaction | null; onClose: () => void; onDelete: (t: Transaction) => void }) {
  return (
    <Sheet open={!!tx} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        {tx && <EditForm key={tx.id} tx={tx} onClose={onClose} onDelete={onDelete} />}
      </SheetContent>
    </Sheet>
  );
}

function EditForm({ tx, onClose, onDelete }: { tx: Transaction; onClose: () => void; onDelete: (t: Transaction) => void }) {
  const { updateTransaction } = useFinance();
  const [type, setType] = useState<TxType>(tx.type);
  const [amount, setAmount] = useState(String(tx.amount));
  const [category, setCategory] = useState(tx.category);
  const [date, setDate] = useState(tx.date);
  const [description, setDescription] = useState(tx.description);
  const cats = type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(amount);
    if (!n || n <= 0) { toast.error("Enter an amount above zero"); return; }
    if (!cats.includes(category)) { toast.error("Pick a category"); return; }
    updateTransaction({ id: tx.id, type, amount: n, category, date, description: description.trim() || category });
    toast.success("Transaction updated");
    onClose();
  };

  return (
    <>
      <SheetHeader>
        <SheetTitle className="font-semibold text-2xl">Transaction details</SheetTitle>
        <SheetDescription>Added for {formatDate(tx.date)}</SheetDescription>
      </SheetHeader>
      <form onSubmit={save} className="space-y-4 px-4 pb-6">
        <div className="space-y-1.5">
          <Label htmlFor="ed-type">Type</Label>
          <Select value={type} onValueChange={(v) => { setType(v as TxType); setCategory(""); }}>
            <SelectTrigger id="ed-type" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="expense">Expense</SelectItem><SelectItem value="income">Income</SelectItem></SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ed-amount">Amount</Label>
          <Input id="ed-amount" type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} className="font-semibold text-xl h-11" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ed-category">Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger id="ed-category" className="w-full"><SelectValue placeholder="Choose" /></SelectTrigger>
            <SelectContent>{cats.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ed-date">Date</Label>
          <Input id="ed-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ed-desc">Description</Label>
          <Textarea id="ed-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onDelete(tx)}><Trash2 className="size-4" /> Delete</Button>
          <Button type="submit">Save changes</Button>
        </div>
      </form>
    </>
  );
}
