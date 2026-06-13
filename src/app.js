const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const errorHandler = require('./middlewares/errorHandler');

const authRoutes = require('./routes/v1/auth.routes');
const financeRoutes = require('./routes/v1/finance.routes');

const REQUIRED_ENV = ['DATABASE_URL', 'ALLOWED_EMAIL', 'FRONTEND_URL', 'CLOUDINARY_CLOUD_NAME'];
const missing = REQUIRED_ENV.filter(k => !process.env[k]);
if (missing.length) {
    console.error('[FATAL] Env vars tidak ada:', missing.join(', '));
    process.exit(1);
}

const app = express();

const allowedOrigins = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map(o => o.trim())
    : [];

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error(`CORS: origin tidak diizinkan - ${origin}`));
        }
    },
    credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// Mendaftarkan semua rute dengan awalan /api/v1
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/finance', financeRoutes);

app.use(errorHandler);

module.exports = app;