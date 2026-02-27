import Transaction from '../models/Transaction.js';

// @desc    Get AI Financial Insights & Health Score
// @route   GET /api/insights
// @access  Private
const getInsights = async (req, res) => {
    try {
        const transactions = await Transaction.find({ user: req.user.id });

        if (transactions.length === 0) {
            return res.status(200).json({
                success: true,
                data: {
                    healthScore: 50,
                    scoreMessage: "Start adding your income and expenses to unlock insights.",
                    anomalies: [],
                    recommendations: ["Add your monthly salary", "Track your daily expenses"]
                }
            });
        }

        // 1. Calculate basic metrics
        let totalIncome = 0;
        let totalExpense = 0;
        const categoryTotals = {};

        transactions.forEach(t => {
            if (t.type === 'income') totalIncome += t.amount;
            else {
                totalExpense += Math.abs(t.amount); // Ensure positive absolute value
                categoryTotals[t.category] = (categoryTotals[t.category] || 0) + Math.abs(t.amount);
            }
        });

        // 2. Financial Health Score Logic (0-100)
        let healthScore = 70; // Base score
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

        Math.min(100, Math.max(0, healthScore)); // Clamp between 0-100

        // 3. Simple Anomaly Detection
        // Flags expenses that are > 40% of total expenses, or > 50% of income 
        const anomalies = [];
        transactions.forEach(t => {
            if (t.type === 'expense') {
                const absAmount = Math.abs(t.amount);
                if (totalIncome > 0 && absAmount > (totalIncome * 0.5)) {
                    anomalies.push({
                        id: t._id,
                        text: t.text,
                        amount: absAmount,
                        reason: "Unusually large expense (over 50% of total income)"
                    });
                } else if (totalExpense > 0 && absAmount > (totalExpense * 0.4) && transactions.length > 3) {
                    anomalies.push({
                        id: t._id,
                        text: t.text,
                        amount: absAmount,
                        reason: "Dominant expense (over 40% of all expenses)"
                    });
                }
            }
        });

        // 4. Generate AI-like Recommendations
        const recommendations = [];
        if (categoryTotals['Food & Dining'] > (totalIncome * 0.2)) {
            recommendations.push("Your dining expenses are over 20% of your income. Consider cooking at home more often.");
        }
        if (categoryTotals['Shopping'] > (totalIncome * 0.25)) {
            recommendations.push("Shopping makes up a large portion of your spending. Try a 30-day no-buy challenge.");
        }
        if (savingsRate < 20 && totalIncome > 0) {
            recommendations.push("Try the 50/30/20 budget rule to increase your savings rate to 20%.");
        }
        if (recommendations.length === 0 && healthScore >= 80) {
            recommendations.push("Keep up the great work! Consider investing your surplus into index funds.");
        } else if (recommendations.length === 0) {
            recommendations.push("Review your recurring subscriptions to find quick savings.");
        }


        return res.status(200).json({
            success: true,
            data: {
                healthScore: Math.round(healthScore),
                scoreMessage,
                anomalies: anomalies.slice(0, 3), // Return max 3 anomalies
                recommendations: recommendations.slice(0, 3)
            }
        });

    } catch (error) {
        return res.status(500).json({ success: false, error: 'Server Error' });
    }
}

export { getInsights };
