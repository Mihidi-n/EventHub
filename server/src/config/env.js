require('dotenv').config();

const env = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/eventhub',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()),
};

if (!env.jwtSecret || env.jwtSecret.startsWith('change_me')) {
  if (env.nodeEnv === 'production') throw new Error('JWT_SECRET must be set to a strong secret in production');
  console.warn('[warn] JWT_SECRET is not set to a real secret. Fine for local dev only.');
  env.jwtSecret = env.jwtSecret || 'dev-only-secret';
}
module.exports = env;
