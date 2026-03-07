import { createContext, useState, useEffect } from 'react';
import axios from 'axios';

// Create Context
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Check local storage for user object
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            setUser(JSON.parse(storedUser));
        }
        setLoading(false);
    }, []);

    // Login
    const login = async (email, password) => {
        try {
            const res = await axios.post('/api/auth/login', { email, password });

            setUser(res.data);
            localStorage.setItem('user', JSON.stringify(res.data));
            return true;
        } catch (error) {
            console.error('Login Error:', error.response?.data?.message || error.message);
            return false;
        }
    };

    // Register
    const register = async (name, email, password) => {
        try {
            const res = await axios.post('/api/auth/register', { name, email, password });

            setUser(res.data);
            localStorage.setItem('user', JSON.stringify(res.data));
            return true;
        } catch (error) {
            console.error('Register Error:', error.response?.data?.message || error.message);
            return false;
        }
    };

    // Update Financial Profile (onboarding)
    const updateProfile = async (profileData) => {
        try {
            const res = await axios.put('/api/auth/profile', profileData, {
                headers: { Authorization: `Bearer ${user.token}` }
            });

            const updatedUser = { ...res.data };
            setUser(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));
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
        <AuthContext.Provider value={{ user, login, register, logout, updateProfile, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
