import * as dotenv from 'dotenv';

dotenv.config();

import rateLimit from 'express-rate-limit';
import { config } from './config/env';
import { userRoutes } from './routes/users';
import { connectDB } from '../../../shared/db';
import { createServiceApp } from '../../../shared/createApp';

const app = createServiceApp(
  {
    name: 'user-service',
    allowedOrigins: config.cors.allowedOrigins,
    jsonLimit: '16kb',
    middleware: [
      rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false }),
    ],
  },
  userRoutes
);

const startServer = async () => {
  try {
    await connectDB();
    app.listen(config.port, () => {
      console.log(`User service listening on port ${config.port} [${config.nodeEnv}]`);
    });
  } catch (error) {
    console.error('Failed to start user service:', error);
    process.exit(1);
  }
};

startServer();
