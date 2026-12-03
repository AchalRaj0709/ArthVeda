import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User',
    },
    text: {
        type: String,
        required: [true, 'Please add a text description']
    },
    amount: {
        type: Number,
        required: [true, 'Please add an amount'],
        min: [0.01, 'Amount must be positive']
    },
    type: {
        type: String,
        enum: ['income', 'expense'],
        required: true
    },
    category: {
        type: String,
        required: [true, 'Please provide a category'],
        default: 'Uncategorized'
    },
    date: {
        type: Date,
        default: Date.now
    },
    importKey: {
        type: String,
        unique: true,
        sparse: true
    }
}, {
    timestamps: true,
});

transactionSchema.index({ user: 1, date: -1, _id: -1 });

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction;
