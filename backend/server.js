import dotenv from 'dotenv';
dotenv.config();

const port = process.env.PORT || 5000;
import express from 'express';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import insightsRoutes from './routes/insightsRoutes.js';
import User from './models/User.js';

await connectDB();
await mongoose.connection.db.collection('login_attempts').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
if (!(await User.exists({ email: 'achal@gmail.com' }))) {
    await User.create({ name: 'Demo User', email: 'achal@gmail.com', password: 'achal', isProfileComplete: true });
    console.log('Demo account created');
}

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
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false }));

app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/insights', insightsRoutes);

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
