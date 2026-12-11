const express = require('express');
const compression = require('compression');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const apiRoutes = require('./routes');
const AppError = require('./utils/AppError');
const errorHandler = require('./middlewares/error.middleware');

const app = express();

const isOriginAllowed = (origin) => {
  if (!origin) return true;
  const normalized = origin.replace(/\/+$/, '');
  return env.clientUrls.some((allowed) => {
    if (allowed.includes('*')) {
      const escaped = allowed
        .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '.*');
      return new RegExp(`^${escaped}$`).test(normalized);
    }
    return allowed === normalized;
  });
};

app.set('trust proxy', 1);
app.use(helmet());
app.use(compression({ threshold: 1024 }));
app.use(
  cors({
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      return callback(new AppError(`CORS policy blocked origin: ${origin}`, 403));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '6mb' }));

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'marquee-box-office-api',
    status: 'ok',
    health: '/api/health',
  });
});

app.use('/api', apiRoutes);

app.use((req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
});

app.use(errorHandler);

module.exports = app;
