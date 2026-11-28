# ₹ ArthVeda — Personal Finance Intelligence Platform

> **Track Today, Thrive Tomorrow**  
> A full-stack, AI-powered personal finance dashboard built with React, Node.js, and MongoDB.

---

## ✨ Features

### 💎 Premium UI
- Royal navy & gold color palette with glassmorphism design
- Animated floating orb background
- Fully responsive layout — mobile to desktop
- Smooth CSS transitions & micro-animations
- Custom AV monogram logo with gold gradient

### 🔐 Authentication
- Secure user registration & login with JWT
- Bcrypt-hashed passwords
- Protected routes (redirect unauthorized users)
- Persistent session via an HTTP-only cookie

### 📊 Smart Transaction System
- Add income or expense transactions with auto-categorization
- Categories: Food & Dining, Transportation, Shopping, Entertainment, etc.
- Delete transactions in one click
- Live-updating net balance, income, and expense stats

### 🤖 AI Financial Intelligence
- **Financial Health Score** (0-100) — dynamically computed from your savings rate, with color-coded radial chart (🟢 80+, 🟡 50–80, 🔴 <50)
- **AI Recommendations** — personalized tips based on your spending patterns
- **Anomaly Detection** — flags unusual transactions (over 50% of income, or 40% of all expenses)

### 📈 Data Visualizations
- **Bar Chart** — daily income vs expense for the last 7 days (Recharts)
- **Pie Chart** — expense breakdown by category (Recharts)

### 📄 Reports & Export
- **Export PDF** — branded report with summary, AI insights, and transaction table (jsPDF + AutoTable)
- **Export CSV** — all transactions as a clean spreadsheet

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite 7, Tailwind CSS 3 |
| **State & Routing** | React Context API, React Router v7 |
| **Charts** | Recharts |
| **Icons** | Lucide React |
| **PDF / CSV** | jsPDF, jsPDF-AutoTable, PapaParse |
| **Backend** | Node.js, Express 5 |
| **Database** | MongoDB, Mongoose 9 |
| **Auth** | JSON Web Tokens (JWT), Bcrypt |
| **CORS** | cors (npm) |
| **Config** | dotenv |

---

## 📁 Project Structure

```
ArthVeda/
├── backend/
│   ├── config/
│   │   └── db.js                  # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js      # Register / Login logic
│   │   ├── transactionController.js  # CRUD + auto-categorization
│   │   └── insightsController.js  # Health score & anomaly engine
│   ├── middleware/
│   │   └── authMiddleware.js      # JWT protect middleware
│   ├── models/
│   │   ├── User.js                # User schema (Mongoose)
│   │   └── Transaction.js         # Transaction schema
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── transactionRoutes.js
│   │   └── insightsRoutes.js
│   ├── server.js                  # Express app entry
│   └── .env                       # Environment variables
│
└── frontend/
    ├── public/
    │   └── logo-generated.svg     # AV Monogram logo
    └── src/
        ├── components/
        │   ├── BackgroundEffect.jsx   # Animated orb background
        │   ├── AddTransaction.jsx     # Transaction form
        │   ├── TransactionList.jsx    # Transaction history
        │   ├── InsightsPanel.jsx      # AI Health Score + Recommendations
        │   ├── ReportExporter.jsx     # PDF & CSV export
        │   ├── CategoryPieChart.jsx   # Recharts Pie Chart
        │   └── IncomeExpenseBarGraph.jsx  # Recharts Bar Chart
        ├── context/
        │   ├── AuthContext.jsx        # User auth state
        │   ├── TransactionContext.jsx # Transaction state
        │   └── InsightsContext.jsx    # AI insights state
        ├── pages/
        │   ├── Login.jsx
        │   ├── Register.jsx
        │   └── Dashboard.jsx
        ├── App.jsx
        ├── main.jsx
        └── index.css                  # Global styles + component classes
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js >= 18
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))
- npm

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/arthveda.git
cd arthveda
```

### 2. Setup the Backend

```bash
cd backend
npm install
```

Create a `.env` file in `/backend`:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_super_secret_key
```

Start the backend:
```bash
node server.js
```

### 3. Setup the Frontend

```bash
cd ../frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

The backend creates a demo account on its first successful database connection:
`achal@gmail.com` / `achal`. This shared account is for demonstration only; do not enter private financial data into it.

---

## 🌐 API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login and receive an HTTP-only session cookie |
| POST | `/api/auth/logout` | Clear the session cookie |

### Transactions *(Protected — requires a session cookie or Bearer token)*
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/transactions` | Get all transactions for user |
| POST | `/api/transactions` | Add a new transaction |
| DELETE | `/api/transactions/:id` | Delete a transaction |

### Insights *(Protected)*
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/insights` | Get health score, anomalies & recommendations |

---

## 🤖 AI Intelligence Logic

### Financial Health Score
Computed from your **savings rate** = `(income - expense) / income × 100`:

| Score | Rating | Message |
|---|---|---|
| 80 – 100 | 🟢 Excellent | "Phenomenal savings rate" |
| 60 – 79 | 🟡 Good | "Saving a healthy portion" |
| 40 – 59 | 🟡 Caution | "Expenses very close to income" |
| 0 – 39 | 🔴 Critical | "Spending more than earning" |

### Anomaly Detection
Flags a transaction if:
- It exceeds **50% of total income** (unusually large single expense)
- It exceeds **40% of all expenses** combined (dominant category spending)

### Smart Recommendations
Context-aware tips when:
- Food & Dining > 20% of income → Suggests cooking at home
- Shopping > 25% of income → Suggests a no-buy challenge
- Savings rate < 20% → Recommends the 50/30/20 rule

---

## 📄 Report Exports

### PDF Report includes:
- Branded dark-navy header (ArthVeda name + tagline)
- Summary block: Net Balance, Income, Expenses, Savings Rate, Health Score
- AI Recommendations section
- Full transaction table with alternating rows

### CSV Report includes:
- Date, Description, Category, Type, Amount for every transaction

---

## 🎨 Design System

| Token | Value |
|---|---|
| Background | `#060D18` (Navy 950) |
| Card Background | `rgba(15, 30, 53, 0.65)` |
| Gold Primary | `#E6C371` |
| Gold Dark | `#B8860B` |
| Text Primary | `#E8F0FF` |
| Text Muted | `#6878A0` |
| Income Green | `#34D399` |
| Expense Red | `#F87171` |
| Font | Inter (Google Fonts) |

---

## 📸 Screenshots

| Login Page | Dashboard |
|---|---|
| Two-panel layout with AV monogram logo | Stats, AI Insights, Charts & Transactions |

---

## 🚧 Roadmap

- [ ] Full backend ↔ frontend API integration (currently using local state)
- [ ] Budget goal setting with progress tracking
- [ ] Monthly comparison reports
- [ ] Bank statement import (PDF parsing)
- [ ] Push notifications for unusual spending
- [ ] Dark/Light mode toggle

---

## 📝 License

This project is licensed under the **ISC License**.

---

<div align="center">
  <strong>₹ ArthVeda</strong> — Built with ❤️ for smarter financial decisions.
</div>
