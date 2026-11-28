import { createContext, useState, useEffect } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

const legacyToken = () => {
    try {
        return JSON.parse(localStorage.getItem('user'))?.token ?? null;
    } catch {
        return null;
    }
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [sessionError, setSessionError] = useState(false);

    const restoreSession = async isActive => {
        setLoading(true);
        setSessionError(false);
        const oldToken = legacyToken();
        for (let attempt = 0; attempt < 4; attempt++) {
            try {
                let data;
                try {
                    ({ data } = await axios.get('/api/auth/profile', { timeout: 20000 }));
                } catch (error) {
                    if (!oldToken || ![401, 403].includes(error.response?.status)) throw error;
                    ({ data } = await axios.post('/api/auth/session', {}, {
                        headers: { Authorization: `Bearer ${oldToken}` },
                        timeout: 20000,
                    }));
                }
                if (isActive()) {
                    localStorage.removeItem('user');
                    setUser(data);
                    setLoading(false);
                }
                return;
            } catch (error) {
                if (!isActive()) return;
                if (error.response?.status === 401 || error.response?.status === 403) {
                    localStorage.removeItem('user');
                    setUser(null);
                    setLoading(false);
                    return;
                }
                if (attempt === 3) {
                    setSessionError(true);
                    setLoading(false);
                    return;
                }
                await new Promise(resolve => setTimeout(resolve, 1000 * 2 ** attempt));
            }
        }
    };

    useEffect(() => {
        let active = true;
        restoreSession(() => active);
        return () => { active = false; };
    }, []);

    const saveUser = (data) => {
        setUser(data);
    };

    // Login
    const login = async (email, password) => {
        try {
            const { data } = await axios.post('/api/auth/login', { email, password });
            saveUser(data);
            return true;
        } catch (error) {
            console.error('Login Error:', error.response?.data?.message || error.message);
            return false;
        }
    };

    // Register
    const register = async (name, email, password) => {
        try {
            const { data } = await axios.post('/api/auth/register', { name, email, password });
            saveUser(data);
            return true;
        } catch (error) {
            console.error('Register Error:', error.response?.data?.message || error.message);
            return false;
        }
    };

    // Update Financial Profile (onboarding)
    const updateProfile = async (profileData) => {
        try {
            const { data } = await axios.put('/api/auth/profile', profileData);
            saveUser(data);
            return true;
        } catch (error) {
            console.error('Profile Update Error:', error.response?.data?.message || error.message);
            return false;
        }
    };

    // Logout
    const logout = async () => {
        try {
            await axios.post('/api/auth/logout');
            setUser(null);
            return true;
        } catch (error) {
            console.error('Logout Error:', error.response?.data?.message || error.message);
            return false;
        }
    };

    return (
        <AuthContext.Provider value={{ user, loading, sessionError, login, register, logout, updateProfile }}>
            {loading ? (
                <div className="min-h-screen flex items-center justify-center bg-navy-950 text-slate-300" role="status">Restoring your session…</div>
            ) : sessionError ? (
                <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-navy-950 px-6 text-center">
                    <h1 className="text-xl font-bold text-slate-100">Could not reach ArthVeda</h1>
                    <p className="text-slate-400">Your session has not been cleared. Try again when the server is available.</p>
                    <button type="button" onClick={() => restoreSession(() => true)} className="gold-btn px-5 py-3">Retry connection</button>
                </div>
            ) : children}
        </AuthContext.Provider>
    );
};
