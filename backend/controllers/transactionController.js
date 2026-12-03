import Transaction from '../models/Transaction.js';
import { Types } from 'mongoose';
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


const shiftUtcMonth = (date, offset) => {
    const shifted = new Date(date);
    shifted.setUTCMonth(shifted.getUTCMonth() + offset);
    return shifted;
};

// GET /api/transactions?month=YYYY-MM includes the bounded dashboard context.
const getTransactions = async (req, res) => {
    const month = req.query?.month;
    if (month !== undefined && (typeof month !== 'string' || !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month))) {
        return res.status(400).json({ message: 'Choose a valid month.' });
    }

    try {
        const owner = { user: req.user.id };
        if (month === undefined) {
            const data = await Transaction.find(owner).sort({ date: -1 });
            return res.json({ success: true, count: data.length, data });
        }

        const start = new Date(`${month}-01T00:00:00.000Z`);
        const end = shiftUtcMonth(start, 1);
        const historyStart = shiftUtcMonth(start, -2);
        const forecastStart = new Date();
        forecastStart.setUTCHours(0, 0, 0, 0);
        forecastStart.setUTCDate(forecastStart.getUTCDate() - 29);
        const forecastEnd = new Date(forecastStart);
        forecastEnd.setUTCDate(forecastEnd.getUTCDate() + 30);

        const [monthRows, forecastRows, [opening]] = await Promise.all([
            Transaction.find({ ...owner, date: { $gte: historyStart, $lt: end } })
                .sort({ date: -1, _id: -1 }).lean(),
            Transaction.find({ ...owner, date: { $gte: forecastStart, $lt: forecastEnd } })
                .select('date type amount').lean(),
            Transaction.aggregate([
                { $match: { user: new Types.ObjectId(req.user.id), date: { $lt: forecastStart } } },
                { $group: {
                    _id: null,
                    count: { $sum: 1 },
                    net: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', { $multiply: ['$amount', -1] }] } },
                } },
            ]),
        ]);
        const data = monthRows.filter(row => row.date >= start);

        return res.json({
            success: true,
            count: data.length,
            data,
            earlierMonths: monthRows.filter(row => row.date < start),
            forecast: {
                start: forecastStart.toISOString(),
                rows: forecastRows,
                openingNet: opening?.net ?? 0,
                openingCount: opening?.count ?? 0,
            },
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

const hashImportKey = (...values) => createHash('sha256').update(JSON.stringify(values)).digest('hex');
const dayKey = date => date.toISOString().slice(0, 10);
const nextDay = date => new Date(date.getTime() + 86_400_000);
const rowMatchKey = row => JSON.stringify([dayKey(row.date), row.text.trim().toLowerCase(), row.amount, row.type]);

const findImportMatches = async (user, documents) => {
    const dates = new Map();
    for (const row of documents) {
        const day = dayKey(row.date);
        if (!dates.has(day)) dates.set(day, { date: row.date, amounts: new Set() });
        dates.get(day).amounts.add(row.amount);
    }
    const stored = await Transaction.find({
        user,
        $or: [
            { importKey: { $in: documents.map(row => row.importKey) } },
            ...Array.from(dates.values(), ({ date, amounts }) => ({
                date: { $gte: date, $lt: nextDay(date) },
                amount: { $in: [...amounts] },
            })),
        ],
    }).select('date text amount type importKey').lean();

    const savedKeys = new Set(stored.map(row => row.importKey));
    const savedSimilar = new Map();
    for (const row of stored) {
        const key = rowMatchKey(row);
        const hasUnreferencedMatch = !row.importKey?.startsWith('statement-ref:');
        savedSimilar.set(key, savedSimilar.get(key) || hasUnreferencedMatch);
    }

    const statementSimilar = new Map();
    for (const row of documents) {
        const key = rowMatchKey(row);
        const group = statementSimilar.get(key) ?? { keys: new Set(), hasUnreferencedRow: false };
        group.keys.add(row.importKey);
        group.hasUnreferencedRow ||= !row.importKey.startsWith('statement-ref:');
        statementSimilar.set(key, group);
    }

    const seenKeys = new Set();
    const matches = [];
    for (const row of documents) {
        const key = rowMatchKey(row);
        const hasReference = row.importKey.startsWith('statement-ref:');
        const group = statementSimilar.get(key);
        if (savedKeys.has(row.importKey)) {
            matches.push({ row: row.sourceRow, kind: 'saved', reason: 'This statement row or bank reference was already imported.' });
        } else if (seenKeys.has(row.importKey)) {
            matches.push({ row: row.sourceRow, kind: 'saved', reason: 'Another selected row has the same bank reference.' });
        } else if (savedSimilar.has(key) && (!hasReference || savedSimilar.get(key))) {
            matches.push({ row: row.sourceRow, kind: 'possible', reason: 'A ledger entry has the same date, description, amount, and type.' });
        } else if (group.keys.size > 1 && (!hasReference || group.hasUnreferencedRow)) {
            matches.push({ row: row.sourceRow, kind: 'possible', source: 'statement', reason: 'Another selected row has the same date, description, amount, and type.' });
        }
        seenKeys.add(row.importKey);
    }
    return matches;
};

const importTransactions = async (req, res) => {
    const rows = req.body?.transactions;
    if (!Array.isArray(rows) || rows.length === 0 || rows.length > 500) {
        return res.status(400).json({ message: 'Import 1 to 500 transactions at a time.' });
    }
    const user = req.user.id;
    const statement = rows[0]?.statement;
    const reviewed = statement !== undefined;
    if (reviewed && (typeof statement !== 'string' || !/^[a-f0-9]{64}$/.test(statement))) {
        return res.status(400).json({ message: 'Invalid statement fingerprint. Choose the CSV again.' });
    }
    if (req.body.preview === true && !reviewed) {
        return res.status(400).json({ message: 'Choose a CSV to check for matching transactions.' });
    }

    const documents = [];
    const sourceRows = new Set();
    const confirmedRows = new Set();
    for (const [index, row] of rows.entries()) {
        const invalidRow = message => res.status(400).json({ message: `Row ${Number.isInteger(row?.sourceRow) ? row.sourceRow : index + 1}: ${message}` });
        if (!row || typeof row !== 'object' || Array.isArray(row)) return invalidRow('Invalid row.');
        if (row.statement !== statement || (reviewed && (!Number.isInteger(row.sourceRow) || row.sourceRow < 1 || row.sourceRow > 500 || sourceRows.has(row.sourceRow)))) {
            return res.status(400).json({ message: 'Invalid statement row. Choose one CSV and try again.' });
        }
        if (row.reference !== undefined && (typeof row.reference !== 'string' || row.reference.trim().length > 120)) {
            return invalidRow('Use a bank reference of at most 120 characters.');
        }
        const date = typeof row.date === 'string' ? new Date(row.date) : new Date(NaN);
        const amount = ['string', 'number'].includes(typeof row.amount) ? Number(row.amount) : NaN;
        if (typeof row.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) || Number.isNaN(date.getTime()) || dayKey(date) !== row.date || typeof row.text !== 'string' || !row.text.trim() || row.text.trim().length > 200 || !['income', 'expense'].includes(row.type) || !Number.isFinite(amount) || amount < 0.01) {
            return invalidRow('Provide a description, valid date, positive amount, and transaction type.');
        }
        const text = row.text.trim();
        const reference = row.reference?.trim();
        let importKey;
        if (!reviewed) {
            importKey = hashImportKey(user, row.date, text.toLowerCase(), amount, row.type);
        } else if (reference) {
            importKey = `statement-ref:${hashImportKey(user, row.date, amount, row.type, reference)}`;
        } else {
            importKey = `statement-row:${hashImportKey(user, statement, row.sourceRow)}`;
        }
        sourceRows.add(row.sourceRow);
        if (row.keepMatch === true) confirmedRows.add(row.sourceRow);
        documents.push({ user, text, amount, type: row.type, date, category: typeof row.category === 'string' && row.category.trim() ? row.category.trim() : autoCategorize(text), importKey, sourceRow: row.sourceRow });
    }
    try {
        if (reviewed) {
            const matches = await findImportMatches(user, documents);
            if (req.body.preview === true) return res.json({ matches });
            if (matches.some(match => match.kind === 'possible' && !confirmedRows.has(match.row))) {
                return res.status(409).json({ message: 'Review possible duplicates before importing.', matches });
            }
        }
        const unique = new Map();
        for (const document of documents) {
            if (!unique.has(document.importKey)) unique.set(document.importKey, document);
        }
        const writes = Array.from(unique.values(), ({ sourceRow, ...document }) => ({
            updateOne: { filter: { user, importKey: document.importKey }, update: { $setOnInsert: document }, upsert: true },
        }));
        const result = await Transaction.bulkWrite(writes, { ordered: false, throwOnValidationError: true }).catch(async error => {
            const failures = error.writeErrors;
            const partialResult = error.result;
            if (!Array.isArray(failures) || !failures.length || !Number.isInteger(partialResult?.upsertedCount) || partialResult.getWriteConcernError?.() || error.mongoose?.validationErrors?.length) throw error;

            // Concurrent retries can race while upserting the same unique key.
            const keys = failures.map(failure => failure.code === 11000 && writes[failure.index]?.updateOne.filter.importKey);
            if (keys.some(key => !key) || await Transaction.countDocuments({ user, importKey: { $in: keys } }) !== keys.length) throw error;
            return partialResult;
        });
        return res.json({ imported: result.upsertedCount, duplicates: rows.length - result.upsertedCount });
    } catch (error) {
        console.error('Statement import failed', error.name, error.code);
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
