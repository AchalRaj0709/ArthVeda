import { createContext, useState, useEffect, useContext } from 'react';
import { AuthContext } from './AuthContext';
import axios from 'axios';

export const TransactionContext = createContext();

export const TransactionProvider = ({ children }) => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user, authHeader } = useContext(AuthContext);

    // Fetch transactions whenever user changes
    useEffect(() => {
        const fetchTransactions = async () => {
            if (!user?.token) {
                setTransactions([]);
                setLoading(false);
                return;
            }
            try {
                const { data } = await axios.get('/api/transactions', authHeader());
                setTransactions(data.data || []);
            } catch (error) {
                console.error('Error fetching transactions:', error.response?.data?.message || error.message);
                setTransactions([]);
            } finally {
                setLoading(false);
            }
        };
        fetchTransactions();
    }, [user]);

    // Add transaction
    const addTransaction = async (transaction) => {
        try {
            const { data } = await axios.post('/api/transactions', transaction, authHeader());
            setTransactions(prev => [data.data, ...prev]);
            return true;
        } catch (error) {
            console.error('Error adding transaction:', error.response?.data?.message || error.message);
            return false;
        }
    };

    // Delete transaction
    const deleteTransaction = async (id) => {
        try {
            await axios.delete(`/api/transactions/${id}`, authHeader());
            setTransactions(prev => prev.filter(t => t._id !== id));
        } catch (error) {
            console.error('Error deleting transaction:', error.response?.data?.message || error.message);
        }
    };

    const amounts = transactions.map(t => t.type === 'income' ? t.amount : -t.amount);
    const balance = amounts.reduce((acc, item) => acc + item, 0).toFixed(2);
    const income = amounts.filter(i => i > 0).reduce((acc, i) => acc + i, 0).toFixed(2);
    const expense = (amounts.filter(i => i < 0).reduce((acc, i) => acc + i, 0) * -1).toFixed(2);

    return (
        <TransactionContext.Provider value={{
            transactions, balance, income, expense, loading,
            addTransaction, deleteTransaction
        }}>
            {children}
        </TransactionContext.Provider>
    );
};
