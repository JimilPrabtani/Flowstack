import express, { NextFunction, Request, RequestHandler, Response, Router } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { metricsMiddleware, setupMetrics } from './metrics';

/**
 * The Express bootstrap every non-gateway service repeated verbatim:
 * trust-proxy, helmet, credentialed CORS allowlist, JSON body limit,
 * metrics, /healthz, JSON 404, and a non-leaking error handler.
 * Service-specific middleware (global limiter, cookies, path limiters)
 * is passed in; the gateway keeps its own bootstrap because it proxies.
 */
export interface ServiceAppOptions {
  name: string;
  allowedOrigins: string[];
  jsonLimit?: string;
  /** Global limiter or other pre-route middleware, run after CORS. */
  middleware?: RequestHandler[];
  /** Mount extra middleware/routes before the service router (e.g. path limiters). */
  setup?: (app: express.Express) => void;
  /** Mount points for the router. Default: [''] */
  mounts?: string[];
}

export function createServiceApp(opts: ServiceAppOptions, routes: Router): express.Express {
  const app = express();

  app.disable('x-powered-by');
  // Required so express-rate-limit and req.ip see the real client address
  // behind the gateway/ingress rather than rate-limiting the proxy itself.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true); // same-origin / server-to-server
        if (opts.allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error(`Origin ${origin} is not allowed by CORS`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  for (const mw of opts.middleware ?? []) app.use(mw);

  app.use(express.json({ limit: opts.jsonLimit ?? '10kb' }));

  setupMetrics(app, { serviceName: opts.name, serviceVersion: '1.0.0' });
  app.use(metricsMiddleware);

  opts.setup?.(app);

  app.get('/healthz', (_req, res) => res.json({ status: 'ok', service: opts.name }));

  for (const mount of opts.mounts ?? ['']) app.use(mount, routes);

  app.use((_req, res) => {
    res.status(404).json({ success: false, error: 'Not found' });
  });

  // Stack traces are logged, never returned to clients.
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error(`[${opts.name}] unhandled error:`, err);
    if (res.headersSent) return;
    res.status(500).json({ success: false, error: 'Internal server error' });
  });

  return app;
}
