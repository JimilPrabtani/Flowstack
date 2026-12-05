import * as dotenv from 'dotenv';

dotenv.config();

// Imported AFTER dotenv so validation sees the loaded values. This throws and
// kills the process if any secret is missing or weak — by design.
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { config } from './config/env';
import { authRoutes } from './routes/auth';
import { connectDB } from '../../../shared/db';
import { createServiceApp } from '../../../shared/createApp';

// Brute-force protection. The old service had none: an attacker could try
// unlimited passwords against /login at full speed.
const authLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.authMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again later.' },
});

const app = createServiceApp(
  {
    name: 'auth',
    allowedOrigins: config.cors.allowedOrigins,
    middleware: [cookieParser()],
    setup: (a) => {
      a.use('/login', authLimiter);
      a.use('/register', authLimiter);
      a.use('/refresh', authLimiter);
    },
  },
  authRoutes
);

const startServer = async () => {
  try {
    await connectDB();
    app.listen(config.port, () => {
      console.log(`Auth service listening on port ${config.port} [${config.nodeEnv}]`);
    });
  } catch (error) {
    console.error('Failed to start auth service:', error);
    process.exit(1);
  }
};

startServer();
