# ₹ ArthVeda

ArthVeda is a personal finance dashboard built with React, Express, and MongoDB. Use it to track income and expenses in rupees, set category budgets, and review what changed from month to month.

## Features

- Sign in with an HTTP-only session cookie, complete a financial profile, and explore a private demo with synthetic data.
- Record transactions, search the monthly ledger, and correct categories. Import up to 500 CSV rows after resolving invalid rows and possible matches.
- Compare monthly spending and category budgets. View rules-based spending tips and a seven-day estimate based on recorded cash flow.
- Export the selected month as CSV or PDF. Generate a calculated review with links to supporting transactions and an optional Gemini focus.

## Run locally

Use Node.js 22.12 or newer, npm, and a MongoDB connection. Open a terminal in the repository root.

```sh
npm ci --prefix backend
npm ci --prefix frontend
```

For a new setup, copy [backend/.env.example](backend/.env.example) to `backend/.env`. Set `MONGO_URI` to your database connection string and `JWT_SECRET` to a long random value. The default local backend port is `5000`.

Start the backend and frontend in separate terminals.

```sh
npm --prefix backend start
npm --prefix frontend run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite forwards `/api` requests to the local backend.

### Demo data

Select **Use demo login** to fill the demo credentials, then sign in. Each sign-in creates an isolated workspace with its own sample profile, budgets, and three months of transactions. Refreshing the page preserves the workspace for the 24-hour session. Use **Reset demo** to start a fresh workspace. The backend cleans up expired workspaces.

The `seed:demo` command maintains the legacy shared fixture for administrators. The public demo uses the isolated workspaces instead.

### Import a statement

Map the statement's columns and correct any rows whose transaction type is unclear. **Check for matches** shows entries already saved and possible duplicates. Exclude a possible match or confirm it as a separate payment. Bank references and rows from the same file provide stable identifiers for retries.

### Enable Gemini

Create a key in [Google AI Studio](https://aistudio.google.com/api-keys). Add these values to `backend/.env` and restart the backend.

```env
AI_REVIEW_ENABLED=true
GEMINI_API_KEY=your_key_here
```

`GEMINI_MODEL` is optional and defaults to `gemini-2.5-flash`. Keep the actual key in the backend environment.

In production, the [Vercel rewrites](frontend/vercel.json) forward API calls to the `arthveda-backend` Render service. Add the same two variables in **Render Dashboard → arthveda-backend → Environment**. Choose **Save, rebuild, and deploy** to apply them and deploy the current code. [Render setup instructions](https://render.com/docs/configure-environment-variables)

Monthly findings are calculated by ArthVeda and work without a Gemini key. **Highlight with Gemini** sends calculated amounts and finding types so Gemini can choose a focus from the verified findings. The category suggestion action sends up to 30 descriptions when requested. Google may use free tier inputs to improve its products. [Gemini pricing and data use](https://ai.google.dev/gemini-api/docs/pricing)

## Project layout

| Path | Purpose |
| --- | --- |
| `frontend/src/pages/` | Sign in, registration, onboarding, and dashboard |
| `frontend/src/components/` | Ledger, reports, charts, budgets, statement import, and AI review |
| `backend/routes/` and `backend/controllers/` | Express APIs for authentication, transactions, budgets, insights, and review |
| `backend/models/` | Mongoose user, transaction, and budget schemas |
| `backend/demo/` | Synthetic fixtures and the lifecycle of demo workspaces |
| `backend/test/` | Backend regression tests |

Protected API routes require a session cookie or supported legacy Bearer token.

| API | Operations |
| --- | --- |
| `/api/auth` | Register, sign in, sign out, read and update profile |
| `/api/transactions` | List, add, update, delete, and import transactions. Use `?month=YYYY-MM` for the UTC month ledger and bounded dashboard context. |
| `/api/budgets` | List, save, and delete category budgets |
| `/api/insights` | Legacy rules-based insights API |
| `/api/review` | Check AI availability, review a month, and suggest import categories |

## Checks

```sh
npm --prefix backend test
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
```

## License

ISC
