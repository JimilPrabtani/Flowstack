import { required, baseConfig } from '../../../../shared/env';

export const config = {
  ...baseConfig(3005),
  databaseUrl: required('DATABASE_URL'),
  productsServiceUrl: required('PRODUCTS_SERVICE_URL'),
};
