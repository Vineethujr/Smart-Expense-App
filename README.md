# Smart Expense Tracker

A full-stack personal finance and expense tracking Progressive Web App (PWA) for logging transactions, importing bank statements and receipts, managing multi-currency budgets, automating recurring expenses, and visualizing cashflow.

## Demo account

The app starts with a pre-seeded demo account containing sample transactions, budgets, recurring rules, and alerts. You can also select **Fill demo account** on the sign-in screen.

| Field | Value |
| :--- | :--- |
| Email | `demo@smartexpense.app` |
| Password | `DemoPass123!` |

This account and its password are for local demonstration only. Do not use them in a deployed environment.

## Screenshots

### Sign in
![Sign in](./Screenshot/01_Sign_in.png)

### Dashboard and quick entry
![Dashboard](./Screenshot/02_Dashboard.png)

### Transactions and categories
![Transactions](./Screenshot/03_Transaction.png)

### Budgets and recurring rules
![Budgets and recurring rules](./Screenshot/04_Budget.png)

### Reports and cashflow charts
![Reports](./Screenshot/05_Reports.png)

### CSV statement and receipt import
![Import](./Screenshot/06_Import.png)

## Features

- **Authentication and security:** Email/password authentication with bcryptjs and JWT, Helmet security headers, CORS allowlist, rate limiting, and Zod validation.
- **Transaction imports:** Manual entry, CSV import with column mapping, and a receipt OCR demonstration stub.
- **Auto-categorization:** Keyword-based categorization with a fallback stub and default categories for each user.
- **Multi-currency:** Conversion to the user's base currency for INR, USD, EUR, GBP, CAD, AUD, SGD, and JPY.
- **Budgets and alerts:** Weekly and monthly budgets, live spend tracking, and notifications at 80% usage.
- **Recurring expenses:** Daily `node-cron` worker (`0 6 * * *`) and a manual **Run Due Now** action.
- **Charts and PWA:** Recharts cashflow, category, and budget charts; web manifest and offline app-shell caching.

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS, Recharts, Lucide Icons, PWA
- **Backend:** Node.js, Express, TypeScript, Prisma, PostgreSQL, Zod, JWT, `node-cron`
- **Tests:** Jest and Supertest (API); Vitest and React Testing Library (web)

## Quick start

Requirements: Node.js 22 or later and npm. Docker Compose is optional.

### Local development

```bash
npm install
npm start
```

- Web app: http://localhost:5173
- API health: http://localhost:3001/health

The API uses PostgreSQL when configured and reachable. Otherwise, it seeds a local JSON database at `apps/api/.local-db.json`. This file contains local app data and is excluded from Git. To reset the local demo data, run `npm run reset:demo`.

To use PostgreSQL locally, copy `apps/api/.env.example` to `apps/api/.env` and set `DATABASE_URL` to your database connection string.

### Docker

Copy the root environment template and set a unique JWT secret before starting:

```bash
cp .env.example .env
npm run docker
```

In PowerShell, use `Copy-Item .env.example .env` for the first command. Set `JWT_SECRET` in `.env` to a random secret of at least 32 characters. For example, generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The Docker Compose setup runs PostgreSQL, the API, and the web app. Never use a demonstration or placeholder JWT secret in a deployed environment.

## Sample import files

Files in `sample-data/` can be used to try the Import tab:

- [`transactions-standard.csv`](./sample-data/transactions-standard.csv) - standard CSV headers (`date`, `description`, `amount`, `type`, `currency`)
- [`bank-statement-export.csv`](./sample-data/bank-statement-export.csv) - bank-style headers (`Transaction Date`, `Narration`, `Amount`, `Dr/Cr`, `Currency`)
- [`sample-receipt.png`](./sample-data/sample-receipt.png) - sample image for the OCR stub

## Project structure

```text
Smart Expense App/
|-- apps/
|   |-- api/              # Express + TypeScript + Prisma API, worker, and Jest tests
|   `-- web/              # React + Vite + Tailwind PWA and Vitest tests
|-- packages/ui/          # Shared UI utilities
|-- sample-data/          # Sample CSV statements and receipt image
|-- Screenshot/           # App screenshots
|-- scripts/              # Development launcher and demo reset script
|-- docker-compose.yml    # PostgreSQL + API + web containers
|-- package.json
`-- README.md
```

## Scripts

| Command | Description |
| :--- | :--- |
| `npm start` or `npm run dev` | Start the API and web app together |
| `npm run docker` | Build and run the Docker Compose services |
| `npm run reset:demo` | Delete the local JSON database so demo data is regenerated |
| `npm test` | Run API and web test suites |
| `npm run build` | Build the API and web app |
| `npm run test:api` | Run API tests |
| `npm run test:web` | Run web tests |

## API overview

| Module | Endpoints |
| :--- | :--- |
| Health | `GET /health` |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `PATCH /auth/preferences` |
| Transactions | `GET /transactions`, `POST /transactions`, `PATCH /transactions/:id`, `DELETE /transactions/:id` |
| Categories | `GET /categories`, `POST /categories`, `DELETE /categories/:id` |
| Budgets | `GET /budgets`, `POST /budgets`, `DELETE /budgets/:id` |
| Recurring | `GET /recurring`, `POST /recurring`, `PATCH /recurring/:id`, `DELETE /recurring/:id`, `POST /recurring/run-due` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` |
| Import and reports | `POST /import/csv`, `POST /import/ocr`, `GET /reports/summary`, `GET /reports/cashflow`, `GET /reports/categories`, `GET /reports/budgets` |
