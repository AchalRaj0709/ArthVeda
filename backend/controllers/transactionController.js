import Transaction from '../models/Transaction.js';
import { createHash } from 'node:crypto';

// Simple heuristic auto-categorization based on keywords
const autoCategorize = (text) => {
    const lowerText = text.toLowerCase();

    // Food & Dining
    if (lowerText.match(/(zomato|swiggy|restaurant|cafe|food|pizza|burger|dining|coffee|starbucks)/)) return 'Food & Dining';

    // Transportation
    if (lowerText.match(/(uber|ola|rapido|petrol|fuel|gas|train|flight|bus|metro|auto|cab)/)) return 'Transportation';

    // Utilities & Bills
    if (lowerText.match(/(electricity|water|wifi|broadband|recharge|jio|airtel|vi|bill|emi|rent)/)) return 'Utilities & Bills';

    // Shopping
    if (lowerText.match(/(amazon|flipkart|myntra|clothes|shoes|shopping|mall|dmart)/)) return 'Shopping';

    // Entertainment
    if (lowerText.match(/(netflix|amazon prime|hotstar|spotify|movie|pvr|inox|game|steam)/)) return 'Entertainment';

    // Health & Wellness
    if (lowerText.match(/(pharmacy|apollo|hospital|doctor|clinic|gym|fitness|medicine)/)) return 'Health & Wellness';

    // Income/Salary
    if (lowerText.match(/(salary|credited|bonus|dividend|freelance|upwork|fiverr)/)) return 'Income';

    return 'Other'; // Default fallback
}


// @desc    Get all transactions
// @route   GET /api/transactions
// @access  Private
const getTransactions = async (req, res) => {
    try {
        const transactions = await Transaction.find({ user: req.user.id }).sort({ date: -1 });

        return res.status(200).json({
            success: true,
            count: transactions.length,
            data: transactions
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
}

// @desc    Add transaction
// @route   POST /api/transactions
// @access  Private
const addTransaction = async (req, res) => {
    try {
        const { text, amount, type, category } = req.body;

        // Auto categorize if no category provided or if it's "Uncategorized"/"Other"
        let finalCategory = category;
        if (!finalCategory || finalCategory === 'Uncategorized' || finalCategory === 'Other') {
            finalCategory = autoCategorize(text);
        }

        const transaction = await Transaction.create({
            text,
            amount,
            type,
            category: finalCategory,
            user: req.user.id
        });

        return res.status(201).json({
            success: true,
            data: transaction
        });
    } catch (error) {
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            return res.status(400).json({ success: false, error: messages });
        } else {
            return res.status(500).json({ success: false, error: 'Server Error' });
        }
    }
}

const importTransactions = async (req, res) => {
    const rows = req.body?.transactions;
    if (!Array.isArray(rows) || rows.length === 0 || rows.length > 500) {
        return res.status(400).json({ message: 'Import 1 to 500 transactions at a time.' });
    }
    const documents = [];
    for (const row of rows) {
        if (!row || typeof row !== 'object') return res.status(400).json({ message: 'Import contains an invalid row.' });
        const date = new Date(row.date);
        const amount = Number(row.amount);
        if (typeof row.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== row.date || typeof row.text !== 'string' || !row.text.trim() || row.text.length > 200 || !['income', 'expense'].includes(row.type) || !Number.isFinite(amount) || amount < 0.01) {
            return res.status(400).json({ message: 'Each row needs a description, valid date, positive amount, and type.' });
        }
        const text = row.text.trim();
        const importKey = createHash('sha256').update(JSON.stringify([req.user.id, date.toISOString().slice(0, 10), text.toLowerCase(), amount, row.type])).digest('hex');
        documents.push({ user: req.user.id, text, amount, type: row.type, date, category: typeof row.category === 'string' && row.category.trim() ? row.category.trim() : autoCategorize(text), importKey });
    }
    try {
        const writes = documents.map(document => ({ updateOne: { filter: { importKey: document.importKey }, update: { $setOnInsert: document }, upsert: true } }));
        const result = await Transaction.bulkWrite(writes, { ordered: false });
        return res.json({ imported: result.upsertedCount, duplicates: rows.length - result.upsertedCount });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Import failed. Please try again.' });
    }
};

// @desc    Update transaction
// @route   PUT /api/transactions/:id
// @access  Private
const updateTransaction = async (req, res) => {
    try {
        const transaction = await Transaction.findById(req.params.id);

        if (!transaction) {
            return res.status(404).json({ message: 'Transaction not found' });
        }

        // Check for user
        if (transaction.user.toString() !== req.user.id) {
            return res.status(401).json({ message: 'User not authorized' });
        }

        for (const field of ['text', 'amount', 'type', 'category', 'date']) {
            if (req.body[field] !== undefined) transaction[field] = req.body[field];
        }
        const updatedTransaction = await transaction.save();

        return res.status(200).json({
            success: true,
            data: updatedTransaction
        });

    } catch (error) {
        if (error.name === 'ValidationError') return res.status(400).json({ success: false, error: error.message });
        return res.status(500).json({ success: false, error: 'Server Error' });
    }
}


// @desc    Delete transaction
// @route   DELETE /api/transactions/:id
// @access  Private
const deleteTransaction = async (req, res) => {
    try {
        const transaction = await Transaction.findById(req.params.id);

        if (!transaction) {
            return res.status(404).json({ message: 'Transaction not found' });
        }

        // Check for user
        if (transaction.user.toString() !== req.user.id) {
            return res.status(401).json({ message: 'User not authorized' });
        }

        await transaction.deleteOne();

        return res.status(200).json({
            success: true,
            data: {}
        });

    } catch (error) {
        return res.status(500).json({ success: false, error: 'Server Error' });
    }
}

export { getTransactions, addTransaction, importTransactions, deleteTransaction, updateTransaction };
