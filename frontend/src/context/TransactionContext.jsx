import { createContext, useState, useEffect, useContext } from 'react';
import { AuthContext } from './AuthContext';
import axios from 'axios';

export const TransactionContext = createContext();

export const TransactionProvider = ({ children }) => {
    const [allTransactions, setAllTransactions] = useState([]);
    const [selectedMonth, setSelectedMonth] = useState(() => {
        const today = new Date();
        return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    });
    const [loading, setLoading] = useState(true);
    const { user } = useContext(AuthContext);

    // Fetch transactions whenever user changes
    useEffect(() => {
        const fetchTransactions = async () => {
            if (!user) {
                setAllTransactions([]);
                setLoading(false);
                return;
            }
            try {
                const { data } = await axios.get('/api/transactions');
                setAllTransactions(data.data || []);
            } catch (error) {
                console.error('Error fetching transactions:', error.response?.data?.message || error.message);
                setAllTransactions([]);
            } finally {
                setLoading(false);
            }
        };
        fetchTransactions();
    }, [user]);

    // Add transaction
    const addTransaction = async (transaction) => {
        try {
            const { data } = await axios.post('/api/transactions', transaction);
            setAllTransactions(prev => [data.data, ...prev]);
            return true;
        } catch (error) {
            console.error('Error adding transaction:', error.response?.data?.message || error.message);
            return false;
        }
    };

    // Delete transaction
    const deleteTransaction = async (id) => {
        try {
            await axios.delete(`/api/transactions/${id}`);
            setAllTransactions(prev => prev.filter(t => t._id !== id));
        } catch (error) {
            console.error('Error deleting transaction:', error.response?.data?.message || error.message);
        }
    };

    const updateTransaction = async (id, changes) => {
        try {
            const { data } = await axios.put(`/api/transactions/${id}`, changes);
            setAllTransactions(prev => prev.map(t => t._id === id ? data.data : t));
            return true;
        } catch (error) {
            console.error('Error updating transaction:', error.response?.data?.message || error.message);
            return false;
        }
    };

    const importTransactions = async (rows) => {
        const totals = { imported: 0, duplicates: 0 };
        for (let i = 0; i < rows.length; i += 500) {
            const { data } = await axios.post('/api/transactions/import', { transactions: rows.slice(i, i + 500) });
            totals.imported += data.imported;
            totals.duplicates += data.duplicates;
        }
        const { data } = await axios.get('/api/transactions');
        setAllTransactions(data.data || []);
        return totals;
    };

    const transactions = allTransactions.filter(t => new Date(t.date).toISOString().slice(0, 7) === selectedMonth);

    return (
        <TransactionContext.Provider value={{
            transactions, allTransactions, selectedMonth, setSelectedMonth, loading,
            addTransaction, deleteTransaction, updateTransaction, importTransactions
        }}>
            {children}
        </TransactionContext.Provider>
    );
};
