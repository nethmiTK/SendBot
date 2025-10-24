const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const crypto = require('crypto');
const pool = require('../models/db');
const User = require('../models/user');
const Admin = require('../models/admin');
const { OAuth2Client } = require('google-auth-library');
require('dotenv').config();

const userModel = new User(pool);
const adminModel = new Admin(pool);

// Google OAuth client
const client = new OAuth2Client(process.env.VITE_GOOGLE_CLIENT_ID);

// Security configs
const SALT_ROUNDS = parseInt(process.env.SALT_ROUNDS) || 12;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME = 15 * 60 * 1000; // 15 minutes

// ------------------ Utility functions ------------------
const generateToken = (user, role) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign(
    { id: user.id, email: user.email, role: role || 'user' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '30d' }
  );
};

const generateRandomToken = () => crypto.randomBytes(32).toString('hex');

const hashPassword = async (password) => {
  if (!password) throw new Error('Password is required');
  return await bcrypt.hash(password, SALT_ROUNDS);
};

const comparePasswords = async (inputPassword, hashedPassword) => {
  if (!inputPassword || !hashedPassword) return false;
  return await bcrypt.compare(inputPassword, hashedPassword);
};

const errorResponse = (res, statusCode, message, details = null) => {
  return res.status(statusCode).json({
    success: false,
    error: message,
    details: process.env.NODE_ENV === 'development' ? details : undefined
  });
};

const successResponse = (res, data = {}, message = 'Success') => {
  return res.json({
    success: true,
    message,
    data
  });
};

const validatePassword = (password) => {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChars = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  if (password.length < minLength) {
    return { valid: false, message: `Password must be at least ${minLength} characters long` };
  }
  if (!hasUpperCase) return { valid: false, message: 'Password must contain at least one uppercase letter' };
  if (!hasLowerCase) return { valid: false, message: 'Password must contain at least one lowercase letter' };
  if (!hasNumbers) return { valid: false, message: 'Password must contain at least one number' };
  if (!hasSpecialChars) return { valid: false, message: 'Password must contain at least one special character' };

  return { valid: true };
};

// ------------------ REGISTER ------------------
const register = async (req, res) => {
  try {
    const { first_name, last_name, contact_number, username, email, password } = req.body;

    if (!email || !password) {
      return errorResponse(res, 400, 'Email and password are required');
    }

    const existingUser = await userModel.findByEmail(email);
    if (existingUser) {
      return errorResponse(res, 400, 'Email already registered');
    }

    const validation = validatePassword(password);
    if (!validation.valid) {
      return errorResponse(res, 400, validation.message);
    }

    const hashedPassword = await hashPassword(password);

    const newUser = {
      first_name,
      last_name,
      contact_number,
      username,
      email,
      password: hashedPassword,
      provider: 'local'
    };

    const created = await userModel.create(newUser);
    const user = { id: created.insertId, ...newUser };

    const token = generateToken(user);

    return successResponse(res, { token, user }, 'User registered successfully');
  } catch (err) {
    console.error('Register error:', err);
    return errorResponse(res, 500, 'Server error', err.message);
  }
};

// ------------------ LOGIN ------------------
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return errorResponse(res, 400, 'Email and password are required');
    }

    const user = await userModel.findByEmail(email);
    if (!user) {
      return errorResponse(res, 401, 'Invalid email or password');
    }

    if (!user.password) {
      return errorResponse(res, 400, 'Please log in using Google');
    }

    const isMatch = await comparePasswords(password, user.password);
    if (!isMatch) {
      return errorResponse(res, 401, 'Invalid email or password');
    }

    // Check if user is also an admin
    const adminUser = await adminModel.findByEmail(email);
    const userRole = adminUser ? 'admin' : 'user';

    const token = jwt.sign(
      { id: user.id, email: user.email, role: userRole },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '30d' }
    );

    return successResponse(res, { token, user: { ...user, role: userRole } }, 'Login successful');
  } catch (err) {
    console.error('Login error:', err);
    return errorResponse(res, 500, 'Server error', err.message);
  }
};

// ------------------ GET ME ------------------
const getMe = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return errorResponse(res, 401, 'Unauthorized');

    const user = await userModel.findById(userId);
    if (!user) return errorResponse(res, 404, 'User not found');

    return successResponse(res, { user }, 'User profile fetched');
  } catch (err) {
    console.error('GetMe error:', err);
    return errorResponse(res, 500, 'Server error', err.message);
  }
};

// ------------------ UPDATE USER ------------------
const updateUser = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return errorResponse(res, 401, 'Unauthorized');

    const updates = req.body;

    await userModel.update(userId, updates);
    const updatedUser = await userModel.findById(userId);

    return successResponse(res, { user: updatedUser }, 'User updated successfully');
  } catch (err) {
    console.error('UpdateUser error:', err);
    return errorResponse(res, 500, 'Server error', err.message);
  }
};

// ------------------ CHANGE PASSWORD ------------------
const changePassword = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { currentPassword, newPassword } = req.body;

    if (!userId) return errorResponse(res, 401, 'Unauthorized');
    if (!currentPassword || !newPassword) {
      return errorResponse(res, 400, 'Both current and new passwords are required');
    }

    const user = await userModel.findById(userId);
    if (!user) return errorResponse(res, 404, 'User not found');

    const isMatch = await comparePasswords(currentPassword, user.password);
    if (!isMatch) return errorResponse(res, 400, 'Current password is incorrect');

    const validation = validatePassword(newPassword);
    if (!validation.valid) {
      return errorResponse(res, 400, validation.message);
    }

    const hashedPassword = await hashPassword(newPassword);
    await userModel.update(userId, { password: hashedPassword });

    return successResponse(res, {}, 'Password changed successfully');
  } catch (err) {
    console.error('ChangePassword error:', err);
    return errorResponse(res, 500, 'Server error', err.message);
  }
};

// ------------------ GOOGLE LOGIN ------------------
const googleLogin = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) return res.status(400).json({ error: "Google token is required" });

    // Verify token
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.VITE_GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const email = payload.email;

    // Check if user already exists
    let [existingUser] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);

    if (!existingUser.length) {
      // Generate a unique username
      let baseUsername = payload.given_name.toLowerCase() + "_" + payload.family_name.toLowerCase();
      let username = baseUsername;
      let counter = 1;

      while (true) {
        const [rows] = await pool.query("SELECT * FROM users WHERE username = ?", [username]);
        if (!rows.length) break; // username is unique
        username = `${baseUsername}${counter++}`;
      }

      // Insert new user
      const [result] = await pool.query(
        "INSERT INTO users (username, first_name, last_name, email, provider) VALUES (?, ?, ?, ?, ?)",
        [username, payload.given_name, payload.family_name, email, "google"]
      );

      existingUser = [{
        id: result.insertId,
        username,
        first_name: payload.given_name,
        last_name: payload.family_name,
        email,
        provider: "google",
      }];
    }

    // Generate JWT
    const authToken = jwt.sign(
      { id: existingUser[0].id, email: existingUser[0].email, provider: existingUser[0].provider },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.json({
      success: true,
      token: authToken,
      user: existingUser[0],
    });

  } catch (err) {
    console.error("Google login error:", err);
    res.status(400).json({ error: "Google login failed" });
  }
};

// ------------------ ADMIN LOGIN (USERNAME/PASSWORD) ------------------
const adminLogin = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return errorResponse(res, 400, 'Username and password are required');
    }

    // Check if admin exists with this username
    const admin = await adminModel.findByUsername(username);
    if (!admin) {
      return errorResponse(res, 401, 'Invalid username or password');
    }

    if (!admin.password) {
      return errorResponse(res, 400, 'Admin account is not properly configured');
    }

    // Compare passwords
    const isMatch = await comparePasswords(password, admin.password);
    if (!isMatch) {
      return errorResponse(res, 401, 'Invalid username or password');
    }

    // Generate admin token with role='admin'
    const token = jwt.sign(
      { id: admin.id, email: admin.email, username: admin.username, role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '30d' }
    );

    return successResponse(
      res, 
      { 
        token, 
        admin: {
          id: admin.id,
          username: admin.username,
          email: admin.email,
          first_name: admin.first_name,
          last_name: admin.last_name,
          role: 'admin'
        }
      }, 
      'Admin login successful'
    );
  } catch (err) {
    console.error('Admin login error:', err);
    return errorResponse(res, 500, 'Server error', err.message);
  }
};



// ------------------ EXPORT ------------------
module.exports = {
  register,
  login,
  adminLogin,
  getMe,
  updateUser,
  changePassword,
  googleLogin
};
