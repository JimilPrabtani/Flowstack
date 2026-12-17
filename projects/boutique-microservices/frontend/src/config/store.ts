/**
 * STORE CONFIG, the one file a business edits to make this template its own.
 *
 * Change the name, tagline, announcements, offers and contact details here.
 * Colours live in src/theme.ts. Products come from the API; sample products
 * in src/data/demoProducts.ts are only shown when the API has no catalogue
 * yet, so the template can be previewed on its own.
 */

export const storeConfig = {
  name: 'Atelier',
  tagline: 'Minimal clothing, made to last',
  description:
    'Considered everyday clothing in natural fabrics. Free shipping over $75 and 30-day returns, always.',
  email: 'care@atelier.example',
  phone: '+1 (800) 555-0142',
  address: '128 Mercer Street, New York, NY 10012',
  currencySymbol: '$',

  announcements: [
    'Free shipping on orders over $75',
    '30-day easy returns, no questions asked',
    'New season has arrived, shop the edit',
  ],

  freeShippingThreshold: 75,
  standardShipping: 6.95,
  expressShipping: 14.95,
  taxRate: 0.08,
  returnDays: 30,

  /** Demo promo codes. Wire to your discount service before launch. */
  promoCodes: {
    WELCOME10: { percent: 10, label: '10% off your first order' },
  } as Record<string, { percent: number; label: string }>,

  nav: [
    { label: 'New In', href: '/products?sort=newest' },
    { label: 'Dresses', href: '/products?category=Dresses' },
    { label: 'Outerwear', href: '/products?category=Outerwear' },
    { label: 'Basics', href: '/products?category=Basics' },
    { label: 'Shoes', href: '/products?category=Shoes' },
    { label: 'Sale', href: '/products?onSale=true' },
  ],

  popularSearches: ['wool coat', 'linen shirt', 'sneakers', 'silk dress', 'tote'],

  heroImages: [
    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1400&q=80',
    'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1400&q=80',
    'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=1400&q=80',
  ],

  categoryTiles: [
    {
      name: 'Dresses',
      blurb: 'For every plan the day makes',
      image:
        'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Outerwear',
      blurb: 'Coats built for the whole winter',
      image:
        'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Shoes',
      blurb: 'Walk-everywhere staples',
      image:
        'https://images.unsplash.com/photo-1560343090-f0409e92791a?auto=format&fit=crop&w=900&q=80',
    },
    {
      name: 'Bags',
      blurb: 'Carry a little, beautifully',
      image:
        'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
    },
  ],
};

export const formatPrice = (value: number | string | undefined | null): string => {
  const n = typeof value === 'string' ? parseFloat(value) : value ?? 0;
  if (Number.isNaN(n) || !Number.isFinite(n)) return `${storeConfig.currencySymbol}0.00`;
  return `${storeConfig.currencySymbol}${n.toFixed(2)}`;
};

export const clothingSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
