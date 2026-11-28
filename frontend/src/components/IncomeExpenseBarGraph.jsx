import { useContext } from 'react';
import { TransactionContext } from '../context/TransactionContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { BarChart2 } from 'lucide-react';

const IncomeExpenseBarGraph = () => {
    const { transactions } = useContext(TransactionContext);

    const grouped = transactions.reduce((acc, t) => {
        const d = new Date(t.date);
        const key = `Week ${Math.ceil(d.getUTCDate() / 7)}`;
        if (!acc[key]) acc[key] = { name: key, income: 0, expense: 0 };
        if (t.type === 'income') acc[key].income += t.amount;
        else acc[key].expense += t.amount;
        return acc;
    }, {});
    const data = Object.values(grouped).sort((a, b) => Number(a.name.slice(5)) - Number(b.name.slice(5)));

    return (
        <div className="glass-card p-6 h-full">
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-navy-700/50">
                <div className="w-8 h-8 rounded-lg bg-gold-700/20 flex items-center justify-center">
                    <BarChart2 size={16} className="text-gold-500" />
                </div>
                <h3 className="text-lg font-bold text-slate-100">Income vs Expense</h3>
                <span className="ml-auto text-xs text-slate-500">Selected month</span>
            </div>

            {data.length === 0 ? (
                <div className="flex items-center justify-center h-56 text-slate-600">No data available</div>
            ) : (
                <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#162744" vertical={false} />
                        <XAxis dataKey="name" stroke="transparent" tick={{ fill: '#6878A0', fontSize: 12 }} axisLine={false} tickLine={false} />
                        <YAxis stroke="transparent" tick={{ fill: '#6878A0', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                        <Tooltip
                            contentStyle={{ backgroundColor: '#0F1E35', border: '1px solid #264472', borderRadius: '12px', color: '#C8D8F0' }}
                            formatter={(v) => `₹${v.toLocaleString('en-IN')}`}
                            cursor={{ fill: 'rgba(230, 195, 113, 0.04)' }}
                        />
                        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '12px', color: '#8898B8', paddingTop: '8px' }} />
                        <Bar dataKey="income" name="Income" fill="#34D399" radius={[6, 6, 0, 0]} maxBarSize={36} />
                        <Bar dataKey="expense" name="Expense" fill="#F87171" radius={[6, 6, 0, 0]} maxBarSize={36} />
                    </BarChart>
                </ResponsiveContainer>
            )}
        </div>
    );
};

export default IncomeExpenseBarGraph;
