import { randomUUID } from 'node:crypto';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import { buildDemoTransactions, demoBudgets, demoEmail, demoProfile } from './fixtures.js';

const workspaceDomain = '@demo.arthveda.invalid';
const sessionMs = 24 * 60 * 60 * 1000;
const cleanupGraceMs = 60 * 60 * 1000;

export const isReservedDemoEmail = email => {
    const normalized = email.trim().toLowerCase();
    return normalized === demoEmail || normalized.endsWith(workspaceDomain);
};

const deleteDemoWorkspaces = async ownerIds => {
    const scope = { user: { $in: ownerIds } };
    await Transaction.deleteMany(scope);
    await Budget.deleteMany(scope);
    await User.deleteMany({ _id: { $in: ownerIds } });
};

export const createDemoWorkspace = async (now = new Date()) => {
    const user = await User.create({
        ...demoProfile,
        email: randomUUID() + workspaceDomain,
        password: randomUUID(),
        demoExpiresAt: new Date(now.getTime() + sessionMs),
    });
    try {
        await Transaction.insertMany(buildDemoTransactions(user._id, now));
        await Budget.insertMany(demoBudgets.map(([category, amount]) => ({ user: user._id, category, amount })));
        return user;
    } catch (error) {
        try {
            await deleteDemoWorkspaces([user._id]);
        } catch (cleanupError) {
            // Leave the expiring user in place so scheduled cleanup can retry.
            console.error('Could not clean up failed demo workspace', cleanupError);
        }
        throw error;
    }
};

export const reapExpiredDemoWorkspaces = async (now = new Date()) => {
    // Give requests authorized immediately before expiry time to finish writing.
    const cutoff = new Date(now.getTime() - cleanupGraceMs);
    const expired = await User.find({ demoExpiresAt: { $lte: cutoff } })
        .sort({ demoExpiresAt: 1 })
        .limit(100)
        .select('_id')
        .lean();
    if (expired.length) await deleteDemoWorkspaces(expired.map(user => user._id));
};
