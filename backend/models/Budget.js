import mongoose from 'mongoose';

const budgetSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User' },
    category: { type: String, required: true },
    amount: { type: Number, required: true, min: 0.01 },
}, { timestamps: true });

budgetSchema.index({ user: 1, category: 1 }, { unique: true });

export default mongoose.model('Budget', budgetSchema);
