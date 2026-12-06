import { useState } from "react";
import { AlertTriangle, Play, Plus, Trash2 } from "lucide-react";
import { SUPPORTED_CURRENCIES, formatCurrency, formatShortDate } from "@smart-expense/ui";

export default function BudgetsView({
  baseCurrency,
  budgets,
  categories,
  recurringRules,
  onCreateBudget,
  onDeleteBudget,
  onCreateRecurring,
  onToggleRecurring,
  onRunDueRecurring,
}) {
  const [budgetForm, setBudgetForm] = useState({
    categoryId: "",
    period: "monthly",
    amount: "",
    currency: baseCurrency || "INR",
    startOn: new Date().toISOString().slice(0, 10),
  });

  const [ruleForm, setRuleForm] = useState({
    description: "",
    amount: "",
    currency: baseCurrency || "INR",
    pattern: "monthly:1",
    categoryId: "",
    nextRun: new Date().toISOString().slice(0, 10),
  });

  async function handleBudgetSubmit(e) {
    e.preventDefault();
    const amount = Number(budgetForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) return;
    await onCreateBudget({
      ...budgetForm,
      categoryId: budgetForm.categoryId || null,
      amount,
    });
    setBudgetForm((f) => ({ ...f, amount: "", categoryId: "" }));
  }

  async function handleRuleSubmit(e) {
    e.preventDefault();
    const amount = Number(ruleForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) return;
    await onCreateRecurring({
      ...ruleForm,
      amount,
      categoryId: ruleForm.categoryId || null,
      type: "EXPENSE",
    });
    setRuleForm((f) => ({ ...f, description: "", amount: "" }));
  }

  const expenseCategories = categories.filter((c) => c.type === "EXPENSE");

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleBudgetSubmit} className="card space-y-3">
          <h3 className="text-base font-semibold text-slate-900">Create Budget</h3>
          <select
            className="input"
            value={budgetForm.categoryId}
            onChange={(e) => setBudgetForm((f) => ({ ...f, categoryId: e.target.value }))}
          >
            <option value="">Overall Spend</option>
            {expenseCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <select
              className="input"
              value={budgetForm.period}
              onChange={(e) => setBudgetForm((f) => ({ ...f, period: e.target.value }))}
            >
              <option value="monthly">Monthly</option>
              <option value="weekly">Weekly</option>
            </select>
            <select
              className="input"
              value={budgetForm.currency}
              onChange={(e) => setBudgetForm((f) => ({ ...f, currency: e.target.value }))}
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
            type="number"
            step="0.01"
            placeholder="Budget limit"
            value={budgetForm.amount}
            onChange={(e) => setBudgetForm((f) => ({ ...f, amount: e.target.value }))}
            required
          />

          <input
            className="input"
            type="date"
            value={budgetForm.startOn}
            onChange={(e) => setBudgetForm((f) => ({ ...f, startOn: e.target.value }))}
            required
          />

          <button className="btn w-full" type="submit">
            <Plus className="h-4 w-4" />
            Save Budget
          </button>
        </form>

        <div className="card lg:col-span-2">
          <h3 className="mb-3 text-base font-semibold text-slate-900">Active Budgets</h3>
          {budgets.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No budgets configured yet.</p>
          ) : (
            <div className="space-y-4">
              {budgets.map((b) => {
                const width = Math.min(100, b.burnPercent || 0);
                const barColor =
                  b.burnPercent >= 100
                    ? "bg-rose-600"
                    : b.burnPercent >= 80
                    ? "bg-amber-500"
                    : "bg-blue-600";

                return (
                  <div key={b.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {b.category?.name || "Overall"}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs capitalize text-slate-600">
                          {b.period}
                        </span>
                        {b.overThreshold && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                            <AlertTriangle className="h-3 w-3" />
                            {b.burnPercent}% burn
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteBudget(b.id)}
                        className="text-slate-400 hover:text-red-600"
                        aria-label="Delete budget"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full transition-all ${barColor}`} style={{ width: `${width}%` }} />
                    </div>
                    <div className="mt-1.5 flex justify-between text-xs text-slate-600">
                      <span>Spent: {formatCurrency(b.spentBase, baseCurrency)}</span>
                      <span>Limit: {formatCurrency(b.limitBase, baseCurrency)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleRuleSubmit} className="card space-y-3">
          <h3 className="text-base font-semibold text-slate-900">Add Recurring Expense</h3>
          <input
            className="input"
            placeholder="Description (e.g., Netflix, Rent)"
            value={ruleForm.description}
            onChange={(e) => setRuleForm((f) => ({ ...f, description: e.target.value }))}
            required
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              className="input"
              type="number"
              step="0.01"
              placeholder="Amount"
              value={ruleForm.amount}
              onChange={(e) => setRuleForm((f) => ({ ...f, amount: e.target.value }))}
              required
            />
            <select
              className="input"
              value={ruleForm.currency}
              onChange={(e) => setRuleForm((f) => ({ ...f, currency: e.target.value }))}
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              className="input"
              value={ruleForm.pattern}
              onChange={(e) => setRuleForm((f) => ({ ...f, pattern: e.target.value }))}
            >
              <option value="monthly:1">Monthly</option>
              <option value="weekly:1">Weekly</option>
              <option value="daily">Daily</option>
            </select>
            <input
              className="input"
              type="date"
              value={ruleForm.nextRun}
              onChange={(e) => setRuleForm((f) => ({ ...f, nextRun: e.target.value }))}
              required
            />
          </div>
          <select
            className="input"
            value={ruleForm.categoryId}
            onChange={(e) => setRuleForm((f) => ({ ...f, categoryId: e.target.value }))}
          >
            <option value="">Select category (optional)</option>
            {expenseCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button className="btn w-full" type="submit">
            <Plus className="h-4 w-4" />
            Save Recurring Rule
          </button>
        </form>

        <div className="card lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">Recurring Rules</h3>
            <button type="button" onClick={onRunDueRecurring} className="btn-secondary">
              <Play className="h-3.5 w-3.5" />
              Run Due Now
            </button>
          </div>
          {recurringRules.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No recurring rules scheduled.</p>
          ) : (
            <div className="space-y-2">
              {recurringRules.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-sm"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{r.description || "Recurring"}</div>
                    <div className="text-xs text-slate-500">
                      {formatCurrency(r.amount, r.currency)} • {r.pattern} • Next:{" "}
                      {formatShortDate(r.nextRun)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleRecurring(r.id, !r.active)}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      r.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {r.active ? "Active" : "Paused"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
