import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, Plus, TrendingUp } from "lucide-react";
import { SUPPORTED_CURRENCIES, formatCurrency, formatShortDate } from "@smart-expense/ui";

export default function DashboardView({
  baseCurrency,
  kpi,
  transactions,
  categories,
  onAddTransaction,
}) {
  const [form, setForm] = useState({
    amount: "",
    currency: baseCurrency || "INR",
    type: "EXPENSE",
    date: new Date().toISOString().slice(0, 10),
    description: "",
    categoryId: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const num = Number(form.amount);
    if (!Number.isFinite(num) || num <= 0) {
      setError("Enter a valid positive amount");
      return;
    }

    setSubmitting(true);
    try {
      await onAddTransaction({
        amount: num,
        currency: form.currency,
        type: form.type,
        date: form.date,
        description: form.description || undefined,
        categoryId: form.categoryId || undefined,
        source: "manual",
      });
      setForm((f) => ({ ...f, amount: "", description: "", categoryId: "" }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Month Income</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-700">
            {formatCurrency(kpi.monthIncome, baseCurrency)}
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Month Spend</span>
            <ArrowDownRight className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-700">
            {formatCurrency(kpi.monthSpend, baseCurrency)}
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Net Cashflow</span>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </div>
          <div className={`mt-2 text-2xl font-bold ${kpi.net >= 0 ? "text-slate-900" : "text-rose-700"}`}>
            {formatCurrency(kpi.net, baseCurrency)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleSubmit} className="card space-y-3">
          <h3 className="text-base font-semibold text-slate-900">Add Transaction</h3>
          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, type: "EXPENSE", categoryId: "" }))}
              className={`rounded-lg border py-1.5 text-xs font-medium ${
                form.type === "EXPENSE"
                  ? "border-rose-300 bg-rose-50 text-rose-700"
                  : "border-slate-200 text-slate-600"
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, type: "INCOME", categoryId: "" }))}
              className={`rounded-lg border py-1.5 text-xs font-medium ${
                form.type === "INCOME"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 text-slate-600"
              }`}
            >
              Income
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <input
              className="input col-span-2"
              type="number"
              step="0.01"
              placeholder="Amount"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              required
            />
            <select
              className="input"
              value={form.currency}
              onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <input
            className="input"
            placeholder="Description (e.g., Swiggy Lunch, Uber)"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />

          <select
            className="input"
            value={form.categoryId}
            onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
          >
            <option value="">Auto-categorize from description</option>
            {categories
              .filter((c) => c.type === form.type)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>

          <input
            className="input"
            type="date"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            required
          />

          <button className="btn w-full" type="submit" disabled={submitting}>
            <Plus className="h-4 w-4" />
            {submitting ? "Saving..." : "Save Transaction"}
          </button>
        </form>

        <div className="card lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">Recent Transactions</h3>
            <span className="text-xs text-slate-500">Showing latest {transactions.length}</span>
          </div>

          {transactions.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No transactions yet. Add one on the left or import a CSV statement.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Description</th>
                    <th className="py-2 pr-3">Category</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.slice(0, 10).map((t) => (
                    <tr key={t.id} className="border-b border-slate-100 last:border-0">
                      <td className="py-2.5 pr-3 text-xs text-slate-500">
                        {formatShortDate(t.date)}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-800">
                        {t.description || "-"}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                          {t.category?.name || "Uncategorized"}
                        </span>
                      </td>
                      <td
                        className={`py-2.5 text-right font-semibold ${
                          t.type === "INCOME" ? "text-emerald-700" : "text-slate-900"
                        }`}
                      >
                        {t.type === "INCOME" ? "+" : "-"}
                        {formatCurrency(t.amount, t.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
