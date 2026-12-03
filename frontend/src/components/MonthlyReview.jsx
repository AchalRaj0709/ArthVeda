import { useContext, useMemo, useState } from 'react';
import axios from 'axios';
import { TransactionContext } from '../context/TransactionContext';

const MonthlyReview = ({ budgets, onEvidenceClick }) => {
    const { selectedMonth, transactions } = useContext(TransactionContext);
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState(null);
    const snapshot = useMemo(() => JSON.stringify([
        transactions.map(row => [row._id, row.date, row.type, row.amount, row.category]),
        budgets?.map(budget => [budget.category, budget.amount]),
    ]), [transactions, budgets]);
    const review = result?.data.month === selectedMonth && result.snapshot === snapshot ? result.data : null;
    const transactionsById = useMemo(() => new Map(transactions.map(row => [row._id, row])), [transactions]);

    const generate = async (explain = false) => {
        setBusy(explain ? 'gemini' : 'review');
        setError(null);
        try {
            const { data } = await axios.post('/api/review', { month: selectedMonth, explain });
            setResult({ snapshot, data });
        } catch (failure) {
            setError({ month: selectedMonth, message: failure.response?.data?.message || 'Review could not be generated.' });
        } finally {
            setBusy(null);
        }
    };

    return <section className="glass-card p-6 space-y-4" aria-busy={Boolean(busy)}>
        <div>
            <h3 className="text-lg font-bold text-slate-100">Monthly review</h3>
            <p className="text-sm text-slate-400">Review calculated findings and open the transactions behind them.</p>
        </div>
        <button type="button" onClick={() => generate()} disabled={Boolean(busy) || transactions.length === 0} className="gold-btn px-5 py-2 disabled:opacity-50">
            {busy === 'review' ? 'Reviewing…' : `Review ${selectedMonth}`}
        </button>
        {error?.month === selectedMonth && <p role="alert" className="text-rose-400 text-sm">{error.message}</p>}
        {review && (
            <ol className="space-y-4" aria-label="Calculated findings">
                {review.observations.map(item => (
                    <li key={item.kind} className="text-sm text-slate-200">
                        {review.focus?.kind === item.kind && <p className="mb-1 font-medium text-gold-500">Gemini focus</p>}
                        <p>{item.text}</p>
                        {review.focus?.kind === item.kind && <p className="mt-1 text-slate-400">{review.focus.text}</p>}
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                            {item.evidenceIds.map(id => {
                                const transaction = transactionsById.get(id);
                                if (!transaction) return null;
                                const date = new Date(transaction.date).toLocaleDateString('en-IN', { timeZone: 'UTC' });
                                const amount = Math.abs(transaction.amount).toLocaleString('en-IN');
                                return (
                                    <button key={id} type="button" onClick={() => onEvidenceClick(id)} className="rounded text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500">
                                        <span className="text-gold-500 underline underline-offset-2">{transaction.text}</span>{' '}
                                        <span className="text-xs text-slate-400">({date} · {transaction.type === 'income' ? '+' : '-'}₹{amount})</span>
                                    </button>
                                );
                            })}
                        </div>
                    </li>
                ))}
            </ol>
        )}
        {review?.geminiAvailable && !review.focus && (
            <div>
                <p className="mb-2 text-xs text-slate-400">Gemini can highlight a finding and suggest what to check next. It receives calculated amounts and finding types. Google may use free tier inputs to improve its products.</p>
                <button type="button" onClick={() => generate(true)} disabled={Boolean(busy)} className="rounded-lg border border-gold-600 px-3 py-2 text-sm text-gold-500 disabled:opacity-50">
                    {busy === 'gemini' ? 'Finding a focus…' : 'Highlight with Gemini'}
                </button>
            </div>
        )}
        {review?.focusUnavailable && <p role="status" className="text-xs text-slate-400">Gemini focus is unavailable right now.</p>}
    </section>;
};
export default MonthlyReview;
