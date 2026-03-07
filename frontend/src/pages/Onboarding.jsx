import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Briefcase, IndianRupee, Target, Globe, Sparkles, TrendingUp } from 'lucide-react';

const Onboarding = () => {
    const [monthlySalary, setMonthlySalary] = useState('');
    const [savingsGoal, setSavingsGoal] = useState('');
    const [occupation, setOccupation] = useState('');
    const [currency, setCurrency] = useState('INR');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const { updateProfile, user } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!monthlySalary || !savingsGoal) {
            return setError('Please fill in your salary and savings goal');
        }

        setSubmitting(true);
        const success = await updateProfile({
            monthlySalary: Number(monthlySalary),
            savingsGoal: Number(savingsGoal),
            occupation,
            currency
        });

        if (success) {
            navigate('/dashboard');
        } else {
            setError('Failed to save profile. Please try again.');
        }
        setSubmitting(false);
    };

    return (
        <div className="min-h-screen w-full flex">
            {/* Left Panel */}
            <div className="hidden lg:flex lg:w-1/2 bg-navy-gradient relative overflow-hidden items-center justify-center p-12">
                <div className="absolute top-0 left-0 w-96 h-96 bg-gold-700/10 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl" />
                <div className="absolute bottom-0 right-0 w-96 h-96 bg-gold-600/10 rounded-full translate-x-1/2 translate-y-1/2 blur-3xl" />
                <div className="relative z-10 text-center">
                    <img
                        src="/logo-generated.svg"
                        alt="ArthVeda"
                        className="w-full max-w-md mx-auto mb-8 drop-shadow-2xl"
                        onError={(e) => { e.target.src = '/ArthVeda.png'; }}
                    />
                    <div className="mt-12 grid grid-cols-1 gap-4 text-left max-w-xs mx-auto">
                        {["Personalized financial insights", "Smart budget recommendations", "Goal-based savings tracking"].map(feat => (
                            <div key={feat} className="flex items-center gap-3 text-slate-300">
                                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-gold-600 to-gold-400 flex items-center justify-center flex-shrink-0">
                                    <TrendingUp size={12} className="text-navy-950" />
                                </div>
                                <span className="text-sm">{feat}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right Panel */}
            <div className="flex-1 flex flex-col items-center justify-center p-8 bg-navy-900">
                <div className="w-full max-w-md">
                    <div className="lg:hidden text-center mb-8">
                        <h1 className="text-4xl font-bold"><span className="text-slate-100">Arth</span><span className="text-gold-500">Veda</span></h1>
                    </div>

                    <div className="mb-8">
                        <div className="flex items-center gap-2 mb-2">
                            <Sparkles size={20} className="text-gold-500" />
                            <h2 className="text-3xl font-bold text-slate-100">Welcome, {user?.name}!</h2>
                        </div>
                        <p className="text-slate-400 mt-1">Let's set up your financial profile to get personalized insights</p>
                    </div>

                    <div className="glass-card-gold p-8 rounded-2xl">
                        {error && (
                            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-3 rounded-lg mb-6 text-sm text-center">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label className="block text-slate-300 text-sm font-medium mb-2">Monthly Salary</label>
                                <div className="relative">
                                    <IndianRupee size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                    <input
                                        type="number"
                                        className="input-field pl-10 pr-4 py-3"
                                        placeholder="e.g. 50000"
                                        value={monthlySalary}
                                        onChange={(e) => setMonthlySalary(e.target.value)}
                                        min="0"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-slate-300 text-sm font-medium mb-2">Monthly Savings Goal</label>
                                <div className="relative">
                                    <Target size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                    <input
                                        type="number"
                                        className="input-field pl-10 pr-4 py-3"
                                        placeholder="e.g. 10000"
                                        value={savingsGoal}
                                        onChange={(e) => setSavingsGoal(e.target.value)}
                                        min="0"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-slate-300 text-sm font-medium mb-2">Occupation</label>
                                <div className="relative">
                                    <Briefcase size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                    <input
                                        type="text"
                                        className="input-field pl-10 pr-4 py-3"
                                        placeholder="e.g. Software Engineer"
                                        value={occupation}
                                        onChange={(e) => setOccupation(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-slate-300 text-sm font-medium mb-2">Currency</label>
                                <div className="relative">
                                    <Globe size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                    <select
                                        className="input-field pl-10 pr-4 py-3 appearance-none cursor-pointer"
                                        value={currency}
                                        onChange={(e) => setCurrency(e.target.value)}
                                    >
                                        <option value="INR">₹ INR – Indian Rupee</option>
                                        <option value="USD">$ USD – US Dollar</option>
                                        <option value="EUR">€ EUR – Euro</option>
                                        <option value="GBP">£ GBP – British Pound</option>
                                    </select>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="gold-btn w-full flex items-center justify-center gap-2 py-3 mt-2 disabled:opacity-50"
                            >
                                <Sparkles size={18} />
                                {submitting ? 'Setting up...' : 'Launch My Dashboard'}
                            </button>
                        </form>

                        <p className="mt-5 text-center text-slate-500 text-xs">
                            You can update these details anytime from your profile.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Onboarding;
