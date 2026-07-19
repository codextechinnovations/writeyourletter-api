require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const letterRoutes = require('./routes/letters');
const aiRoutes = require('./routes/ai');
const chatRoutes = require('./routes/chat');
const clipboardRoutes = require('./routes/clipboard');
const historyRoutes = require('./routes/history');
const subscriptionRoutes = require('./routes/subscription');
const notificationsRoutes = require('./routes/notifications');
const exportRoutes = require('./routes/export');
const versionRoutes = require('./routes/version');
const realtimeRoutes = require('./routes/realtime');
const { errorHandler } = require('./middleware/errorHandler');
const realtimeService = require('./services/realtime');

// Validate required environment variables
const requiredEnvVars = ['MONGO_URI', 'JWT_SECRET'];
const missingEnvVars = requiredEnvVars.filter((key) => !process.env[key]);

if (missingEnvVars.length > 0) {
  console.error(`❌ Missing required environment variables: ${missingEnvVars.join(', ')}`);
  process.exit(1);
}

const app = express();
const server = http.createServer(app);

// Trust proxy headers (required when behind ngrok/reverse proxy for rate limiting)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use(limiter);

// Stricter rate limit for AI endpoints
const aiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 10,
  message: { error: 'Too many AI requests, please slow down.' },
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected'))
  .catch((err) => {
    console.error('❌ MongoDB Connection Error:', err.message);
    process.exit(1);
  });

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/letters', letterRoutes);
app.use('/api/ai', aiLimiter, aiRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/clipboard', clipboardRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/version', versionRoutes);
app.use('/api/realtime', realtimeRoutes);

// Initialize Socket.io for real-time features
realtimeService.init(server);

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'WriteYourLetter API is running' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
