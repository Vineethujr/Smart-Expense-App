import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { formatCurrency, formatShortDate } from "@smart-expense/ui";

export default function TransactionsView({
  baseCurrency,
  transactions,
  total,
  page,
  size,
  categories,
  onPageChange,
  onFilterChange,
  onDeleteTransaction,
  onAddCategory,
}) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [newCat, setNewCat] = useState({ name: "", type: "EXPENSE" });

  const totalPages = Math.max(1, Math.ceil(total / size));

  function applyFilters(nextSearch, nextType) {
    setSearch(nextSearch);
    setTypeFilter(nextType);
    onFilterChange({ search: nextSearch, type: nextType });
  }

  async function handleCreateCategory(e) {
    e.preventDefault();
    if (!newCat.name.trim()) return;
    await onAddCategory({ name: newCat.name.trim(), type: newCat.type });
    setNewCat({ name: "", type: "EXPENSE" });
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-base font-semibold text-slate-900">All Transactions ({total})</h3>
          <div className="flex flex-wrap gap-2">
            <input
              className="input sm:w-56"
              placeholder="Search description..."
              value={search}
              onChange={(e) => applyFilters(e.target.value, typeFilter)}
            />
            <select
              className="input sm:w-36"
              value={typeFilter}
              onChange={(e) => applyFilters(search, e.target.value)}
            >
              <option value="">All types</option>
              <option value="EXPENSE">Expenses</option>
              <option value="INCOME">Income</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Description</th>
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 pr-3">Source</th>
                <th className="py-2 pr-3 text-right">Original</th>
                <th className="py-2 pr-3 text-right">Base ({baseCurrency})</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id} className="border-b border-slate-100 last:border-0">
                  <td className="py-2.5 pr-3 text-xs text-slate-500">{formatShortDate(t.date)}</td>
                  <td className="py-2.5 pr-3 font-medium text-slate-800">{t.description || "-"}</td>
                  <td className="py-2.5 pr-3">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                      {t.category?.name || "Uncategorized"}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-xs uppercase text-slate-500">{t.source}</td>
                  <td className="py-2.5 pr-3 text-right text-slate-600">
                    {formatCurrency(t.amount, t.currency)}
                  </td>
                  <td
                    className={`py-2.5 pr-3 text-right font-semibold ${
                      t.type === "INCOME" ? "text-emerald-700" : "text-slate-900"
                    }`}
                  >
                    {t.type === "INCOME" ? "+" : "-"}
                    {formatCurrency(t.amountBase, baseCurrency)}
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteTransaction(t.id)}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      aria-label={`Delete ${t.description || "transaction"}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                    No matching transactions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn-secondary"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="mb-3 text-base font-semibold text-slate-900">Categories</h3>
        <form onSubmit={handleCreateCategory} className="mb-4 flex flex-wrap gap-2">
          <input
            className="input sm:w-56"
            placeholder="New category name"
            value={newCat.name}
            onChange={(e) => setNewCat((c) => ({ ...c, name: e.target.value }))}
          />
          <select
            className="input sm:w-36"
            value={newCat.type}
            onChange={(e) => setNewCat((c) => ({ ...c, type: e.target.value }))}
          >
            <option value="EXPENSE">Expense</option>
            <option value="INCOME">Income</option>
          </select>
          <button type="submit" className="btn">
            <Plus className="h-4 w-4" />
            Add Category
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <span
              key={c.id}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                c.type === "INCOME"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {c.name} ({c.type})
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
