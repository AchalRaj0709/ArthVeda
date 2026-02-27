import { useContext } from 'react';
import { InsightsContext } from '../context/InsightsContext';
import { Activity, AlertTriangle, Lightbulb, ShieldCheck } from 'lucide-react';

const InsightsPanel = () => {
    const { insights, loading } = useContext(InsightsContext);

    if (loading) {
        return <div className="glass-card p-6 h-full flex items-center justify-center text-slate-400 animate-pulse">Analyzing Financial Patterns...</div>;
    }

    const { healthScore, scoreMessage, anomalies, recommendations } = insights;

    // Determine score color
    let scoreColor = '#F87171'; // Red
    let ScoreIcon = AlertTriangle;
    if (healthScore >= 80) { scoreColor = '#34D399'; ScoreIcon = ShieldCheck; } // Green
    else if (healthScore >= 50) { scoreColor = '#FBBF24'; ScoreIcon = Activity; } // Yellow

    return (
        <div className="glass-card p-6 h-full flex flex-col gap-6">

            {/* Header & Score */}
            <div className="flex flex-col md:flex-row gap-6 items-center md:items-start border-b border-navy-700/50 pb-6">

                {/* Radial Score Display */}
                <div className="relative w-32 h-32 flex-shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                        {/* Background Track */}
                        <circle cx="50" cy="50" r="40" fill="transparent" stroke="#162744" strokeWidth="8" />
                        {/* Progress Track */}
                        <circle cx="50" cy="50" r="40" fill="transparent" stroke={scoreColor} strokeWidth="8"
                            strokeDasharray={`${(healthScore / 100) * 251.2} 251.2`}
                            strokeLinecap="round" className="transition-all duration-1000 ease-out"
                        />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-3xl font-black text-slate-100" style={{ color: scoreColor }}>{healthScore}</span>
                        <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-1">Score</span>
                    </div>
                </div>

                <div className="flex flex-col text-center md:text-left pt-2">
                    <div className="flex items-center gap-2 justify-center md:justify-start mb-1">
                        <ScoreIcon size={18} style={{ color: scoreColor }} />
                        <h3 className="text-lg font-bold text-slate-100">Financial Health</h3>
                    </div>
                    <p className="text-slate-400 text-sm leading-relaxed">{scoreMessage}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full">

                {/* AI Recommendations */}
                <div className="flex flex-col">
                    <div className="flex items-center gap-2 mb-3">
                        <div className="w-6 h-6 rounded bg-gold-500/10 flex items-center justify-center">
                            <Lightbulb size={14} className="text-gold-500" />
                        </div>
                        <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">AI Recommendations</h4>
                    </div>

                    {recommendations.length === 0 ? (
                        <p className="text-slate-500 text-sm italic">Need more data to generate insights.</p>
                    ) : (
                        <ul className="space-y-3 flex-1">
                            {recommendations.map((rec, i) => (
                                <li key={i} className="bg-navy-800/40 border border-navy-700/50 rounded-xl p-3 text-sm text-slate-300 flex items-start gap-3">
                                    <span className="text-gold-500 mt-0.5 font-bold text-xs shrink-0">0{i + 1}.</span>
                                    <span>{rec}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {/* Anomaly Detection */}
                <div className="flex flex-col">
                    <div className="flex items-center gap-2 mb-3">
                        <div className="w-6 h-6 rounded bg-rose-500/10 flex items-center justify-center">
                            <AlertTriangle size={14} className="text-rose-400" />
                        </div>
                        <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Unusual Activity</h4>
                    </div>

                    {anomalies.length === 0 ? (
                        <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-4 text-center h-full flex flex-col items-center justify-center gap-2">
                            <ShieldCheck size={24} className="text-emerald-500/50" />
                            <p className="text-emerald-500/70 text-sm">No anomalous spending detected.</p>
                        </div>
                    ) : (
                        <ul className="space-y-3">
                            {anomalies.map((anom) => (
                                <li key={anom.id} className="bg-rose-500/5 border border-rose-500/20 rounded-xl p-3 flex flex-col gap-1">
                                    <div className="flex justify-between items-start">
                                        <span className="font-semibold text-slate-200 text-sm">{anom.text}</span>
                                        <span className="text-rose-400 font-bold text-sm">₹{anom.amount.toLocaleString()}</span>
                                    </div>
                                    <span className="text-xs text-rose-300/70">{anom.reason}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

            </div>
        </div>
    );
};

export default InsightsPanel;
