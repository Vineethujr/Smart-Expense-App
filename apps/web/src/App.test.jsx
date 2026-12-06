import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";

describe("Smart Expense Tracker Web App", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders Auth screen when unauthenticated and signs in", async () => {
    const fetchMock = vi.fn(async (url) => {
      if (url.endsWith("/auth/login")) {
        return {
          ok: true,
          json: async () => ({
            token: "jwt-test-token",
            user: { id: "u1", email: "demo@smartexpense.app", name: "Demo", currency: "INR" },
          }),
        };
      }
      if (url.endsWith("/auth/me")) {
        return {
          ok: true,
          json: async () => ({ id: "u1", email: "demo@smartexpense.app", name: "Demo", currency: "INR" }),
        };
      }
      if (url.includes("/reports/summary")) {
        return { ok: true, json: async () => ({ monthIncome: 50000, monthSpend: 12000, net: 38000 }) };
      }
      if (url.includes("/transactions")) {
        return {
          ok: true,
          json: async () => ({
            items: [
              {
                id: "t1",
                date: "2026-12-01T00:00:00.000Z",
                description: "Swiggy Lunch",
                amount: 250,
                currency: "INR",
                amountBase: 250,
                type: "EXPENSE",
                category: { name: "Food" },
              },
            ],
            total: 1,
            page: 1,
            size: 20,
          }),
        };
      }
      return { ok: true, json: async () => [] };
    });

    global.fetch = fetchMock;

    render(<App />);

    expect(screen.getByText("Smart Expense Tracker")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText("you@example.com"), "demo@smartexpense.app");
    await user.type(screen.getByPlaceholderText("Minimum 6 characters"), "DemoPass123!");
    await user.click(screen.getByRole("button", { name: "Login" }));

    await waitFor(() => {
      expect(screen.getByText("Month Income")).toBeInTheDocument();
      expect(screen.getByText("Swiggy Lunch")).toBeInTheDocument();
    });
  });

  it("shows validation error on failed login", async () => {
    global.fetch = vi.fn(async () => ({
      ok: false,
      status: 401,
      json: async () => ({ error: "Invalid email or password" }),
    }));

    render(<App />);
    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText("you@example.com"), "bad@example.com");
    await user.type(screen.getByPlaceholderText("Minimum 6 characters"), "wrongpass");
    await user.click(screen.getByRole("button", { name: "Login" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Invalid email or password");
    });
  });

  it("fills demo account credentials and navigates to Budgets & Reports", async () => {
    global.fetch = vi.fn(async (url) => {
      if (url.endsWith("/auth/login")) {
        return {
          ok: true,
          json: async () => ({
            token: "jwt-demo",
            user: { id: "u1", email: "demo@smartexpense.app", name: "Aarav Mehta", currency: "INR" },
          }),
        };
      }
      if (url.endsWith("/auth/me")) {
        return {
          ok: true,
          json: async () => ({ id: "u1", email: "demo@smartexpense.app", name: "Aarav Mehta", currency: "INR" }),
        };
      }
      if (url.includes("/reports/summary")) {
        return { ok: true, json: async () => ({ monthIncome: 110370, monthSpend: 39119, net: 71251 }) };
      }
      if (url.includes("/budgets")) {
        return {
          ok: true,
          json: async () => [
            {
              id: "b1",
              period: "monthly",
              spentBase: 5120,
              limitBase: 6000,
              burnPercent: 85,
              overThreshold: true,
              category: { name: "Food" },
            },
          ],
        };
      }
      if (url.includes("/transactions")) {
        return { ok: true, json: async () => ({ items: [], total: 0, page: 1, size: 20 }) };
      }
      return { ok: true, json: async () => [] };
    });

    render(<App />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /Fill demo account/i }));
    expect(screen.getByPlaceholderText("you@example.com")).toHaveValue("demo@smartexpense.app");

    await user.click(screen.getByRole("button", { name: "Login" }));
    await waitFor(() => expect(screen.getByText("Month Income")).toBeInTheDocument());

    await user.click(screen.getAllByRole("button", { name: /Budgets/i })[0]);
    await waitFor(() => {
      expect(screen.getByText("Active Budgets")).toBeInTheDocument();
      expect(screen.getByText("85% burn")).toBeInTheDocument();
    });
  });

  it("clears stale token and returns to Auth screen on 404 User not found", async () => {
    localStorage.setItem("t", "stale-jwt-token");
    global.fetch = vi.fn(async () => ({
      ok: false,
      status: 404,
      json: async () => ({ error: "User not found" }),
    }));

    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Login" })).toBeInTheDocument();
    });
    expect(localStorage.getItem("t")).toBeNull();
  });
});
