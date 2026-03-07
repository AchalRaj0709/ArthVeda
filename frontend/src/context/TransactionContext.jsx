import { createContext, useState, useEffect, useContext } from 'react';
import { AuthContext } from './AuthContext';
import axios from 'axios';

export const TransactionContext = createContext();

export const TransactionProvider = ({ children }) => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user } = useContext(AuthContext);

    // Fetch real transactions from backend
    useEffect(() => {
        const fetchTransactions = async () => {
            if (!user || !user.token) {
                setTransactions([]);
                setLoading(false);
                return;
            }

            try {
                const { data } = await axios.get('/api/transactions', {
                    headers: { Authorization: `Bearer ${user.token}` }
                });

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

    // Add transaction via API
    const addTransaction = async (transaction) => {
        try {
            const { data } = await axios.post('/api/transactions', transaction, {
                headers: { Authorization: `Bearer ${user.token}` }
            });

            setTransactions([data.data, ...transactions]);
            return true;
        } catch (error) {
            console.error('Error adding transaction:', error.response?.data?.message || error.message);
            return false;
        }
    };

    // Delete transaction via API
    const deleteTransaction = async (id) => {
        try {
            await axios.delete(`/api/transactions/${id}`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });

            setTransactions(transactions.filter(t => t._id !== id));
        } catch (error) {
            console.error('Error deleting transaction:', error.response?.data?.message || error.message);
        }
    };

    // Calculations
    const amounts = transactions.map(transaction => transaction.type === 'income' ? transaction.amount : -transaction.amount);

    const balance = amounts.reduce((acc, item) => (acc += item), 0).toFixed(2);

    const income = amounts
        .filter(item => item > 0)
        .reduce((acc, item) => (acc += item), 0)
        .toFixed(2);

    const expense = (amounts
        .filter(item => item < 0)
        .reduce((acc, item) => (acc += item), 0) * -1)
        .toFixed(2);

    return (
        <TransactionContext.Provider value={{
            transactions,
            balance,
            income,
            expense,
            loading,
            addTransaction,
            deleteTransaction
        }}>
            {children}
        </TransactionContext.Provider>
    );
}
