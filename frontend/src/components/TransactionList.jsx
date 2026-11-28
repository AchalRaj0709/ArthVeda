import { useContext } from 'react';
import { TransactionContext } from '../context/TransactionContext';
import { Trash2, List } from 'lucide-react';

const TransactionList = () => {
    const { transactions, deleteTransaction } = useContext(TransactionContext);

    return (
        <div className="glass-card p-6 h-full">
            <div className="flex flex-wrap items-center gap-3 mb-5 pb-4 border-b border-navy-700/50">
                <div className="w-8 h-8 rounded-lg bg-gold-700/20 flex items-center justify-center">
                    <List size={16} className="text-gold-500" />
                </div>
                <h3 className="text-lg font-bold text-slate-100">Recent Transactions</h3>
                <span className="ml-auto badge bg-navy-700 text-slate-400 border border-navy-600/50">{transactions.length} records</span>
            </div>

            {transactions.length === 0 ? (
                <div className="text-center py-12">
                    <p className="text-slate-500">No transactions yet.</p>
                    <p className="text-slate-600 text-sm mt-1">Add your first transaction to get started.</p>
                </div>
            ) : (
                <ul className="space-y-2">
                    {transactions.map(t => (
                        <li
                            key={t._id}
                            className="flex min-w-0 flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-navy-800/40 border border-navy-700/40 hover:border-gold-700/30 group transition-all duration-200"
                        >
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 ${t.type === 'income' ? 'bg-emerald-400/10 text-emerald-400' : 'bg-rose-400/10 text-rose-400'
                                    }`}>
                                    {t.type === 'income' ? '↑' : '↓'}
                                </div>
                                <div className="min-w-0">
                                    <p className="break-words font-semibold text-slate-100 text-sm">{t.text}</p>
                                    <p className="break-words text-xs text-slate-500 mt-0.5">{t.category} · {new Date(t.date).toLocaleDateString('en-IN')}</p>
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2 ml-auto">
                                <span className={`font-bold text-sm ${t.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {t.type === 'income' ? '+' : '-'}₹{Math.abs(t.amount).toLocaleString('en-IN')}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => deleteTransaction(t._id)}
                                    aria-label={`Delete ${t.text} transaction`}
                                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                >
                                    <Trash2 size={15} />
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default TransactionList;
