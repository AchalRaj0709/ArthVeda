import { useContext, useMemo } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts';
import { TransactionContext } from '../context/TransactionContext';

const dayKey = date => date.toISOString().slice(0, 10);
const forecast = transactions => {
    if (transactions.length < 3) return null;
    const today = new Date(); today.setUTCHours(0, 0, 0, 0);
    const flows = new Map();
    let balance = 0;
    for (const transaction of transactions) {
        const day = dayKey(new Date(transaction.date));
        if (day > dayKey(today)) continue;
        const value = transaction.type === 'income' ? transaction.amount : -transaction.amount;
        balance += value;
        flows.set(day, (flows.get(day) || 0) + value);
    }
    const first = new Date(today); first.setUTCDate(first.getUTCDate() - 29);
    const days = Array.from({ length: 30 }, (_, index) => { const date = new Date(first); date.setUTCDate(date.getUTCDate() + index); return dayKey(date); });
    const values = days.map(day => flows.get(day) || 0);
    if (values.every(value => value === 0)) return null;
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    const errors = [];
    for (let index = 14; index < values.length; index++) {
        const prior = values.slice(index - 14, index);
        errors.push(Math.abs(values[index] - prior.reduce((sum, value) => sum + value, 0) / prior.length));
    }
    const dailyError = errors.reduce((sum, value) => sum + value, 0) / errors.length;
    let running = balance - values.reduce((sum, value) => sum + value, 0);
    const points = days.map((day, index) => { running += values[index]; return { day: day.slice(5), actual: running, estimate: index === 29 ? running : null }; });
    for (let step = 1; step <= 7; step++) {
        const date = new Date(today); date.setUTCDate(date.getUTCDate() + step);
        const estimate = balance + average * step;
        points.push({ day: dayKey(date).slice(5), estimate: Math.round(estimate), low: Math.round(estimate - dailyError * step), high: Math.round(estimate + dailyError * step) });
    }
    return { points, average, dailyError };
};

const CalendarForecast = () => {
    const { allTransactions } = useContext(TransactionContext);
    const result = useMemo(() => forecast(allTransactions), [allTransactions]);
    return <section className="glass-card p-6">
        <h3 className="text-lg font-bold text-slate-100">7-day recorded net estimate</h3>
        <p className="text-sm text-slate-400 mb-4">Projects the net of recorded transactions using 30 calendar days of daily flow. This is not a bank balance. The range uses historical daily error.</p>
        {!result ? <p className="text-sm text-slate-500">Add at least three transactions, including one in the last 30 days, to see an estimate.</p> : <>
            <div className="h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={result.points}><CartesianGrid stroke="#1e3358" strokeDasharray="3 3" /><XAxis dataKey="day" stroke="#94a3b8" tick={{ fontSize: 11 }} /><YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} width={58} /><Tooltip formatter={value => `₹${Number(value).toLocaleString('en-IN')}`} /><Legend /><Line type="monotone" dataKey="actual" name="Recorded net" stroke="#e6c371" dot={false} connectNulls={false} /><Line type="monotone" dataKey="estimate" name="Estimate" stroke="#34d399" strokeDasharray="5 5" dot={false} /><Line type="monotone" dataKey="low" name="Lower range" stroke="#64748b" dot={false} /><Line type="monotone" dataKey="high" name="Upper range" stroke="#64748b" dot={false} /></LineChart></ResponsiveContainer></div>
            <p className="text-xs text-slate-500 mt-3">Average daily flow: ₹{result.average.toFixed(0)} · Backtest daily error: ₹{result.dailyError.toFixed(0)}</p>
        </>}
    </section>;
};
export default CalendarForecast;
