import { required, baseConfig } from '../../../../shared/env';

export const config = {
  ...baseConfig(3006),
  databaseUrl: required('DATABASE_URL'),
};
