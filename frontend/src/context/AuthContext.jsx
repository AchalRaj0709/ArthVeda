import { createContext, useState, useEffect } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

// Read user from localStorage synchronously (runs once at module init)
const getStoredUser = () => {
    try {
        const raw = localStorage.getItem('user');
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};

export const AuthProvider = ({ children }) => {
    // Initialise from localStorage immediately — prevents flash-redirect to login on refresh
    const [user, setUser] = useState(getStoredUser);
    const [loading, setLoading] = useState(true);

    // Helper — always reads the latest token from state
    const authHeader = (currentUser) => {
        const token = currentUser?.token ?? user?.token;
        return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
    };

    // On mount: verify the stored token is still valid with the backend
    useEffect(() => {
        const restoreSession = async () => {
            const stored = getStoredUser();
            if (!stored?.token) {
                setLoading(false);
                return;
            }
            try {
                const { data } = await axios.get('/api/auth/profile', {
                    headers: { Authorization: `Bearer ${stored.token}` }
                });
                // Merge fresh profile data but keep the token
                const refreshed = { ...data, token: stored.token };
                setUser(refreshed);
                localStorage.setItem('user', JSON.stringify(refreshed));
            } catch {
                // Token expired or invalid — log out silently
                setUser(null);
                localStorage.removeItem('user');
            } finally {
                setLoading(false);
            }
        };
        restoreSession();
    }, []);

    const saveUser = (data) => {
        setUser(data);
        localStorage.setItem('user', JSON.stringify(data));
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
            const { data } = await axios.put('/api/auth/profile', profileData, authHeader());
            const updated = { ...data, token: user?.token };
            saveUser(updated);
            return true;
        } catch (error) {
            console.error('Profile Update Error:', error.response?.data?.message || error.message);
            return false;
        }
    };

    // Logout
    const logout = () => {
        setUser(null);
        localStorage.removeItem('user');
    };

    return (
        <AuthContext.Provider value={{ user, loading, authHeader, login, register, logout, updateProfile }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
