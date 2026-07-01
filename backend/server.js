require('dotenv').config();
const express     = require('express');
const cors        = require('cors');
const helmet      = require('helmet');
const morgan      = require('morgan');
const path        = require('path');
const rateLimit   = require('express-rate-limit');
const connectDB   = require('./config/db');

const app = express();
connectDB();

// ── Security ──
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc:  ["'self'"],
      scriptSrc:   ["'self'", "'unsafe-inline'", "checkout.razorpay.com", "cdn.jsdelivr.net"],
      frameSrc:    ["'self'", "api.razorpay.com", "checkout.razorpay.com"],
      connectSrc:  ["'self'", "api.razorpay.com"],
      styleSrc:    ["'self'", "'unsafe-inline'", "fonts.googleapis.com"],
      fontSrc:     ["'self'", "fonts.gstatic.com"],
      imgSrc:      ["'self'", "data:", "*.razorpay.com"],
    },
  },
}));
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5000', credentials: true }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));

// ── Body Parsing ──
// Webhook needs raw body — parse it first before json middleware
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }), (req, res, next) => {
  if (Buffer.isBuffer(req.body)) req.body = JSON.parse(req.body.toString());
  next();
});
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Logger ──
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));

// ── API Routes ──
app.use('/api/auth',     require('./routes/auth'));
app.use('/api/payments', require('./routes/payments'));

// ── Static Frontend ──
const FE = path.join(__dirname, '../frontend');
app.use(express.static(FE));

const page = (name) => (req, res) => res.sendFile(path.join(FE, 'pages', `${name}.html`));
app.get('/',             page('home'));
app.get('/login',        page('login'));
app.get('/register',     page('register'));
app.get('/dashboard',    page('dashboard'));
app.get('/payment',      page('payment'));
app.get('/success',      page('success'));
app.get('/transactions', page('transactions'));
app.get('*',             page('home'));

// ── Error Handler ──
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: err.message || 'Server error' });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`\n🚀  http://localhost:${PORT}`);
  console.log(`📊  Dashboard   → http://localhost:${PORT}/dashboard`);
  console.log(`💳  Payment demo→ http://localhost:${PORT}/payment\n`);
});