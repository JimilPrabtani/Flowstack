-- =============================================================================
-- Boutique Microservices — local schema initialisation
--
-- Runs once, on first boot, against an empty data volume.
-- Reset with: docker compose down -v && docker compose up -d
-- =============================================================================

-- ============================================================
-- AUTH DB
-- ============================================================
\c auth_db

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    role VARCHAR(50) DEFAULT 'customer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Refresh token registry — required by the auth service.
-- Without this table, register and login return 500 because issuing a session
-- inserts a row here. Added as part of the security remediation: it is what
-- makes logout, token rotation, and stolen-token detection possible.
CREATE TABLE IF NOT EXISTS refresh_tokens (
    jti        UUID PRIMARY KEY,
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    issued_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    revoked_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires ON refresh_tokens(expires_at);

-- NOTE: no seed users.
-- The previous version inserted two accounts with the literal password_hash
-- '$2a$10$placeholder_hash', which is not a valid bcrypt digest — bcrypt.compare
-- errors on it, so those accounts could never log in and only produced 500s.
-- Register a real account through the UI instead.

-- ============================================================
-- PRODUCTS DB
-- ============================================================
\c products_db

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    image_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255),
    description TEXT,
    short_description TEXT,
    sku VARCHAR(100),
    brand VARCHAR(100),
    category_id UUID REFERENCES categories(id),
    price DECIMAL(10,2) NOT NULL,
    compare_price DECIMAL(10,2),
    materials TEXT,
    care_instructions TEXT,
    inventory_quantity INTEGER DEFAULT 0,
    is_featured BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS product_images (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    image_url VARCHAR(500) NOT NULL,
    alt_text VARCHAR(255),
    is_primary BOOLEAN DEFAULT false,
    sort_order INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO categories (id, name, description) VALUES
('10000000-0000-0000-0000-000000000001', 'Dresses', 'Elegant dresses for special occasions'),
('10000000-0000-0000-0000-000000000002', 'Accessories', 'Luxury accessories and fashion items'),
('10000000-0000-0000-0000-000000000003', 'Bags', 'Designer handbags and tote bags'),
('10000000-0000-0000-0000-000000000004', 'Outerwear', 'Coats and jackets'),
('10000000-0000-0000-0000-000000000005', 'Shoes', 'Designer footwear and heels')
ON CONFLICT DO NOTHING;

INSERT INTO products (id, name, slug, description, short_description, sku, brand, category_id, price, compare_price, inventory_quantity, is_featured)
SELECT seed.id::uuid, seed.name, seed.slug, seed.description, seed.short_description, seed.sku, seed.brand,
       seed.category_id::uuid, seed.price, seed.compare_price, seed.inventory_quantity, seed.is_featured
FROM (VALUES
('20000000-0000-0000-0000-000000000001', 'Silk Evening Gown', 'silk-evening-gown',
'Beautiful floor-length gown crafted from premium silk', 'Luxurious silk evening gown', 'LEG-001', 'LUXE BOUTIQUE',
'10000000-0000-0000-0000-000000000001', 1899.00, 2299.00, 15, true),

('20000000-0000-0000-0000-000000000002', 'Cashmere Coat', 'cashmere-coat',
'Elegant wool and cashmere blend coat for winter', 'Warm luxury coat', 'COAT-001', 'LUXE BOUTIQUE',
'10000000-0000-0000-0000-000000000004', 899.00, 1200.00, 20, true),

('20000000-0000-0000-0000-000000000003', 'Leather Handbag', 'leather-handbag',
'Premium Italian leather tote bag', 'Luxury leather tote', 'BAG-001', 'LUXE BOUTIQUE',
'10000000-0000-0000-0000-000000000003', 599.00, 799.00, 25, true),

('20000000-0000-0000-0000-000000000004', 'Diamond Necklace', 'diamond-necklace',
'Stunning diamond pendant necklace', 'Elegant diamond jewelry', 'JWL-001', 'LUXE BOUTIQUE',
'10000000-0000-0000-0000-000000000004', 2999.00, 3999.00, 10, true),

('20000000-0000-0000-0000-000000000005', 'Designer Heels', 'designer-heels',
'Elegant stiletto heels in premium leather', 'Luxury high heels', 'SHOES-001', 'LUXE BOUTIQUE',
'10000000-0000-0000-0000-000000000005', 499.00, 699.00, 18, true)
) AS seed(id, name, slug, description, short_description, sku, brand, category_id, price, compare_price, inventory_quantity, is_featured)
WHERE NOT EXISTS (SELECT FROM products WHERE products.sku = seed.sku)
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- ORDERS DB
-- ============================================================
\c orders_db

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    -- JSONB rather than TEXT: the service stores a structured shipping address.
    shipping_address JSONB,
    -- This column was missing. The orders service inserts payment_status on
    -- every create, so order creation failed with
    -- "column payment_status of relation orders does not exist".
    payment_status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);

CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    product_id VARCHAR(255) NOT NULL,
    quantity INTEGER NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

-- ============================================================
-- USERS DB
--
-- This database previously had NO tables at all, so every /api/users call
-- returned a 500. The user service reads these three.
--
-- KNOWN LIMITATION: accounts are created in auth_db.users, but profiles are
-- read from users_db.users. Nothing synchronises the two, so a freshly
-- registered account has no profile row and /profile returns 404. That is a
-- pre-existing data-model split, not something introduced here — fixing it
-- properly means either sharing one user store or publishing a registration
-- event. See SECURITY-REMEDIATION.md.
-- ============================================================
\c users_db

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    role VARCHAR(50) DEFAULT 'customer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    currency VARCHAR(10) DEFAULT 'USD',
    language VARCHAR(10) DEFAULT 'en',
    newsletter BOOLEAN DEFAULT true,
    promotions BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_preferences_user ON user_preferences(user_id);

CREATE TABLE IF NOT EXISTS addresses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    street VARCHAR(200),
    city VARCHAR(200),
    state VARCHAR(200),
    zip_code VARCHAR(200),
    country VARCHAR(200),
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_addresses_user ON addresses(user_id);
