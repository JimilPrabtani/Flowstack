-- Create service-specific databases during Postgres initialization.
--
-- NOTE: these scripts run ONLY when the data volume is empty (first boot).
-- To re-run them: docker compose down -v && docker compose up -d
--
-- The previous version ended with `GRANT ALL PRIVILEGES ON DATABASE x TO postgres;`
-- which hardcoded the role name. Now that POSTGRES_USER comes from .env and is
-- no longer literally "postgres", that grant failed with
-- "role postgres does not exist" and aborted the whole init.
--
-- The grants are unnecessary anyway: CREATE DATABASE runs as POSTGRES_USER, so
-- that role is already the owner with full privileges.

-- Idempotent so the cloud restore job can safely re-run.
SELECT 'CREATE DATABASE auth_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'auth_db')\gexec
SELECT 'CREATE DATABASE products_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'products_db')\gexec
SELECT 'CREATE DATABASE orders_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'orders_db')\gexec
SELECT 'CREATE DATABASE users_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'users_db')\gexec
