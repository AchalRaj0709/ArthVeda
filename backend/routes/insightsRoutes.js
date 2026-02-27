import express from 'express';
const router = express.Router();
import { getInsights } from '../controllers/insightsController.js';
import { protect } from '../middleware/authMiddleware.js';

router.route('/').get(protect, getInsights);

export default router;
