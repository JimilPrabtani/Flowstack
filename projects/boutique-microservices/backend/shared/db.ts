import fs from 'fs';
import { Pool } from 'pg';

let pool: Pool;
const RDS_CA_PATH = '/etc/ssl/certs/rds-global-bundle.pem';

export const connectDB = async (): Promise<void> => {
  try {
    // DATABASE_URL is required. The previous fallback used well-known
    // credentials (postgres/password) that would silently connect to the
    // wrong database if env was misconfigured.
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error('[config] DATABASE_URL is required. Refusing to fall back to default credentials.');
    }

    const useSsl = databaseUrl.includes('sslmode=require') || databaseUrl.includes('sslmode=verify-full');
    const ssl = useSsl
      ? {
          rejectUnauthorized: true,
          ...(fs.existsSync(RDS_CA_PATH) ? { ca: fs.readFileSync(RDS_CA_PATH, 'utf8') } : {}),
        }
      : undefined;

    pool = new Pool({
      connectionString: databaseUrl,
      ssl,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    await pool.query('SELECT NOW()');
    console.log('Connected to PostgreSQL database');
  } catch (error) {
    console.error('Database connection failed:', error);
    throw error;
  }
};

export const query = (text: string, params?: any[]): Promise<any> => {
  if (!pool) {
    throw new Error('Database not connected');
  }
  return pool.query(text, params);
};

export const getPool = (): Pool => {
  if (!pool) {
    throw new Error('Database not connected');
  }
  return pool;
};
