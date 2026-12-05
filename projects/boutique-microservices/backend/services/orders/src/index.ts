import * as dotenv from 'dotenv';

dotenv.config();

import rateLimit from 'express-rate-limit';
import { config } from './config/env';
import { orderRoutes } from './routes/orders';
import { connectDB } from '../../../shared/db';
import { createServiceApp } from '../../../shared/createApp';

const app = createServiceApp(
  {
    name: 'orders',
    allowedOrigins: config.cors.allowedOrigins,
    jsonLimit: '32kb',
    middleware: [
      rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false }),
    ],
  },
  orderRoutes
);

const startServer = async () => {
  try {
    await connectDB();
    app.listen(config.port, () => {
      console.log(`Orders service listening on port ${config.port} [${config.nodeEnv}]`);
    });
  } catch (error) {
    console.error('Failed to start orders service:', error);
    process.exit(1);
  }
};

startServer();
