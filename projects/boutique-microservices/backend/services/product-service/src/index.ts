import rateLimit from 'express-rate-limit';
import { productRoutes } from './routes/products';
import { optionalInt, optionalList } from '../../../shared/env';
import { connectDB } from '../../../shared/db';
import { createServiceApp } from '../../../shared/createApp';

const port = optionalInt('PORT', 3003);

// Defence-in-depth: gateway enforces the strict limit; service has its own
// floor so a direct port-forward cannot bypass rate limiting entirely.
const app = createServiceApp(
  {
    name: 'product-service',
    allowedOrigins: optionalList('CORS_ALLOWED_ORIGINS', 'http://localhost:3000'),
    middleware: [
      rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false }),
    ],
    // Gateway strips /api/products before proxying; the '/api/products'
    // mount keeps direct calls working too.
    mounts: ['/api/products', ''],
  },
  productRoutes
);

const startServer = async () => {
  try {
    await connectDB();
    app.listen(port, () => {
      console.log(`Product service running on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to start product service:', error);
    process.exit(1);
  }
};

startServer();
