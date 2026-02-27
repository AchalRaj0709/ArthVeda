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
            // Temporarily bypass actual API for smooth UI testing until backend is running
            // const res = await axios.post('/api/auth/login', { email, password });

            const mockUser = {
                _id: '1',
                name: 'Demo User',
                email,
                token: 'mock-jwt-token'
            };

            setUser(mockUser);
            localStorage.setItem('user', JSON.stringify(mockUser));
            return true;
        } catch (error) {
            console.error('Login Error:', error.response?.data?.message || error.message);
            return false;
        }
    };

    // Register
    const register = async (name, email, password) => {
        try {
            // Temporarily bypass actual API
            // const res = await axios.post('/api/auth/register', { name, email, password });

            const mockUser = {
                _id: '2',
                name,
                email,
                token: 'mock-jwt-token'
            };

            setUser(mockUser);
            localStorage.setItem('user', JSON.stringify(mockUser));
            return true;
        } catch (error) {
            console.error('Register Error:', error.response?.data?.message || error.message);
            return false;
        }
    };

    // Logout
    const logout = () => {
        setUser(null);
        localStorage.removeItem('user');
    };

    return (
        <AuthContext.Provider value={{ user, login, register, logout, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
