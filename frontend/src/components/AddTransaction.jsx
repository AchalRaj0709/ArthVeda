import { useState, useContext } from 'react';
import { TransactionContext } from '../context/TransactionContext';
import { PlusCircle, Tag, DollarSign, Type } from 'lucide-react';

const CATEGORIES = [
    'Food & Dining', 'Transportation', 'Utilities & Bills', 'Shopping',
    'Entertainment', 'Health & Wellness', 'Education', 'Income', 'Other'
];

const AddTransaction = () => {
    const [text, setText] = useState('');
    const [amount, setAmount] = useState('');
    const [type, setType] = useState('expense');
    const [category, setCategory] = useState('');
    const [error, setError] = useState('');
    const { addTransaction } = useContext(TransactionContext);

    const onSubmit = async (e) => {
        e.preventDefault();
        if (!text || !amount) return;
        setError('');
        const success = await addTransaction({ text, amount: +amount, type, category: category || 'Uncategorized' });
        if (success) {
            setText('');
            setAmount('');
            setType('expense');
            setCategory('');
        } else {
            setError('Failed to add transaction. Please try again.');
        }
    };

    return (
        <div className="glass-card p-6 h-full">
            <div className="flex items-center gap-3 mb-5 pb-4 border-b border-navy-700/50">
                <div className="w-8 h-8 rounded-lg bg-gold-700/20 flex items-center justify-center">
                    <PlusCircle size={16} className="text-gold-500" />
                </div>
                <h3 className="text-lg font-bold text-slate-100">New Transaction</h3>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
                <div>
                    <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5">Description</label>
                    <div className="relative">
                        <Type size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                        <input
                            type="text"
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            placeholder="e.g. Zomato Order, Netflix"
                            className="input-field pl-9 pr-3 py-2.5 text-sm"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5">Amount (₹)</label>
                    <div className="relative">
                        <DollarSign size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                        <input
                            type="number"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="0.00"
                            className="input-field pl-9 pr-3 py-2.5 text-sm"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5">Category</label>
                    <div className="relative">
                        <Tag size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 z-10" />
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="input-field pl-9 pr-3 py-2.5 text-sm appearance-none"
                        >
                            <option value="">Auto-detect from description</option>
                            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>
                </div>

                <div>
                    <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5">Type</label>
                    <div className="grid grid-cols-2 gap-2">
                        {['expense', 'income'].map(t => (
                            <button
                                key={t}
                                type="button"
                                onClick={() => setType(t)}
                                className={`py-2.5 rounded-xl text-sm font-semibold capitalize transition-all duration-200 border ${type === t
                                        ? t === 'expense'
                                            ? 'bg-rose-500/20 border-rose-500/50 text-rose-400'
                                            : 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                                        : 'border-navy-600/50 text-slate-500 bg-navy-800/30 hover:border-navy-500'
                                    }`}
                            >
                                {t === 'expense' ? '↓ Expense' : '↑ Income'}
                            </button>
                        ))}
                    </div>
                </div>

                {error && (
                    <p className="text-rose-400 text-xs text-center mt-1">{error}</p>
                )}
                <button type="submit" className="gold-btn w-full flex items-center justify-center gap-2 py-3 text-sm mt-2">
                    <PlusCircle size={16} />
                    Add Transaction
                </button>
            </form>
        </div>
    );
};

export default AddTransaction;
