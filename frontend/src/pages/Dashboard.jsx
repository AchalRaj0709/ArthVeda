import { useContext, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { TransactionContext } from '../context/TransactionContext';
import { LogOut, Plus, Briefcase, Target, IndianRupee } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AddTransaction from '../components/AddTransaction';
import TransactionList from '../components/TransactionList';
import CategoryPieChart from '../components/CategoryPieChart';
import IncomeExpenseBarGraph from '../components/IncomeExpenseBarGraph';
import InsightsPanel from '../components/InsightsPanel';
import ReportExporter from '../components/ReportExporter';
import CalendarForecast from '../components/CalendarForecast';
import DashboardSkeleton from '../components/DashboardSkeleton';
import StatementImport from '../components/StatementImport';
import MonthlyOverview, { BudgetDetails } from '../components/MonthlyOverview';
import useBudgets from '../hooks/useBudgets';
import MonthlyReview from '../components/MonthlyReview';
import { demoCredentials } from '../lib/demoCredentials';

const ProfileCard = ({ user }) => {
    const savingsPercentage = user?.monthlySalary > 0
        ? Math.round((user.savingsGoal / user.monthlySalary) * 100)
        : 0;

    return (
        <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-gold-700/20 flex items-center justify-center">
                    <Briefcase size={16} className="text-gold-500" />
                </div>
                <h2 className="text-lg font-semibold text-slate-100">Financial profile</h2>
            </div>

            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <IndianRupee size={14} className="text-emerald-400" />
                        <span className="text-slate-300 text-sm">Monthly salary</span>
                    </div>
                    <span className="text-emerald-400 font-bold">₹{(user?.monthlySalary || 0).toLocaleString()}</span>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Target size={14} className="text-gold-500" />
                        <span className="text-slate-300 text-sm">Savings goal</span>
                    </div>
                    <span className="text-gold-500 font-bold">₹{(user?.savingsGoal || 0).toLocaleString()}</span>
                </div>

                {user?.occupation && (
                    <div className="grid grid-cols-2 items-center gap-3">
                        <div className="flex min-w-0 items-center gap-2">
                            <Briefcase size={14} className="shrink-0 text-slate-400" />
                            <span className="text-slate-300 text-sm">Occupation</span>
                        </div>
                        <span className="min-w-0 break-words text-right text-slate-200 font-medium">{user.occupation}</span>
                    </div>
                )}

                {/* Savings ratio bar */}
                <div className="pt-2 border-t border-navy-700/50">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-slate-300">Savings target</span>
                        <span className="text-xs font-bold" style={{ color: savingsPercentage >= 20 ? '#34D399' : '#FBBF24' }}>
                            {savingsPercentage}% of salary
                        </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-navy-800 overflow-hidden">
                        <div
                            className="h-full rounded-full transition-[width] duration-200 ease-out"
                            style={{
                                width: `${Math.min(savingsPercentage, 100)}%`,
                                background: savingsPercentage >= 20 ? '#34D399' : '#FBBF24'
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

const Dashboard = () => {
    const { user, login, logout, loading: authLoading } = useContext(AuthContext);
    const { selectedMonth, setSelectedMonth, loading: txLoading, hasTransactionsData, transactionLoadError, reloadTransactions } = useContext(TransactionContext);
    const { budgets, status: budgetStatus, saveBudget, deleteBudget } = useBudgets();
    const [transactionQuery, setTransactionQuery] = useState('');
    const [evidenceJump, setEvidenceJump] = useState(null);
    const [resettingDemo, setResettingDemo] = useState(false);
    const [resetError, setResetError] = useState('');
    const navigate = useNavigate();

    const handleLogout = async () => { if (await logout()) navigate('/login'); };
    const resetDemo = async () => {
        if (!window.confirm('Start a fresh demo? Your changes in this demo will be cleared from this session.')) return;
        setResettingDemo(true);
        setResetError('');
        const success = await login(demoCredentials.email, demoCredentials.password);
        if (success) setSelectedMonth(new Date().toISOString().slice(0, 7));
        else setResetError('Could not reset the demo. Please try again.');
        setResettingDemo(false);
    };
    const revealEvidence = transactionId => {
        setTransactionQuery('');
        setEvidenceJump({ transactionId });
    };

    if (authLoading) {
        return <DashboardSkeleton />;
    }

    return (
        <div className="min-h-screen bg-navy-950">
            {/* Navbar */}
            <nav className="nav-bar px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <img
                        src="/logo-generated.svg"
                        alt="ArthVeda"
                        className="h-14 w-auto object-contain hidden sm:block"
                    />
                </div>

                <div className="flex items-center gap-4">
                    <div className="hidden sm:flex items-center gap-2 bg-navy-800/60 border border-navy-600/50 rounded-full px-4 py-1.5">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span className="text-slate-300 text-sm font-medium">{user?.name}</span>
                    </div>
                    <button
                        onClick={handleLogout}
                        aria-label="Logout"
                        disabled={resettingDemo}
                        className="flex items-center gap-2 bg-navy-800/60 hover:bg-rose-500/10 border border-navy-600/50 hover:border-rose-500/30 text-slate-400 hover:text-rose-400 px-4 py-2 rounded-xl transition-all duration-200 text-sm font-medium"
                    >
                        <LogOut size={16} />
                        <span className="hidden sm:inline">Logout</span>
                    </button>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-4 py-8 space-y-7 sm:px-6 sm:py-10">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-3xl font-semibold tracking-tight text-slate-100">Overview</h1>
                        <p className="mt-1 text-sm text-slate-300">Your recorded money for the month.</p>
                    </div>
                    <div className="flex flex-wrap items-end gap-3">
                        <label className="text-xs font-medium text-slate-300">Month
                            <input aria-label="Choose month" type="month" value={selectedMonth} onChange={event => { if (event.target.value) setSelectedMonth(event.target.value); }} className="input-field mt-1.5 min-h-11 w-auto px-3 py-2 text-sm" />
                        </label>
                        {hasTransactionsData && <a href="#new-transaction" className="gold-btn inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2.5 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300"><Plus size={17} aria-hidden="true" /> Add transaction</a>}
                    </div>
                </div>

                {user?.isDemo && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                        <span className="text-slate-300">Private demo session</span>
                        <button type="button" onClick={resetDemo} disabled={resettingDemo} className="rounded text-gold-500 underline underline-offset-2 disabled:opacity-60">
                            {resettingDemo ? 'Resetting demo…' : 'Reset demo'}
                        </button>
                        {resetError && <span role="alert" className="text-rose-200">{resetError}</span>}
                    </div>
                )}

                {txLoading && (
                    <p role="status" className={hasTransactionsData ? 'text-sm text-slate-300' : 'glass-card p-6 text-slate-200'}>
                        {hasTransactionsData ? 'Refreshing transactions…' : 'Loading transactions…'}
                    </p>
                )}
                {transactionLoadError && (
                    <section className="glass-card flex flex-wrap items-center justify-between gap-4 p-6">
                        <p role="alert" className="text-rose-200">
                            {transactionLoadError} {hasTransactionsData && 'Showing the last successful load.'}
                        </p>
                        <button type="button" onClick={reloadTransactions} className="gold-btn px-4 py-2">Retry transactions</button>
                    </section>
                )}

                {hasTransactionsData && (
                    <>
                        <MonthlyOverview budgets={budgets} budgetStatus={budgetStatus} />

                        <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
                            <div className="lg:col-span-3"><IncomeExpenseBarGraph /></div>
                            <div className="lg:col-span-2"><CategoryPieChart /></div>
                        </div>

                        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
                            <BudgetDetails budgets={budgets} status={budgetStatus} saveBudget={saveBudget} deleteBudget={deleteBudget} />
                            <ProfileCard user={user} />
                        </div>

                        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-5">
                            <div className="flex flex-col gap-5 lg:col-span-2"><div id="new-transaction" className="scroll-mt-24"><AddTransaction /></div><ReportExporter /></div>
                            <div className="lg:col-span-3">
                                <TransactionList query={transactionQuery} onQueryChange={setTransactionQuery} evidenceJump={evidenceJump} />
                            </div>
                        </div>

                        <InsightsPanel />
                        <CalendarForecast />
                        <MonthlyReview onEvidenceClick={revealEvidence} budgets={budgets} />
                    </>
                )}
                <StatementImport />
            </main>
        </div>
    );
};

export default Dashboard;
