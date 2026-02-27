import { useContext } from 'react';
import { TransactionContext } from '../context/TransactionContext';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { PieChart as PieIcon } from 'lucide-react';

const COLORS = ['#E6C371', '#34D399', '#F87171', '#8892B0', '#EDD26A', '#B8860B', '#A78BFA'];

const CategoryPieChart = () => {
    const { transactions } = useContext(TransactionContext);
    const expenses = transactions.filter(t => t.type === 'expense');

    const categoryTotals = expenses.reduce((acc, cur) => {
        if (!acc[cur.category]) acc[cur.category] = 0;
        acc[cur.category] += cur.amount;
        return acc;
    }, {});
    const data = Object.keys(categoryTotals).map(name => ({ name, value: categoryTotals[name] }));

    return (
        <div className="glass-card p-6 h-full">
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-navy-700/50">
                <div className="w-8 h-8 rounded-lg bg-gold-700/20 flex items-center justify-center">
                    <PieIcon size={16} className="text-gold-500" />
                </div>
                <h3 className="text-lg font-bold text-slate-100">Expense Breakdown</h3>
            </div>

            {data.length === 0 ? (
                <div className="flex items-center justify-center h-56 text-slate-600">No expense data</div>
            ) : (
                <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                        <Pie data={data} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={4} dataKey="value" stroke="none">
                            {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip
                            formatter={(v) => `₹${v.toLocaleString('en-IN')}`}
                            contentStyle={{ backgroundColor: '#0F1E35', border: '1px solid #264472', borderRadius: '12px', color: '#C8D8F0' }}
                        />
                        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '12px', color: '#8898B8', paddingTop: '8px' }} />
                    </PieChart>
                </ResponsiveContainer>
            )}
        </div>
    );
};

export default CategoryPieChart;
