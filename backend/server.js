/**
 * backend/server.js
 * Production-ready Express.js server for the Data Redundancy Removal System
 * Cloud deployment ready (Render / Railway / Heroku)
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');

const app = express();

// ─── Connect to MongoDB ────────────────────────────────────────────────────────
connectDB();

// ─── Rate Limiting (Security) ─────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Max 100 requests per IP per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: '⚠️ Too many requests. Please try again later.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
});

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10kb' }));         // Parse JSON bodies
app.use(express.urlencoded({ extended: false }));   // Parse URL-encoded bodies
app.use('/api', limiter);                            // Apply rate limiter to API routes

// ─── Serve Static Frontend ────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, '../frontend')));

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/users', require('./routes/userRoutes'));

// ─── Health Check Endpoint ────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'online',
    system: 'Data Redundancy Removal System',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

// ─── Serve Frontend for SPA routes ───────────────────────────────────────────
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dashboard.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('❌ Unhandled Error:', err.stack);
  res.status(500).json({
    success: false,
    message: 'Internal server error.',
    code: 'UNHANDLED_ERROR',
  });
});

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log('\n══════════════════════════════════════════════');
  console.log('  🛡️  Data Redundancy Removal System');
  console.log('══════════════════════════════════════════════');
  console.log(`  🚀 Server running on port: ${PORT}`);
  console.log(`  🌍 Environment:  ${process.env.NODE_ENV || 'development'}`);
  console.log(`  📡 API Base URL: http://localhost:${PORT}/api`);
  console.log(`  🖥️  Frontend:    http://localhost:${PORT}`);
  console.log('══════════════════════════════════════════════\n');
});

module.exports = app;
