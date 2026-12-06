import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "./lib/api";
import AuthView from "./components/AuthView";
import Layout from "./components/Layout";
import DashboardView from "./components/DashboardView";
import TransactionsView from "./components/TransactionsView";
import BudgetsView from "./components/BudgetsView";
import ReportsView from "./components/ReportsView";
import ImportView from "./components/ImportView";

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("t") || "");
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard");

  const [kpi, setKpi] = useState({ monthIncome: 0, monthSpend: 0, net: 0 });
  const [txnsData, setTxnsData] = useState({ items: [], total: 0, page: 1, size: 20 });
  const [filters, setFilters] = useState({ search: "", type: "" });
  const [categories, setCategories] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [recurringRules, setRecurringRules] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [cashflow, setCashflow] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [budgetBurn, setBudgetBurn] = useState([]);
  const [loadError, setLoadError] = useState("");

  const api = useCallback(
    (path, opts = {}) => apiRequest(path, { ...opts, token }),
    [token]
  );

  const loadAll = useCallback(
    async (pageOverride, filterOverride) => {
      if (!token) return;
      const page = pageOverride ?? txnsData.page;
      const activeFilters = filterOverride ?? filters;
      const params = new URLSearchParams({
        page: String(page),
        size: String(txnsData.size),
      });
      if (activeFilters.search) params.set("search", activeFilters.search);
      if (activeFilters.type) params.set("type", activeFilters.type);

      try {
        setLoadError("");
        const [me, summary, txns, cats, buds, rules, notifs, cf, catRep, budRep] =
          await Promise.all([
            api("/auth/me"),
            api("/reports/summary?period=monthly"),
            api(`/transactions?${params.toString()}`),
            api("/categories"),
            api("/budgets"),
            api("/recurring"),
            api("/notifications"),
            api("/reports/cashflow?months=6"),
            api("/reports/categories"),
            api("/reports/budgets"),
          ]);

        setUser(me);
        setKpi(summary);
        setTxnsData(txns);
        setCategories(cats);
        setBudgets(buds);
        setRecurringRules(rules);
        setNotifications(notifs);
        setCashflow(cf);
        setCategoryData(catRep);
        setBudgetBurn(budRep);
      } catch (err) {
        if (err.status === 401 || err.status === 404 || /unauthorized|user not found/i.test(err.message)) {
          localStorage.removeItem("t");
          setToken("");
          setUser(null);
        } else {
          setLoadError(err.message || "Failed to load data from API");
        }
      }
    },
    [token, api, txnsData.page, txnsData.size, filters]
  );

  useEffect(() => {
    if (token) loadAll(1);
  }, [token]);

  function handleAuthSuccess(newToken, authedUser) {
    localStorage.setItem("t", newToken);
    setToken(newToken);
    setUser(authedUser);
  }

  function handleLogout() {
    localStorage.removeItem("t");
    setToken("");
    setUser(null);
  }

  if (!token) {
    return <AuthView api={api} onAuthSuccess={handleAuthSuccess} />;
  }

  const baseCurrency = user?.currency || "INR";

  return (
    <Layout
      user={user}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      notifications={notifications}
      onChangeCurrency={async (currency) => {
        const updated = await api("/auth/preferences", { method: "PATCH", body: { currency } });
        setUser(updated);
        loadAll();
      }}
      onMarkRead={async (id) => {
        await api(`/notifications/${id}/read`, { method: "PATCH" });
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      }}
      onLogout={handleLogout}
    >
      {loadError && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{loadError}</span>
          <button type="button" onClick={() => loadAll()} className="btn-secondary">
            Retry
          </button>
        </div>
      )}

      {activeTab === "dashboard" && (
        <DashboardView
          baseCurrency={baseCurrency}
          kpi={kpi}
          transactions={txnsData.items}
          categories={categories}
          onAddTransaction={async (payload) => {
            await api("/transactions", { method: "POST", body: payload });
            await loadAll(1);
          }}
        />
      )}

      {activeTab === "transactions" && (
        <TransactionsView
          baseCurrency={baseCurrency}
          transactions={txnsData.items}
          total={txnsData.total}
          page={txnsData.page}
          size={txnsData.size}
          categories={categories}
          onPageChange={(nextPage) => loadAll(nextPage)}
          onFilterChange={(nextFilters) => {
            setFilters(nextFilters);
            loadAll(1, nextFilters);
          }}
          onDeleteTransaction={async (id) => {
            await api(`/transactions/${id}`, { method: "DELETE" });
            await loadAll();
          }}
          onAddCategory={async (payload) => {
            await api("/categories", { method: "POST", body: payload });
            await loadAll();
          }}
        />
      )}

      {activeTab === "budgets" && (
        <BudgetsView
          baseCurrency={baseCurrency}
          budgets={budgets}
          categories={categories}
          recurringRules={recurringRules}
          onCreateBudget={async (payload) => {
            await api("/budgets", { method: "POST", body: payload });
            await loadAll();
          }}
          onDeleteBudget={async (id) => {
            await api(`/budgets/${id}`, { method: "DELETE" });
            await loadAll();
          }}
          onCreateRecurring={async (payload) => {
            await api("/recurring", { method: "POST", body: payload });
            await loadAll();
          }}
          onToggleRecurring={async (id, active) => {
            await api(`/recurring/${id}`, { method: "PATCH", body: { active } });
            await loadAll();
          }}
          onRunDueRecurring={async () => {
            await api("/recurring/run-due", { method: "POST" });
            await loadAll();
          }}
        />
      )}

      {activeTab === "reports" && (
        <ReportsView
          baseCurrency={baseCurrency}
          cashflow={cashflow}
          categoryData={categoryData}
          budgetBurn={budgetBurn}
        />
      )}

      {activeTab === "import" && <ImportView api={api} onImported={() => loadAll(1)} />}
    </Layout>
  );
}
