import { useContext, useState } from 'react';
import { ArrowRight, AlertCircle } from 'lucide-react';
import { TransactionContext } from '../context/TransactionContext';

const money = amount => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);
const total = (rows, type) => rows.filter(row => row.type === type).reduce((sum, row) => sum + row.amount, 0);

const MonthlyOverview = ({ budgets, budgetStatus }) => {
    const { transactions, earlierMonths, selectedMonth } = useContext(TransactionContext);
    const previousDate = new Date(`${selectedMonth}-01T00:00:00Z`);
    previousDate.setUTCMonth(previousDate.getUTCMonth() - 1);
    const previousMonth = previousDate.toISOString().slice(0, 7);
    const previousRows = earlierMonths.filter(row => new Date(row.date).toISOString().slice(0, 7) === previousMonth);
    const income = total(transactions, 'income');
    const expenses = total(transactions, 'expense');
    const difference = expenses - total(previousRows, 'expense');
    const net = income - expenses;
    const overBudget = budgets.filter(budget => total(transactions.filter(row => row.category === budget.category), 'expense') > budget.amount).length;
    const monthLabel = new Date(`${selectedMonth}-01T00:00:00Z`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    const previousLabel = previousDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });

    return <section aria-label={`${monthLabel} summary`} className="overflow-hidden rounded-2xl border border-navy-600/70 bg-navy-800/80">
        <div className="grid lg:grid-cols-[1.35fr_1fr_1fr]">
            <div className="border-b border-navy-600/60 p-6 sm:p-8 lg:border-b-0 lg:border-r">
                <p className="text-sm font-medium text-slate-300">Recorded net · {monthLabel}</p>
                <p className={`mt-3 text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl ${net < 0 ? 'text-rose-300' : 'text-slate-100'}`}>{money(net)}</p>
                <p className="mt-3 text-sm text-slate-300">Income minus expenses recorded this month.</p>
            </div>
            <div className="border-b border-navy-600/60 p-6 sm:p-8 lg:border-b-0 lg:border-r">
                <p className="text-sm text-slate-300">Income</p>
                <p className="mt-3 text-2xl font-semibold tabular-nums text-emerald-300 sm:text-3xl">{money(income)}</p>
                <p className="mt-2 text-xs text-slate-400">Recorded this month</p>
            </div>
            <div className="p-6 sm:p-8">
                <p className="text-sm text-slate-300">Expenses</p>
                <p className="mt-3 text-2xl font-semibold tabular-nums text-rose-300 sm:text-3xl">{money(expenses)}</p>
                <p className="mt-2 text-xs text-slate-400">Recorded this month</p>
            </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy-600/60 bg-navy-900/60 px-6 py-4 text-sm sm:px-8">
            <p className="text-slate-300">{previousRows.length
                ? <><span className={difference > 0 ? 'font-semibold text-rose-300' : 'font-semibold text-emerald-300'}>{difference > 0 ? '+' : difference < 0 ? '−' : ''}{money(Math.abs(difference))}</span> spending vs {previousLabel}</>
                : `No ${previousLabel} spending to compare`}</p>
            <a href="#budgets" className="inline-flex items-center gap-1.5 font-medium text-gold-500 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-500">
                {budgetStatus === 'error' ? 'Budget data unavailable' : budgetStatus === 'loading' ? 'Loading budgets…' : overBudget ? `${overBudget} ${overBudget === 1 ? 'budget' : 'budgets'} over limit` : 'View category budgets'}
                <ArrowRight size={15} aria-hidden="true" />
            </a>
        </div>
    </section>;
};

export const BudgetDetails = ({ budgets, status, saveBudget, deleteBudget }) => {
    const { transactions, earlierMonths } = useContext(TransactionContext);
    const [category, setCategory] = useState('Food & Dining');
    const [amount, setAmount] = useState('');
    const [error, setError] = useState('');
    const recurring = Object.values([...transactions, ...earlierMonths].filter(row => row.type === 'expense').reduce((groups, row) => {
        const key = row.text.toLowerCase().replace(/\d+/g, '').trim();
        (groups[key] ||= []).push(row);
        return groups;
    }, Object.create(null))).filter(group => new Set(group.map(row => new Date(row.date).toISOString().slice(0, 7))).size >= 2
        && Math.max(...group.map(row => row.amount)) <= Math.min(...group.map(row => row.amount)) * 1.1).slice(0, 3);

    const onSave = async event => {
        event.preventDefault();
        setError('');
        if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) return setError('Enter a positive amount.');
        try { await saveBudget(category, Number(amount)); setAmount(''); }
        catch { setError('Could not save the budget. Try again.'); }
    };
    const onDelete = async name => {
        setError('');
        try { await deleteBudget(name); }
        catch { setError('Could not remove the budget. Try again.'); }
    };

    return <section id="budgets" className="glass-card scroll-mt-24 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-2">
            <div><h2 className="text-xl font-semibold text-slate-100">Category budgets</h2><p className="mt-1 text-sm text-slate-300">Track each category against its monthly limit.</p></div>
            <span className="text-sm text-slate-400">{budgets.length} categories</span>
        </div>
        {status === 'error' && <p role="alert" className="mt-6 flex items-center gap-2 text-sm text-rose-300"><AlertCircle size={16} /> Budgets could not be loaded. Refresh the page to try again.</p>}
        {status === 'loading' && <p role="status" className="mt-6 text-sm text-slate-300">Loading budgets…</p>}
        {status === 'ready' && (budgets.length ? <div className="mt-7 grid gap-x-10 gap-y-7 md:grid-cols-2">{budgets.map(budget => {
            const spent = total(transactions.filter(row => row.category === budget.category), 'expense');
            const over = Math.max(0, spent - budget.amount);
            return <div key={budget.category}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm"><h3 className="font-medium text-slate-100">{budget.category}</h3><span className={`tabular-nums ${over ? 'font-semibold text-rose-300' : 'text-slate-300'}`}>{over ? `${money(over)} over` : `${money(budget.amount - spent)} left`}</span></div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-navy-700"><div className={`h-full rounded-full ${over ? 'bg-rose-400' : 'bg-gold-500'}`} style={{ width: `${Math.min(100, spent / budget.amount * 100)}%` }} /></div>
                <div className="mt-1.5 flex items-center justify-between gap-3 text-xs text-slate-400"><span className="tabular-nums">{money(spent)} of {money(budget.amount)}</span><button type="button" onClick={() => onDelete(budget.category)} className="rounded text-slate-300 hover:text-rose-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-500" aria-label={`Remove ${budget.category} budget`}>Remove</button></div>
            </div>;
        })}</div> : <p className="mt-6 text-sm text-slate-300">No budgets yet. Add a category limit below to start tracking it.</p>)}
        <form onSubmit={onSave} className="mt-8 flex flex-wrap items-end gap-3 border-t border-navy-600/60 pt-6">
            <label className="min-w-44 flex-1 text-sm text-slate-300">Category<select aria-label="Budget category" value={category} onChange={event => setCategory(event.target.value)} className="input-field mt-2 p-2.5">{['Food & Dining', 'Transportation', 'Utilities & Bills', 'Shopping', 'Entertainment', 'Health & Wellness', 'Education', 'Other'].map(value => <option key={value}>{value}</option>)}</select></label>
            <label className="min-w-36 flex-1 text-sm text-slate-300">Monthly limit<input aria-label="Monthly budget amount" type="number" min="0.01" step="0.01" value={amount} onChange={event => setAmount(event.target.value)} placeholder="₹ amount" className="input-field mt-2 p-2.5" /></label>
            <button type="submit" className="gold-btn min-h-11 px-5 py-2.5">Save budget</button>
        </form>
        {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
        {recurring.length > 0 && <div className="mt-8 border-t border-navy-600/60 pt-6"><h3 className="font-semibold text-slate-100">Possible recurring expenses</h3><p className="mt-1 text-sm text-slate-300">Similar amounts in at least two of the three months ending in the selected month.</p><ul className="mt-3 flex flex-wrap gap-2">{recurring.map(group => <li key={group[0]._id} className="rounded-lg bg-navy-700/70 px-3 py-2 text-sm text-slate-200">{group[0].text} · about {money(group[0].amount)}</li>)}</ul></div>}
    </section>;
};

export default MonthlyOverview;
