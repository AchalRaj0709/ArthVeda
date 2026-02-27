import { useContext, useMemo } from 'react';
import { TransactionContext } from '../context/TransactionContext';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
    ReferenceLine, ResponsiveContainer, Area, AreaChart, Legend
} from 'recharts';
import { TrendingUp, BrainCircuit } from 'lucide-react';

// ── Helpers ────────────────────────────────────────────────────────────────────
const fmtAmount = (v) =>
    `₹${Math.abs(v) >= 1_000 ? `${(v / 1000).toFixed(1)}k` : v.toFixed(0)}`;

const fmtDate = (dateStr) => {
    const d = new Date(dateStr);
    return `${d.getDate()}/${d.getMonth() + 1}`;
};

// ── Prediction engine ──────────────────────────────────────────────────────────
function buildForecast(transactions) {
    if (transactions.length === 0) return { chartData: [], trend: 'neutral', pctChange: 0 };

    // Sort transactions by date
    const sorted = [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date));

    // Build daily running balance (actual)
    const dailyMap = {};
    sorted.forEach(t => {
        const key = fmtDate(t.date);
        if (!dailyMap[key]) dailyMap[key] = 0;
        dailyMap[key] += t.type === 'income' ? t.amount : -Math.abs(t.amount);
    });

    const days = Object.keys(dailyMap);
    let runningBalance = 0;
    const actualPoints = days.map(day => {
        runningBalance += dailyMap[day];
        return { day, actual: runningBalance, predicted: null };
    });

    // Calculate average daily net flow over last 7 days
    const recent = actualPoints.slice(-7);
    const dailyDeltas = recent.map((p, i) =>
        i === 0 ? p.actual : p.actual - recent[i - 1].actual
    );
    const avgDailyFlow = dailyDeltas.reduce((a, b) => a + b, 0) / dailyDeltas.length;

    // Project 7 days forward
    const lastBalance = runningBalance;
    const today = new Date();
    const forecastPoints = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(today);
        d.setDate(d.getDate() + i + 1);
        return {
            day: fmtDate(d.toISOString()),
            actual: null,
            predicted: +(lastBalance + avgDailyFlow * (i + 1)).toFixed(2),
        };
    });

    const chartData = [...actualPoints, ...forecastPoints];

    // Trend analysis
    const startBalance = actualPoints[0]?.actual || 0;
    const projectedEnd = forecastPoints[6]?.predicted || lastBalance;
    const pctChange = startBalance !== 0
        ? (((projectedEnd - startBalance) / Math.abs(startBalance)) * 100).toFixed(1)
        : 0;
    const trend = projectedEnd > lastBalance ? 'up' : projectedEnd < lastBalance ? 'down' : 'neutral';

    return { chartData, trend, pctChange, avgDailyFlow };
}

// ── Custom Tooltip ─────────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
        <div style={{
            background: '#0F1E35',
            border: '1px solid #264472',
            borderRadius: '12px',
            padding: '10px 14px',
            fontSize: '13px',
            color: '#C8D8F0',
        }}>
            <p style={{ marginBottom: 4, fontWeight: 600 }}>{label}</p>
            {payload.map((entry, i) => (
                <p key={i} style={{ color: entry.color, margin: '2px 0' }}>
                    {entry.name}: {fmtAmount(entry.value)}
                </p>
            ))}
        </div>
    );
};

// ── Component ──────────────────────────────────────────────────────────────────
const PredictionCurve = () => {
    const { transactions } = useContext(TransactionContext);
    const { chartData, trend, pctChange, avgDailyFlow } = useMemo(
        () => buildForecast(transactions),
        [transactions]
    );

    const trendColor = trend === 'up' ? '#34D399' : trend === 'down' ? '#F87171' : '#FBBF24';
    const trendLabel = trend === 'up' ? '↑ Upward' : trend === 'down' ? '↓ Downward' : '→ Stable';
    const trendMessage = trend === 'up'
        ? 'Your balance is projected to grow. Keep it up!'
        : trend === 'down'
            ? 'Projected shortfall ahead. Consider cutting expenses.'
            : 'Spending and income are balanced. Monitor closely.';

    const todayLabel = fmtDate(new Date().toISOString());

    return (
        <div className="glass-card p-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-navy-700/50">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gold-700/20 flex items-center justify-center">
                        <BrainCircuit size={16} className="text-gold-500" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-slate-100">AI Balance Forecast</h3>
                        <p className="text-xs text-slate-500">Based on your historical spending patterns</p>
                    </div>
                </div>

                {/* Trend badge */}
                <div className="flex items-center gap-4">
                    <div className="text-right">
                        <p className="text-xs text-slate-500 uppercase tracking-wider">7-Day Trend</p>
                        <p className="font-bold text-sm" style={{ color: trendColor }}>
                            {trendLabel} &nbsp;
                            <span className="text-xs font-normal">
                                {pctChange}%
                            </span>
                        </p>
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold"
                        style={{ borderColor: `${trendColor}30`, background: `${trendColor}10`, color: trendColor }}>
                        <TrendingUp size={12} />
                        {fmtAmount(avgDailyFlow || 0)}/day
                    </div>
                </div>
            </div>

            {/* Insight message */}
            <div className="mb-5 px-4 py-3 rounded-xl bg-navy-800/50 border border-navy-700/40 text-sm text-slate-300 flex items-start gap-2">
                <span style={{ color: trendColor, fontSize: '18px', lineHeight: 1 }}>
                    {trend === 'up' ? '🚀' : trend === 'down' ? '⚠️' : '📊'}
                </span>
                <span>{trendMessage}</span>
            </div>

            {/* Chart */}
            {chartData.length === 0 ? (
                <div className="flex items-center justify-center h-64 text-slate-600 text-sm">
                    Add transactions to see your financial forecast.
                </div>
            ) : (
                <ResponsiveContainer width="100%" height={280}>
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                        <defs>
                            <linearGradient id="actualGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#E6C371" stopOpacity={0.25} />
                                <stop offset="95%" stopColor="#E6C371" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="predictedGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={trendColor} stopOpacity={0.2} />
                                <stop offset="95%" stopColor={trendColor} stopOpacity={0} />
                            </linearGradient>
                        </defs>

                        <CartesianGrid strokeDasharray="3 3" stroke="#162744" vertical={false} />
                        <XAxis
                            dataKey="day"
                            stroke="transparent"
                            tick={{ fill: '#6878A0', fontSize: 11 }}
                            axisLine={false}
                            tickLine={false}
                        />
                        <YAxis
                            stroke="transparent"
                            tick={{ fill: '#6878A0', fontSize: 11 }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={fmtAmount}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend
                            iconType="circle"
                            iconSize={8}
                            wrapperStyle={{ fontSize: '12px', color: '#8898B8', paddingTop: '8px' }}
                        />

                        {/* Today divider */}
                        <ReferenceLine
                            x={todayLabel}
                            stroke="#264472"
                            strokeDasharray="4 4"
                            label={{ value: 'Today', position: 'insideTopRight', fill: '#6878A0', fontSize: 10 }}
                        />

                        {/* Actual balance area */}
                        <Area
                            type="monotone"
                            dataKey="actual"
                            name="Actual Balance"
                            stroke="#E6C371"
                            strokeWidth={2.5}
                            fill="url(#actualGrad)"
                            dot={false}
                            activeDot={{ r: 5, fill: '#E6C371', strokeWidth: 0 }}
                            connectNulls={false}
                        />

                        {/* Predicted balance area */}
                        <Area
                            type="monotone"
                            dataKey="predicted"
                            name="Projected Balance"
                            stroke={trendColor}
                            strokeWidth={2}
                            strokeDasharray="6 4"
                            fill="url(#predictedGrad)"
                            dot={false}
                            activeDot={{ r: 5, fill: trendColor, strokeWidth: 0 }}
                            connectNulls={false}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            )}

            <p className="text-xs text-slate-600 text-center mt-3">
                Dashed line = 7-day AI projection based on your average daily net flow of {fmtAmount(avgDailyFlow || 0)}/day
            </p>
        </div>
    );
};

export default PredictionCurve;
