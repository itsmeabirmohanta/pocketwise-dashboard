import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, useFinance, type TxType } from "@/lib/finance-store";

const today = () => new Date().toISOString().slice(0, 10);

export function QuickAddDialog() {
  const { quickAddOpen, setQuickAddOpen, addTransaction } = useFinance();
  const [type, setType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState(today());
  const [description, setDescription] = useState("");
  const cats = type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const reset = () => { setAmount(""); setCategory(""); setDate(today()); setDescription(""); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(amount);
    if (!n || n <= 0) { toast.error("Enter an amount above zero"); return; }
    if (!category) { toast.error("Pick a category"); return; }
    addTransaction({ type, amount: n, category, date, description: description.trim() || category });
    toast.success(`${type === "expense" ? "Expense" : "Income"} added`);
    reset();
    setQuickAddOpen(false);
  };

  return (
    <Dialog open={quickAddOpen} onOpenChange={setQuickAddOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-semibold text-2xl">Quick add</DialogTitle>
          <DialogDescription>Log money in or out in seconds.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <ToggleGroup type="single" value={type} onValueChange={(v) => { if (v) { setType(v as TxType); setCategory(""); } }} className="grid w-full grid-cols-2" variant="outline">
            <ToggleGroupItem value="expense" className="data-[state=on]:bg-expense data-[state=on]:text-primary-foreground">Expense</ToggleGroupItem>
            <ToggleGroupItem value="income" className="data-[state=on]:bg-income data-[state=on]:text-primary-foreground">Income</ToggleGroupItem>
          </ToggleGroup>
          <div className="space-y-1.5">
            <Label htmlFor="qa-amount">Amount</Label>
            <Input id="qa-amount" inputMode="decimal" type="number" step="0.01" min="0" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} className="font-semibold text-2xl h-12" autoFocus />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="qa-category">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="qa-category" className="w-full"><SelectValue placeholder="Choose" /></SelectTrigger>
                <SelectContent>{cats.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qa-date">Date</Label>
              <Input id="qa-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="qa-desc">Description</Label>
            <Textarea id="qa-desc" rows={2} placeholder="What was it for?" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <Button type="submit" className="w-full h-11">Save {type}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
