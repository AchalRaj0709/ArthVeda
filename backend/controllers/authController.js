import User from '../models/User.js';
import jwt from 'jsonwebtoken';

// Generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

const sessionCookie = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api',
    maxAge: 30 * 24 * 60 * 60 * 1000,
});

const startSession = (res, user) => {
    res.cookie('arthveda_session', generateToken(user._id ?? user.id), sessionCookie());
};

const publicProfile = (user) => ({
    _id: user.id,
    name: user.name,
    email: user.email,
    isProfileComplete: user.isProfileComplete,
    monthlySalary: user.monthlySalary,
    savingsGoal: user.savingsGoal,
    occupation: user.occupation,
    currency: user.currency,
});

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.trim() || !password) {
        return res.status(400).json({ message: 'Please add all fields' });
    }
    if (typeof password !== 'string' || password.length < 8) {
        return res.status(400).json({ message: 'Password must be at least 8 characters' });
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
            startSession(res, user);
            res.status(201).json(publicProfile(user));
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ message: 'Email and password are required' });
    }

    try {
        const user = await User.findOne({ email });

        if (user && (await user.matchPassword(password))) {
            startSession(res, user);
            res.json(publicProfile(user));
        } else {
            res.status(401).json({ message: 'Invalid credentials' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
const getUserProfile = async (req, res) => {
    res.status(200).json(publicProfile(req.user));
};

// Exchange a session stored by older frontend versions for an HTTP-only cookie.
const migrateSession = (req, res) => {
    startSession(res, req.user);
    res.status(200).json(publicProfile(req.user));
};

const logoutUser = (req, res) => {
    const { path, sameSite, secure, httpOnly } = sessionCookie();
    res.clearCookie('arthveda_session', { path, sameSite, secure, httpOnly });
    res.status(204).end();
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

        user.monthlySalary = monthlySalary ?? user.monthlySalary;
        user.savingsGoal = savingsGoal ?? user.savingsGoal;
        user.occupation = occupation ?? user.occupation;
        user.currency = currency ?? user.currency;
        user.isProfileComplete = true;

        const updatedUser = await user.save();

        res.json(publicProfile(updatedUser));
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

export { registerUser, loginUser, logoutUser, getUserProfile, migrateSession, updateProfile };
