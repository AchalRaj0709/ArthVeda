import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';

import { buildDemoTransactions, demoBudgets as budgets, demoEmail as email, demoPassword, demoProfile as profile, seedVersion } from '../demo/fixtures.js';

export { buildDemoTransactions };

export const seedDemo = async () => {
    let user = await User.findOne({ email });
    if (!user) user = await User.create({ email, password: demoPassword, ...profile });

    const firstSeed = !user.demoSeededAt;
    // Existing demo data is replaced only by the explicit reset command.
    if (!firstSeed && user.demoSeedVersion !== seedVersion) return;
    if (firstSeed) {
        Object.assign(user, profile);
        if (!(await user.matchPassword(demoPassword))) user.password = demoPassword;
        await user.save();
        await Budget.bulkWrite(budgets.map(([category, amount]) => ({
            updateOne: {
                filter: { user: user.id, category },
                update: { $setOnInsert: { user: user.id, category, amount } },
                upsert: true,
            },
        })));
    }

    const documents = buildDemoTransactions(user.id);
    if (new Set(documents.map(row => row.importKey)).size !== documents.length) throw new Error('Duplicate demo seed keys');
    const result = await Transaction.bulkWrite(documents.map(document => ({
        updateOne: {
            filter: { importKey: document.importKey },
            update: { $setOnInsert: document },
            upsert: true,
        },
    })), { ordered: false });
    if (firstSeed) {
        user.demoSeededAt = new Date();
        user.demoSeedVersion = seedVersion;
        await user.save();
    }
    console.log(`Demo account ready: ${result.upsertedCount} sample transactions added`);
};

const resetDemo = () => mongoose.connection.transaction(async session => {
    const user = await User.findOne({ email }).session(session);
    if (!user) throw new Error(`No demo account found for ${email}`);

    const owner = { user: user._id };
    const documents = buildDemoTransactions(user.id);
    const oldTransactions = await Transaction.deleteMany(owner, { session });
    const oldBudgets = await Budget.deleteMany(owner, { session });
    await Transaction.insertMany(documents, { session });
    await Budget.insertMany(budgets.map(([category, amount]) => ({ ...owner, category, amount })), { session });

    Object.assign(user, profile, { demoSeededAt: new Date(), demoSeedVersion: seedVersion });
    await user.save({ session });

    return {
        removedTransactions: oldTransactions.deletedCount,
        removedBudgets: oldBudgets.deletedCount,
        addedTransactions: documents.length,
        addedBudgets: budgets.length,
    };
});

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
    dotenv.config();
    await connectDB();
    try {
        await Transaction.collection.createIndex({ importKey: 1 }, { unique: true, sparse: true });
        await Budget.collection.createIndex({ user: 1, category: 1 }, { unique: true });
        if (process.argv.includes('--reset')) {
            console.log('Demo data replaced:', await resetDemo());
        } else {
            await seedDemo();
        }
    } finally {
        await mongoose.disconnect();
    }
}
