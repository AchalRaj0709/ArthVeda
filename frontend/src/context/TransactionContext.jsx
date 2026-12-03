import { createContext, useState, useEffect, useContext } from 'react';
import { AuthContext } from './AuthContext';
import axios from 'axios';

export const TransactionContext = createContext();
const emptyRows = [];

export const TransactionProvider = ({ children }) => {
    const [ledger, setLedger] = useState(null);
    const [revision, setRevision] = useState(0);
    const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
    const { user } = useContext(AuthContext);
    const userId = user?._id;
    const reloadTransactions = () => setRevision(previous => previous + 1);

    const current = userId && ledger?.userId === userId && ledger.month === selectedMonth ? ledger : null;
    const loading = Boolean(userId) && current?.revision !== revision;

    useEffect(() => {
        if (!userId) return;
        const controller = new AbortController();
        const request = { userId, month: selectedMonth, revision };

        axios.get('/api/transactions', { params: { month: selectedMonth }, signal: controller.signal })
            .then(({ data }) => {
                if (controller.signal.aborted) return;
                if (!Array.isArray(data.data) || !Array.isArray(data.earlierMonths) || !Array.isArray(data.forecast?.rows)) {
                    throw new Error('Missing transaction data');
                }
                setLedger({ ...request, result: data });
            })
            .catch(error => {
                if (controller.signal.aborted) return;
                setLedger(previous => ({
                    ...request,
                    result: previous?.userId === userId && previous.month === selectedMonth ? previous.result : null,
                    error: error.response?.status === 401 ? 'Your session expired. Sign out and sign in again.' : 'Could not load transactions.',
                }));
            });

        return () => controller.abort();
    }, [userId, selectedMonth, revision]);

    // Add transaction
    const addTransaction = async (transaction) => {
        try {
            await axios.post('/api/transactions', transaction);
            reloadTransactions();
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
            reloadTransactions();
            return true;
        } catch (error) {
            console.error('Error deleting transaction:', error.response?.data?.message || error.message);
            return false;
        }
    };

    const updateTransaction = async (id, changes) => {
        try {
            await axios.put(`/api/transactions/${id}`, changes);
            reloadTransactions();
            return true;
        } catch (error) {
            console.error('Error updating transaction:', error.response?.data?.message || error.message);
            return false;
        }
    };

    const importTransactions = async (rows) => {
        const { data } = await axios.post('/api/transactions/import', { transactions: rows });
        reloadTransactions();
        return data;
    };

    return (
        <TransactionContext.Provider value={{
            transactions: current?.result?.data ?? emptyRows,
            earlierMonths: current?.result?.earlierMonths ?? emptyRows,
            forecast: current?.result?.forecast ?? null,
            hasTransactionsData: Boolean(current?.result),
            transactionLoadError: loading ? '' : current?.error,
            selectedMonth, setSelectedMonth, loading, reloadTransactions,
            addTransaction, deleteTransaction, updateTransaction, importTransactions
        }}>
            {children}
        </TransactionContext.Provider>
    );
};
