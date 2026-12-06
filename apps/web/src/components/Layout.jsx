import { useState } from "react";
import {
  Bell,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  PieChart,
  PiggyBank,
  Upload,
  Wallet,
} from "lucide-react";
import { SUPPORTED_CURRENCIES } from "@smart-expense/ui";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "transactions", label: "Transactions", icon: ListOrdered },
  { id: "budgets", label: "Budgets & Recurring", icon: PiggyBank },
  { id: "reports", label: "Reports", icon: PieChart },
  { id: "import", label: "Import", icon: Upload },
];

export default function Layout({
  user,
  activeTab,
  onSelectTab,
  onChangeCurrency,
  notifications,
  onMarkRead,
  onLogout,
  children,
}) {
  const [showNotifs, setShowNotifs] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-slate-50 pb-16 md:flex md:pb-0">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-4 md:flex">
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">Smart Expense</div>
            <div className="text-xs text-slate-500">Personal Finance PWA</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                activeTab === id
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>

        <div className="border-t border-slate-200 pt-4">
          <div className="mb-3 px-2 text-xs text-slate-500">
            <div className="font-medium text-slate-800">{user?.name || user?.email}</div>
            <div className="truncate">{user?.email}</div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex-1">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur md:px-6">
          <div className="flex items-center gap-2 md:hidden">
            <Wallet className="h-5 w-5 text-blue-600" />
            <span className="font-bold text-slate-900">Smart Expense</span>
          </div>
          <h2 className="hidden text-lg font-semibold text-slate-900 md:block">
            {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
          </h2>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs text-slate-600">
              <span className="hidden sm:inline">Base:</span>
              <select
                aria-label="Base Currency"
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                value={user?.currency || "INR"}
                onChange={(e) => onChangeCurrency(e.target.value)}
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => setShowNotifs((v) => !v)}
                className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifs && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Nudges & Alerts
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowNotifs(false)}
                      className="text-xs text-slate-400 hover:text-slate-700"
                    >
                      Close
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">All budgets look healthy.</p>
                  ) : (
                    <ul className="max-h-64 space-y-2 overflow-y-auto">
                      {notifications.map((n) => (
                        <li
                          key={n.id}
                          className={`rounded-lg border p-2.5 text-xs ${
                            n.read ? "border-slate-100 bg-slate-50" : "border-amber-200 bg-amber-50"
                          }`}
                        >
                          <div className="font-semibold text-slate-900">{n.title}</div>
                          <div className="mt-0.5 text-slate-600">{n.message}</div>
                          {!n.read && (
                            <button
                              type="button"
                              onClick={() => onMarkRead(n.id)}
                              className="mt-1.5 font-medium text-blue-600 hover:underline"
                            >
                              Mark read
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-red-50 hover:text-red-700 md:hidden"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl p-4 md:p-6">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-slate-200 bg-white md:hidden">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTab(id)}
            className={`flex flex-1 flex-col items-center py-2 text-[11px] font-medium ${
              activeTab === id ? "text-blue-600" : "text-slate-500"
            }`}
          >
            <Icon className="mb-0.5 h-4 w-4" />
            {label.split(" ")[0]}
          </button>
        ))}
      </nav>
    </div>
  );
}
