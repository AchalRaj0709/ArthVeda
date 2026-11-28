import express from 'express';
import mongoose from 'mongoose';
const router = express.Router();
import { registerUser, loginUser, logoutUser, getUserProfile, migrateSession, updateProfile } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const limitLogin = async (req, res, next) => {
    try {
        const now = Date.now();
        const windowMs = 15 * 60 * 1000;
        const bucket = Math.floor(now / windowMs);
        const record = await mongoose.connection.db.collection('login_attempts').findOneAndUpdate(
            { _id: `${req.ip}:${bucket}` },
            { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((bucket + 2) * windowMs) } },
            { upsert: true, returnDocument: 'after' }
        );
        if (record.count > 10) return res.status(429).json({ message: 'Too many login attempts. Try again later.' });
        next();
    } catch (error) {
        next(error);
    }
};

router.post('/register', registerUser);
router.post('/login', limitLogin, loginUser);
router.post('/logout', logoutUser);
router.post('/session', protect, migrateSession);
router.get('/profile', protect, getUserProfile);
router.put('/profile', protect, updateProfile);

export { limitLogin };
export default router;
