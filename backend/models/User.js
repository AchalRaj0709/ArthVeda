import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please add a name']
    },
    email: {
        type: String,
        required: [true, 'Please add an email'],
        unique: true
    },
    password: {
        type: String,
        required: [true, 'Please add a password']
    },
    monthlySalary: {
        type: Number,
        default: 0
    },
    savingsGoal: {
        type: Number,
        default: 0
    },
    occupation: {
        type: String,
        default: ''
    },
    currency: {
        type: String,
        default: 'INR'
    },
    isProfileComplete: {
        type: Boolean,
        default: false
    },
    demoSeededAt: Date,
    demoSeedVersion: Number,
    demoExpiresAt: Date,
}, {
    timestamps: true
});

userSchema.index({ demoExpiresAt: 1 }, { sparse: true });

userSchema.pre('save', async function () {
    if (!this.isModified('password')) {
        return;
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);

export default User;
