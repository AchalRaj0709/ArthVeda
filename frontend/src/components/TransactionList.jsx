import { useContext, useLayoutEffect, useRef, useState } from 'react';
import { TransactionContext } from '../context/TransactionContext';
import { Trash2, List, Pencil } from 'lucide-react';

const TransactionList = ({ query, onQueryChange, evidenceJump }) => {
    const { transactions, deleteTransaction, updateTransaction } = useContext(TransactionContext);
    const [editing, setEditing] = useState(null);
    const [category, setCategory] = useState('');
    const [error, setError] = useState('');
    const evidenceRow = useRef(null);
    const visible = transactions.filter(t => `${t.text} ${t.category}`.toLowerCase().includes(query.toLowerCase()));

    useLayoutEffect(() => {
        const row = evidenceRow.current;
        if (!row) return;
        row.focus({ preventScroll: true });
        row.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    }, [evidenceJump]);

    const saveCategory = async id => {
        if (await updateTransaction(id, { category })) { setEditing(null); setError(''); }
        else setError('Could not save category.');
    };
    const removeTransaction = async id => {
        setError('');
        if (!(await deleteTransaction(id))) setError('Could not delete the transaction. Please try again.');
    };

    return (
        <div className="glass-card p-6">
            <div className="flex flex-wrap items-center gap-3 mb-5 pb-4 border-b border-navy-700/50">
                <div className="w-8 h-8 rounded-lg bg-gold-700/20 flex items-center justify-center">
                    <List size={16} className="text-gold-500" />
                </div>
                <h3 className="text-lg font-bold text-slate-100">Month’s Transactions</h3>
                <span className="ml-auto badge bg-navy-700 text-slate-400 border border-navy-600/50">{transactions.length} records</span>
            </div>

            <input aria-label="Search transactions" value={query} onChange={event => onQueryChange(event.target.value)} placeholder="Search this month" className="input-field p-2 mb-4 text-sm" />
            {error && <p role="alert" className="text-rose-400 text-sm mb-3">{error}</p>}
            {visible.length === 0 ? (
                <div className="text-center py-12">
                    <p className="text-slate-400">{query ? 'No transactions match your search.' : 'No transactions for this month.'}</p>
                    {query && <button type="button" onClick={() => onQueryChange('')} className="mt-2 text-sm text-gold-500 underline underline-offset-2">Clear search</button>}
                </div>
            ) : (
                <ul aria-label="Month’s transactions" tabIndex={0} className="space-y-2 max-h-[50vh] lg:max-h-[28rem] overflow-y-auto overscroll-contain pr-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-500">
                    {visible.map(t => (
                        <li
                            key={t._id}
                            id={`transaction-${t._id}`}
                            ref={t._id === evidenceJump?.transactionId ? evidenceRow : null}
                            tabIndex={-1}
                            className="flex min-w-0 flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-navy-800/40 border border-navy-700/40 hover:border-gold-700/30 focus:outline focus:outline-2 focus:-outline-offset-2 focus:outline-gold-500 group transition-all duration-200"
                        >
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 ${t.type === 'income' ? 'bg-emerald-400/10 text-emerald-400' : 'bg-rose-400/10 text-rose-400'
                                    }`}>
                                    {t.type === 'income' ? '↑' : '↓'}
                                </div>
                                <div className="min-w-0">
                                    <p className="break-words font-semibold text-slate-100 text-sm">{t.text}</p>
                                    <p className="break-words text-xs text-slate-500 mt-0.5">{t.category} · {new Date(t.date).toLocaleDateString('en-IN', { timeZone: 'UTC' })}</p>
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2 ml-auto">
                                <span className={`font-bold text-sm ${t.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {t.type === 'income' ? '+' : '-'}₹{Math.abs(t.amount).toLocaleString('en-IN')}
                                </span>
                                <button type="button" aria-label={`Edit ${t.text} category`} onClick={() => { setEditing(t._id); setCategory(t.category); }} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:text-gold-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-500"><Pencil size={15} /></button>
                                <button
                                    type="button"
                                    onClick={() => removeTransaction(t._id)}
                                    aria-label={`Delete ${t.text} transaction`}
                                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                >
                                    <Trash2 size={15} />
                                </button>
                            </div>
                            {editing === t._id && <div className="flex w-full flex-wrap gap-2 pl-12"><input aria-label="Correct category" value={category} onChange={event => setCategory(event.target.value)} className="input-field p-2 text-sm flex-1" /><button type="button" onClick={() => saveCategory(t._id)} className="gold-btn px-3 py-2 text-sm">Save</button><button type="button" onClick={() => setEditing(null)} className="text-sm text-slate-400 px-2">Cancel</button></div>}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default TransactionList;
