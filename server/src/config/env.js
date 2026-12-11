const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';

if (nodeEnv !== 'test') {
  if (!process.env.MONGO_URI) {
    throw new Error('Missing required environment variable: MONGO_URI');
  }
  if (!process.env.JWT_SECRET) {
    throw new Error('Missing required environment variable: JWT_SECRET');
  }
}

const parseAllowedOrigins = (rawUrl) => {
  if (!rawUrl) return ['http://localhost:5173'];
  return String(rawUrl)
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
};

const clientUrls = parseAllowedOrigins(process.env.CLIENT_URL);

const buildDemoAccount = (prefix, fallbackName, role) => {
  const email = (process.env[`${prefix}_EMAIL`] || '').trim().toLowerCase();
  const password = process.env[`${prefix}_PASSWORD`] || '';
  if (!email || !password) return null;
  return {
    role,
    name: (process.env[`${prefix}_NAME`] || fallbackName).trim(),
    email,
    password,
  };
};

module.exports = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'test-jwt-secret-key',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  clientUrl: clientUrls[0] || 'http://localhost:5173',
  clientUrls,
  demoAccounts: {
    admin: buildDemoAccount('SEED_ADMIN', 'Box Office Admin', 'admin'),
    user: buildDemoAccount('SEED_USER', 'Aniket', 'user'),
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_UPLOAD_FOLDER || 'marquee-events',
  },
};
