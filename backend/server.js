import dotenv from 'dotenv';
dotenv.config();

const port = process.env.PORT || 5000;
import express from 'express';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import insightsRoutes from './routes/insightsRoutes.js';
import budgetRoutes from './routes/budgetRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import Transaction from './models/Transaction.js';
import Budget from './models/Budget.js';
import { reapExpiredDemoWorkspaces } from './demo/workspaces.js';

await connectDB();
await mongoose.connection.db.collection('login_attempts').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
await mongoose.connection.db.collection('ai_review_requests').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
await Transaction.collection.createIndex({ importKey: 1 }, { unique: true, sparse: true });
await Budget.collection.createIndex({ user: 1, category: 1 }, { unique: true });
const cleanExpiredDemos = () => {
    reapExpiredDemoWorkspaces().catch(error => console.error('Could not remove expired demo workspaces', error));
};
cleanExpiredDemos();
setInterval(cleanExpiredDemos, 10 * 60 * 1000).unref();

const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
    res.set({
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    });
    if (process.env.NODE_ENV === 'production') res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
});
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/insights', insightsRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/review', reviewRoutes);

app.get('/', (req, res) => {
    res.send('ArthVeda API is running...');
});

// Error Handler Middleware
app.use((err, req, res, next) => {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({
        message: statusCode >= 500 ? 'Internal server error' : err.message,
    });
});

app.listen(port, () => {
    console.log(`Server started on port ${port}`);
});
