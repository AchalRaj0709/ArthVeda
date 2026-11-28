import express from 'express';
import Budget from '../models/Budget.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);

router.get('/', async (req, res, next) => {
    try { res.json(await Budget.find({ user: req.user.id }).sort({ category: 1 })); }
    catch (error) { next(error); }
});

router.put('/:category', async (req, res, next) => {
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0 || req.params.category.length > 80) return res.status(400).json({ message: 'Enter a positive budget amount.' });
    try {
        const budget = await Budget.findOneAndUpdate(
            { user: req.user.id, category: req.params.category },
            { $set: { amount } },
            { upsert: true, new: true, runValidators: true }
        );
        res.json(budget);
    } catch (error) { next(error); }
});

router.delete('/:category', async (req, res, next) => {
    try {
        await Budget.deleteOne({ user: req.user.id, category: req.params.category });
        res.status(204).end();
    } catch (error) { next(error); }
});

export default router;
