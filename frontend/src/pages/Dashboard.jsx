import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { TransactionContext } from '../context/TransactionContext';
import { LogOut, TrendingUp, TrendingDown, Wallet, BarChart2, Briefcase, Target, IndianRupee } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AddTransaction from '../components/AddTransaction';
import TransactionList from '../components/TransactionList';
import CategoryPieChart from '../components/CategoryPieChart';
import IncomeExpenseBarGraph from '../components/IncomeExpenseBarGraph';
import InsightsPanel from '../components/InsightsPanel';
import ReportExporter from '../components/ReportExporter';
import PredictionCurve from '../components/PredictionCurve';
import DashboardSkeleton from '../components/DashboardSkeleton';

const StatCard = ({ label, value, icon: Icon, valueClass, chipLabel, chipClass }) => (
    <div className="glass-card p-6 flex flex-col gap-3 hover:border-gold-700/40 transition-all duration-300 group">
        <div className="flex items-center justify-between">
            <p className="text-slate-400 text-sm font-medium uppercase tracking-wider">{label}</p>
            <div className="w-10 h-10 rounded-xl bg-navy-700/60 flex items-center justify-center group-hover:bg-gold-700/20 transition-colors">
                <Icon size={18} className="text-gold-500" />
            </div>
        </div>
        <p className={`text-3xl font-bold tracking-tight ${valueClass}`}>₹{value}</p>
        {chipLabel && <span className={chipClass}>{chipLabel}</span>}
    </div>
);

const ProfileCard = ({ user }) => {
    const savingsPercentage = user?.monthlySalary > 0
        ? Math.round((user.savingsGoal / user.monthlySalary) * 100)
        : 0;

    return (
        <div className="glass-card p-6 hover:border-gold-700/40 transition-all duration-300">
            <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-gold-700/20 flex items-center justify-center">
                    <Briefcase size={16} className="text-gold-500" />
                </div>
                <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Financial Profile</h3>
            </div>

            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <IndianRupee size={14} className="text-emerald-400" />
                        <span className="text-slate-400 text-sm">Monthly Salary</span>
                    </div>
                    <span className="text-emerald-400 font-bold">₹{(user?.monthlySalary || 0).toLocaleString()}</span>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Target size={14} className="text-gold-500" />
                        <span className="text-slate-400 text-sm">Savings Goal</span>
                    </div>
                    <span className="text-gold-500 font-bold">₹{(user?.savingsGoal || 0).toLocaleString()}</span>
                </div>

                {user?.occupation && (
                    <div className="grid grid-cols-2 items-center gap-3">
                        <div className="flex min-w-0 items-center gap-2">
                            <Briefcase size={14} className="shrink-0 text-slate-400" />
                            <span className="text-slate-400 text-sm">Occupation</span>
                        </div>
                        <span className="min-w-0 break-words text-right text-slate-200 font-medium">{user.occupation}</span>
                    </div>
                )}

                {/* Savings ratio bar */}
                <div className="pt-2 border-t border-navy-700/50">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-slate-500 uppercase tracking-wider">Savings Target</span>
                        <span className="text-xs font-bold" style={{ color: savingsPercentage >= 20 ? '#34D399' : '#FBBF24' }}>
                            {savingsPercentage}% of salary
                        </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-navy-800 overflow-hidden">
                        <div
                            className="h-full rounded-full transition-all duration-700 ease-out"
                            style={{
                                width: `${Math.min(savingsPercentage, 100)}%`,
                                background: savingsPercentage >= 20
                                    ? 'linear-gradient(90deg, #34D399, #10B981)'
                                    : 'linear-gradient(90deg, #FBBF24, #F59E0B)'
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

const Dashboard = () => {
    const { user, logout, loading: authLoading } = useContext(AuthContext);
    const { balance, income, expense, loading: txLoading } = useContext(TransactionContext);
    const navigate = useNavigate();

    const handleLogout = async () => { if (await logout()) navigate('/login'); };

    if (authLoading || txLoading) {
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
                        onError={(e) => { e.target.src = '/ArthVeda.png'; }}
                    />
                </div>

                <div className="flex items-center gap-4">
                    <div className="hidden sm:flex items-center gap-2 bg-navy-800/60 border border-navy-600/50 rounded-full px-4 py-1.5">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span className="text-slate-300 text-sm font-medium">{user?.name}</span>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 bg-navy-800/60 hover:bg-rose-500/10 border border-navy-600/50 hover:border-rose-500/30 text-slate-400 hover:text-rose-400 px-4 py-2 rounded-xl transition-all duration-200 text-sm font-medium"
                    >
                        <LogOut size={16} />
                        <span className="hidden sm:inline">Logout</span>
                    </button>
                </div>
            </nav>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-100">Financial Overview</h2>
                        <p className="text-slate-500 text-sm mt-0.5">Your wealth at a glance</p>
                    </div>
                    <div className="text-right hidden sm:block">
                        <p className="text-slate-500 text-xs uppercase tracking-widest">Today</p>
                        <p className="text-slate-300 text-sm font-medium">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                    </div>
                </div>

                {/* Stat Cards + Profile Card */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
                    <StatCard
                        label="Net Balance"
                        value={balance}
                        icon={Wallet}
                        valueClass="text-slate-100"
                        chipLabel="Current balance"
                        chipClass="badge bg-navy-700 text-slate-400 w-fit border border-navy-600/50"
                    />
                    <StatCard
                        label="Total Income"
                        value={income}
                        icon={TrendingUp}
                        valueClass="text-emerald-400"
                        chipLabel="↑ This period"
                        chipClass="badge-income w-fit"
                    />
                    <StatCard
                        label="Total Expenses"
                        value={expense}
                        icon={TrendingDown}
                        valueClass="text-rose-400"
                        chipLabel="↓ This period"
                        chipClass="badge-expense w-fit"
                    />
                    <ProfileCard user={user} />
                </div>

                {/* AI Insights Panel */}
                <div className="grid grid-cols-1 gap-5">
                    <InsightsPanel />
                </div>

                {/* AI Prediction Curve */}
                <div className="grid grid-cols-1 gap-5">
                    <PredictionCurve />
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                    <div className="lg:col-span-3">
                        <IncomeExpenseBarGraph />
                    </div>
                    <div className="lg:col-span-2">
                        <CategoryPieChart />
                    </div>
                </div>

                {/* Transactions & Add */}
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                    <div className="lg:col-span-2 flex flex-col gap-5">
                        <AddTransaction />
                        <ReportExporter />
                    </div>
                    <div className="lg:col-span-3">
                        <TransactionList />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
