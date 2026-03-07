import User from '../models/User.js';
import jwt from 'jsonwebtoken';

// Generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ message: 'Please add all fields' });
    }

    try {
        const userExists = await User.findOne({ email });

        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const user = await User.create({
            name,
            email,
            password,
        });

        if (user) {
            res.status(201).json({
                _id: user.id,
                name: user.name,
                email: user.email,
                isProfileComplete: user.isProfileComplete,
                monthlySalary: user.monthlySalary,
                savingsGoal: user.savingsGoal,
                occupation: user.occupation,
                currency: user.currency,
                token: generateToken(user._id),
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });

        if (user && (await user.matchPassword(password))) {
            res.json({
                _id: user.id,
                name: user.name,
                email: user.email,
                isProfileComplete: user.isProfileComplete,
                monthlySalary: user.monthlySalary,
                savingsGoal: user.savingsGoal,
                occupation: user.occupation,
                currency: user.currency,
                token: generateToken(user._id),
            });
        } else {
            res.status(401).json({ message: 'Invalid credentials' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
const getUserProfile = async (req, res) => {
    res.status(200).json(req.user);
};

// @desc    Update user financial profile (onboarding)
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const { monthlySalary, savingsGoal, occupation, currency } = req.body;

        user.monthlySalary = monthlySalary || user.monthlySalary;
        user.savingsGoal = savingsGoal || user.savingsGoal;
        user.occupation = occupation || user.occupation;
        user.currency = currency || user.currency;
        user.isProfileComplete = true;

        const updatedUser = await user.save();

        res.json({
            _id: updatedUser.id,
            name: updatedUser.name,
            email: updatedUser.email,
            isProfileComplete: updatedUser.isProfileComplete,
            monthlySalary: updatedUser.monthlySalary,
            savingsGoal: updatedUser.savingsGoal,
            occupation: updatedUser.occupation,
            currency: updatedUser.currency,
            token: generateToken(updatedUser._id),
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export { registerUser, loginUser, getUserProfile, updateProfile };
