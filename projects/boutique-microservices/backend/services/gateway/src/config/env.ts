import { required, optionalInt, baseConfig } from '../../../../shared/env';

const base = baseConfig(3001);

export const config = {
  ...base,
  // Accept either GATEWAY_PORT or PORT. The old code read only GATEWAY_PORT
  // while every manifest set PORT — it worked purely because the hardcoded
  // fallback happened to match the intended port.
  port: optionalInt('GATEWAY_PORT', base.port),

  rateLimit: {
    windowMs: optionalInt('RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
    max: optionalInt('RATE_LIMIT_MAX_REQUESTS', 100),
    authMax: optionalInt('AUTH_RATE_LIMIT_MAX', 5),
  },

  services: {
    auth: required('AUTH_SERVICE_URL'),
    products: required('PRODUCTS_SERVICE_URL'),
    orders: required('ORDERS_SERVICE_URL'),
    users: required('USERS_SERVICE_URL'),
  },
};
