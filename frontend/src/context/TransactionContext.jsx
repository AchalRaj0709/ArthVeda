import { createContext, useState, useEffect, useContext } from 'react';
import { AuthContext } from './AuthContext';
import axios from 'axios';

export const TransactionContext = createContext();

export const TransactionProvider = ({ children }) => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user } = useContext(AuthContext);

    // Get dummy transactions for UI testing until backend is linked
    useEffect(() => {
        if (user) {
            setTransactions([
                { _id: '1', text: 'Salary', amount: 50000, type: 'income', category: 'Income', date: new Date().toISOString() },
                { _id: '2', text: 'Zomato Food', amount: 500, type: 'expense', category: 'Food & Dining', date: new Date().toISOString() },
                { _id: '3', text: 'Uber Ride', amount: 300, type: 'expense', category: 'Transportation', date: new Date().toISOString() },
            ]);
        } else {
            setTransactions([]);
        }
        setLoading(false);
    }, [user]);

    // Add transaction
    const addTransaction = async (transaction) => {
        try {
            // Mock backend auto-category logic for UI speed
            const lowerText = transaction.text.toLowerCase();
            let finalCategory = transaction.category || 'Other';
            if (finalCategory === 'Uncategorized' || finalCategory === 'Other') {
                if (lowerText.match(/(zomato|swiggy|restaurant|cafe|food|pizza|burger|dining)/)) finalCategory = 'Food & Dining';
                else if (lowerText.match(/(uber|ola|rapido|petrol|fuel|gas|train|flight)/)) finalCategory = 'Transportation';
                else if (lowerText.match(/(electricity|water|wifi|broadband|recharge)/)) finalCategory = 'Utilities & Bills';
                else if (lowerText.match(/(amazon|flipkart|myntra|clothes|shoes)/)) finalCategory = 'Shopping';
            }

            const newTransaction = {
                _id: Math.random().toString(), // Mock ID
                ...transaction,
                category: finalCategory,
                date: new Date().toISOString()
            };

            setTransactions([newTransaction, ...transactions]);
            return true;
        } catch (error) {
            console.error('Error adding transaction');
            return false;
        }
    }

    // Delete transaction
    const deleteTransaction = async (id) => {
        try {
            setTransactions(transactions.filter(t => t._id !== id));
        } catch (error) {
            console.error('Error deleting transaction');
        }
    }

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
