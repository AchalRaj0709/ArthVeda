import { createContext, useState, useEffect, useContext } from 'react';
import { AuthContext } from './AuthContext';
import { TransactionContext } from './TransactionContext';
import axios from 'axios';

export const InsightsContext = createContext();

export const InsightsProvider = ({ children }) => {
    const [insights, setInsights] = useState({
        healthScore: 0,
        scoreMessage: "Analyzing your finances...",
        anomalies: [],
        recommendations: []
    });
    const [loading, setLoading] = useState(true);
    const { user } = useContext(AuthContext);
    const { transactions } = useContext(TransactionContext);

    // Fetch insights whenever user or transactions change
    useEffect(() => {
        const fetchInsights = async () => {
            if (!user) return;

            try {
                // In a full fullstack app, this would hit the backend:
                // const { data } = await axios.get('/api/insights', { headers: { Authorization: `Bearer ${user.token}` }});
                // setInsights(data.data);

                // For immediate UI feedback with local state while backend isn't linked to context yet:
                const calculateLocalInsights = () => {
                    if (transactions.length === 0) {
                        return {
                            healthScore: 50,
                            scoreMessage: "Start adding your income and expenses to unlock insights.",
                            anomalies: [],
                            recommendations: ["Add your monthly salary", "Track your daily expenses"]
                        };
                    }

                    let totalIncome = 0;
                    let totalExpense = 0;
                    const categoryTotals = {};

                    transactions.forEach(t => {
                        if (t.type === 'income') totalIncome += t.amount;
                        else {
                            totalExpense += Math.abs(t.amount);
                            categoryTotals[t.category] = (categoryTotals[t.category] || 0) + Math.abs(t.amount);
                        }
                    });

                    let healthScore = 70;
                    let scoreMessage = "Good start!";
                    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;

                    if (totalIncome === 0 && totalExpense > 0) {
                        healthScore = 30;
                        scoreMessage = "Warning: High expenses with no recorded income.";
                    } else if (savingsRate >= 50) {
                        healthScore = 95;
                        scoreMessage = "Excellent! You have a phenomenal savings rate.";
                    } else if (savingsRate >= 30) {
                        healthScore = 85;
                        scoreMessage = "Great job! You're saving a healthy portion of your income.";
                    } else if (savingsRate >= 10) {
                        healthScore = 70;
                        scoreMessage = "On track. Try looking for subscriptions to cut to boost your savings.";
                    } else if (savingsRate > 0) {
                        healthScore = 50;
                        scoreMessage = "Caution: Your expenses are very close to your income.";
                    } else {
                        healthScore = 20;
                        scoreMessage = "Critical: You are spending more than you earn.";
                    }

                    const anomalies = [];
                    transactions.forEach(t => {
                        if (t.type === 'expense') {
                            const absAmount = Math.abs(t.amount);
                            if (totalIncome > 0 && absAmount > (totalIncome * 0.5)) {
                                anomalies.push({ id: t._id, text: t.text, amount: absAmount, reason: "Unusually large expense (over 50% of income)" });
                            } else if (totalExpense > 0 && absAmount > (totalExpense * 0.4) && transactions.length > 3) {
                                anomalies.push({ id: t._id, text: t.text, amount: absAmount, reason: "Dominant expense (over 40% of all expenses)" });
                            }
                        }
                    });

                    const recommendations = [];
                    if (categoryTotals['Food & Dining'] > (totalIncome * 0.2)) recommendations.push("Dining expenses are over 20% of your income. Consider cooking at home.");
                    if (categoryTotals['Shopping'] > (totalIncome * 0.25)) recommendations.push("Shopping makes up a large portion of spending. Try a 30-day no-buy challenge.");
                    if (savingsRate < 20 && totalIncome > 0) recommendations.push("Try the 50/30/20 budget rule to increase your savings rate to 20%.");

                    if (recommendations.length === 0 && healthScore >= 80) recommendations.push("Keep up the great work! Consider investing your surplus into index funds.");
                    else if (recommendations.length === 0) recommendations.push("Review your recurring subscriptions to find quick savings.");

                    return { healthScore: Math.round(Math.min(100, Math.max(0, healthScore))), scoreMessage, anomalies: anomalies.slice(0, 3), recommendations: recommendations.slice(0, 3) };
                };

                setInsights(calculateLocalInsights());

            } catch (error) {
                console.error("Error fetching insights", error);
            } finally {
                setLoading(false);
            }
        };

        fetchInsights();
    }, [user, transactions]);

    return (
        <InsightsContext.Provider value={{ insights, loading }}>
            {children}
        </InsightsContext.Provider>
    );
};
