import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { demoCredentials } from '../lib/demoCredentials';
import { LogIn, Mail, Lock, TrendingUp } from 'lucide-react';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!email || !password) return setError('Please fill in all fields');
        const success = await login(email, password);
        if (success) navigate('/dashboard');
        else setError('Invalid credentials');
    };

    return (
        <div className="min-h-screen w-full flex">
            {/* Left Panel */}
            <div className="hidden lg:flex lg:w-1/2 bg-navy-gradient relative overflow-hidden items-center justify-center p-12">
                {/* Decorative circles */}
                <div className="absolute top-0 left-0 w-96 h-96 bg-gold-700/10 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl" />
                <div className="absolute bottom-0 right-0 w-96 h-96 bg-gold-600/10 rounded-full translate-x-1/2 translate-y-1/2 blur-3xl" />
                <div className="relative z-10 text-center">
                    <img
                        src="/logo-generated.svg"
                        alt="ArthVeda"
                        className="w-full max-w-md mx-auto mb-8 drop-shadow-2xl"
                    />
                    <div className="mt-12 grid grid-cols-1 gap-4 text-left max-w-xs mx-auto">
                        {["AI-powered spending insights", "Smart auto-categorization", "Financial health scoring"].map(feat => (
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
                        <h2 className="text-3xl font-bold text-slate-100">Welcome back</h2>
                        <p className="text-slate-400 mt-1">Sign in to your financial dashboard</p>
                    </div>

                    <div className="glass-card-gold p-8 rounded-2xl">
                        {error && (
                            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-3 rounded-lg mb-6 text-sm text-center">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label className="block text-slate-300 text-sm font-medium mb-2">Email Address</label>
                                <div className="relative">
                                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                    <input
                                        type="email"
                                        className="input-field pl-10 pr-4 py-3"
                                        placeholder="you@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-slate-300 text-sm font-medium mb-2">Password</label>
                                <div className="relative">
                                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                    <input
                                        type="password"
                                        className="input-field pl-10 pr-4 py-3"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                </div>
                            </div>

                            <button type="submit" className="gold-btn w-full flex items-center justify-center gap-2 py-3 mt-2">
                                <LogIn size={18} />
                                Sign In
                            </button>
                        </form>
                        <button
                            type="button"
                            onClick={() => {
                                setEmail(demoCredentials.email);
                                setPassword(demoCredentials.password);
                                setError('');
                            }}
                            className="mt-4 w-full text-center text-gold-500 hover:text-gold-400 text-sm font-semibold"
                        >
                            Use demo login
                        </button>

                        <div className="mt-5 flex items-center gap-3">
                            <div className="flex-1 h-px bg-navy-600/70" />
                            <span className="text-slate-500 text-xs">NEW HERE?</span>
                            <div className="flex-1 h-px bg-navy-600/70" />
                        </div>

                        <p className="mt-5 text-center text-slate-400 text-sm">
                            Don't have an account?{' '}
                            <Link to="/register" className="text-gold-500 hover:text-gold-400 font-semibold transition-colors">
                                Create one for free
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
