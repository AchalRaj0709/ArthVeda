import { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { TransactionContext } from '../context/TransactionContext';

const MonthlyReview = ({ onEvidenceClick }) => {
    const { selectedMonth, transactions } = useContext(TransactionContext);
    const [review, setReview] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [availability, setAvailability] = useState('loading');
    useEffect(() => { axios.get('/api/review').then(({ data }) => setAvailability(data.enabled ? 'enabled' : 'disabled')).catch(() => setAvailability('error')); }, []);
    const generate = async () => {
        setBusy(true); setError(''); setReview(null);
        try {
            const { data } = await axios.post('/api/review', { month: selectedMonth });
            setReview(data);
        } catch (failure) { setError(failure.response?.data?.message || 'Review could not be generated.'); }
        finally { setBusy(false); }
    };
    return <section className="glass-card p-6 space-y-4">
        <div><h3 className="text-lg font-bold text-slate-100">AI monthly review</h3><p className="text-sm text-slate-400">Optional. Sends this month’s totals and up to 200 transactions (dates, descriptions, categories, types, and amounts) to Google Gemini. Free tier data may be used to improve Google products. Every observation links to its evidence.</p></div>
        <button type="button" onClick={generate} disabled={availability !== 'enabled' || busy || transactions.length === 0} className="gold-btn px-5 py-2 disabled:opacity-50">{busy ? 'Reviewing…' : `Review ${selectedMonth}`}</button>
        {availability === 'disabled' && <p className="text-xs text-slate-400">AI review needs GEMINI_API_KEY and AI_REVIEW_ENABLED=true on the backend.</p>}
        {availability === 'error' && <p role="alert" className="text-xs text-rose-300">Could not check AI availability. Refresh the page to try again.</p>}
        {error && <p role="alert" className="text-rose-400 text-sm">{error}</p>}
        {review?.month === selectedMonth && (review.observations.length ? (
            <ol className="space-y-4">
                {review.observations.map((item, index) => (
                    <li key={index} className="text-sm text-slate-200">
                        <p>{item.text}</p>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                            {[...new Set(item.evidenceIds)].map(id => {
                                const transaction = transactions.find(t => t._id === id);
                                if (!transaction) return null;
                                const date = new Date(transaction.date).toLocaleDateString('en-IN');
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
        ) : <p className="text-sm text-slate-400">No supported observations were found.</p>)}
    </section>;
};
export default MonthlyReview;
