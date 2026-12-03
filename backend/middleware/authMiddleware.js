import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { demoEmail } from '../demo/fixtures.js';

// Protect routes
const protect = async (req, res, next) => {
    const cookie = req.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith('arthveda_session='));
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1] ?? (cookie ? cookie.slice('arthveda_session='.length) : null);
    if (!token) return res.status(401).json({ message: 'Not authorized, no token' });

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return res.status(401).json({ message: 'Not authorized, token failed' });
    }

    let user;
    try {
        user = await User.findById(decoded.id).select('-password');
    } catch (error) {
        return next(error);
    }
    if (!user || user.email === demoEmail || (user.demoExpiresAt && user.demoExpiresAt <= new Date())) {
        return res.status(401).json({ message: 'Not authorized, session unavailable' });
    }
    req.user = user;
    return next();
};

export { protect };
