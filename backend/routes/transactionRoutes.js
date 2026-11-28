import express from 'express';
const router = express.Router();
import {
    getTransactions,
    addTransaction,
    deleteTransaction,
    updateTransaction,
    importTransactions
} from '../controllers/transactionController.js';

import { protect } from '../middleware/authMiddleware.js';

router.route('/')
    .get(protect, getTransactions)
    .post(protect, addTransaction);

router.post('/import', protect, importTransactions);

router.route('/:id')
    .delete(protect, deleteTransaction)
    .put(protect, updateTransaction);

export default router;
