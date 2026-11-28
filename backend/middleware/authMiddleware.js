import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Protect routes
const protect = async (req, res, next) => {
    const cookie = req.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith('arthveda_session='));
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1] ?? (cookie ? cookie.slice('arthveda_session='.length) : null);
    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = await User.findById(decoded.id).select('-password');
            if (!req.user) return res.status(401).json({ message: 'Not authorized, user not found' });

            return next();
        } catch (error) {
            console.error(error);
            return res.status(401).json({ message: 'Not authorized, token failed' });
        }
    }

    return res.status(401).json({ message: 'Not authorized, no token' });
};

export { protect };
