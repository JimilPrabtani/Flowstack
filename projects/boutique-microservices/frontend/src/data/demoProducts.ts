import { Product } from '../types';
import { clothingSizes } from '../config/store';

/**
 * SAMPLE CATALOGUE, shown only when the products API is unreachable or
 * returns an empty list, so this template can be previewed on its own.
 * Replace with real API products (or delete the fallback in
 * services/productService.ts) before launch. Prices, ratings and reviews
 * below are sample content for design purposes.
 */

const img = (id: string, w = 900) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const defaultColors = [
  { name: 'Ecru', hex: '#e8e2d4' },
  { name: 'Charcoal', hex: '#3a3a36' },
  { name: 'Olive', hex: '#6b6f57' },
];

const p = (partial: Partial<Product> & Pick<Product, 'id' | 'name'>): Product => ({
  description: '',
  price: 0,
  imageUrl: '',
  category: 'Clothing',
  inventory: 12,
  rating: 4.6,
  reviewCount: 24,
  sizes: clothingSizes,
  colors: defaultColors,
  createdAt: '2026-11-01T00:00:00.000Z',
  ...partial,
});

export const demoProducts: Product[] = [
  p({
    id: 'demo-oversized-wool-coat',
    name: 'Oversized Wool Coat',
    description:
      'A long, softly structured coat in double-faced wool. Falls below the knee with a clean shoulder and generous pockets.',
    price: 248,
    originalPrice: 320,
    imageUrl: img('1539109136881-3be0616acf4b'),
    category: 'Outerwear',
    isNew: true,
    rating: 4.9,
    reviewCount: 41,
    inventory: 14,
    fabric: '78% wool, 22% recycled polyamide',
    care: 'Dry clean only. Store on a wide hanger.',
  }),
  p({
    id: 'demo-denim-shirt-dress',
    name: 'Denim Shirt Dress',
    description:
      'A breezy shirt dress in washed cotton denim. Button front, chest pockets and a gently flared skirt.',
    price: 128,
    imageUrl: img('1591369822096-ffd140ec948f'),
    category: 'Dresses',
    isNew: true,
    rating: 4.7,
    reviewCount: 33,
    inventory: 9,
    fabric: '100% washed cotton denim',
    care: 'Machine wash cold, line dry.',
  }),
  p({
    id: 'demo-relaxed-linen-shirt',
    name: 'Relaxed Linen Shirt',
    description:
      'Breathable European flax with a relaxed body and mother-of-pearl buttons. Pre-washed so it keeps its shape.',
    price: 88,
    originalPrice: 110,
    imageUrl: img('1596755094514-f87e34085b2c'),
    category: 'Shirts',
    rating: 4.5,
    reviewCount: 58,
    inventory: 26,
    fabric: '100% European flax linen',
    care: 'Machine wash cold, line dry.',
  }),
  p({
    id: 'demo-straight-leg-jeans',
    name: 'Straight-Leg Jeans',
    description:
      'High-rise, straight through the leg, in rigid Japanese denim that softens beautifully with wear.',
    price: 118,
    imageUrl: img('1542272604-787c3835535d'),
    category: 'Denim',
    rating: 4.6,
    reviewCount: 87,
    inventory: 31,
    sizes: ['26', '28', '30', '32', '34'],
    fabric: '12oz Japanese selvedge denim',
    care: 'Wash rarely, cold inside out.',
  }),
  p({
    id: 'demo-cashmere-crew-knit',
    name: 'Cashmere Crew Knit',
    description:
      'Featherweight Mongolian cashmere knitted to a fine, even gauge. The sweater you will reach for daily.',
    price: 178,
    originalPrice: 220,
    imageUrl: img('1434389677669-e08b4cac3105'),
    category: 'Knitwear',
    rating: 4.8,
    reviewCount: 64,
    inventory: 18,
    fabric: '100% Mongolian cashmere',
    care: 'Fold to store. Comb gently to remove pilling.',
  }),
  p({
    id: 'demo-leather-biker-jacket',
    name: 'Leather Biker Jacket',
    description:
      'Vegetable-tanned lambskin with a matte finish and minimal hardware. Slim through the body, longer in the sleeve.',
    price: 398,
    imageUrl: img('1551028719-00167b16eac5'),
    category: 'Outerwear',
    rating: 4.9,
    reviewCount: 29,
    inventory: 7,
    fabric: '100% vegetable-tanned lambskin',
    care: 'Specialist leather clean only.',
  }),
  p({
    id: 'demo-floral-wrap-dress',
    name: 'Floral Wrap Dress',
    description:
      'A true wrap bodice and fluid midi skirt in soft floral viscose. Ties at the waist, made for long lunches.',
    price: 148,
    imageUrl: img('1496747611176-843222e1e57c'),
    category: 'Dresses',
    rating: 4.6,
    reviewCount: 47,
    inventory: 16,
    fabric: 'Soft floral viscose',
    care: 'Gentle machine wash in a bag.',
  }),
  p({
    id: 'demo-essential-white-tee',
    name: 'Essential White Tee',
    description:
      'Heavyweight organic cotton with a boxy, true-to-size cut. Garment-dyed and pre-shrunk.',
    price: 48,
    imageUrl: img('1521572163474-6864f9cf17ab'),
    category: 'Basics',
    rating: 4.4,
    reviewCount: 132,
    inventory: 84,
    fabric: '220gsm organic cotton',
    care: 'Machine wash warm, tumble dry low.',
  }),
  p({
    id: 'demo-bomber-jacket',
    name: 'Bomber Jacket',
    description:
      'A clean, unstructured bomber in matte twill with ribbed cuffs and a two-way zip. Layers over everything.',
    price: 158,
    originalPrice: 198,
    imageUrl: img('1591047139829-d91aecb6caea'),
    category: 'Outerwear',
    rating: 4.7,
    reviewCount: 38,
    inventory: 11,
    fabric: 'Matte cotton twill, smooth lining',
    care: 'Dry clean sparingly. Rest between wears.',
  }),
  p({
    id: 'demo-everyday-backpack',
    name: 'Everyday Backpack',
    description:
      'A structured canvas backpack that fits a 16-inch laptop, a novel and everything between. Padded straps, zip pockets.',
    price: 148,
    imageUrl: img('1553062407-98eeb64c6a62'),
    category: 'Bags',
    rating: 4.8,
    reviewCount: 52,
    inventory: 13,
    sizes: ['One Size'],
    fabric: 'Recycled canvas with matte hardware',
    care: 'Spot clean. Air dry away from heat.',
  }),
  p({
    id: 'demo-pointed-heels',
    name: 'Pointed Leather Heels',
    description:
      'A sculpted 65mm heel on soft nappa leather, with a padded insole for all-evening wear.',
    price: 188,
    imageUrl: img('1543163521-1bf539c55dd2'),
    category: 'Shoes',
    rating: 4.5,
    reviewCount: 44,
    inventory: 19,
    sizes: ['36', '37', '38', '39', '40', '41'],
    fabric: 'Nappa leather, leather sole',
    care: 'Polish gently. Rest insoles between wears.',
  }),
  p({
    id: 'demo-suede-brogue-shoes',
    name: 'Suede Brogue Shoes',
    description:
      'Soft suede brogues with a leather sole and cushioned insole. Smart enough for tailoring, easy with jeans.',
    price: 168,
    originalPrice: 210,
    imageUrl: img('1560343090-f0409e92791a'),
    category: 'Shoes',
    rating: 4.7,
    reviewCount: 96,
    inventory: 23,
    sizes: ['40', '41', '42', '43', '44', '45'],
    fabric: 'Italian suede, leather sole',
    care: 'Brush gently. Protect from rain.',
  }),
  p({
    id: 'demo-relaxed-hoodie',
    name: 'Relaxed Hoodie',
    description:
      'Brushed-back fleece hoodie with a dropped shoulder and double-layer hood. Garment-washed for softness.',
    price: 78,
    imageUrl: img('1556821840-3a63f95609a7'),
    category: 'Basics',
    isNew: true,
    rating: 4.6,
    reviewCount: 71,
    inventory: 42,
    fabric: '400gsm brushed organic fleece',
    care: 'Machine wash cold, line dry.',
  }),
  p({
    id: 'demo-cat-eye-sunglasses',
    name: 'Cat-Eye Sunglasses',
    description:
      'Hand-polished bio-acetate frames with nylon lenses. Full UV protection, 100% timeless.',
    price: 98,
    imageUrl: img('1572635196237-14b3f281503f'),
    category: 'Accessories',
    rating: 4.4,
    reviewCount: 23,
    inventory: 28,
    sizes: ['One Size'],
    fabric: 'Bio-acetate frame, CR-39 lenses',
    care: 'Store in the provided case.',
  }),
];

/** Fallback imagery for API products that arrive without a photo. */
export const fallbackImageFor = (product: Pick<Product, 'category' | 'name' | 'id'>): string => {
  const byCategory: Record<string, string> = {
    dresses: img('1496747611176-843222e1e57c'),
    outerwear: img('1539109136881-3be0616acf4b'),
    shoes: img('1560343090-f0409e92791a'),
    bags: img('1553062407-98eeb64c6a62'),
    accessories: img('1572635196237-14b3f281503f'),
    knitwear: img('1434389677669-e08b4cac3105'),
    denim: img('1542272604-787c3835535d'),
    shirts: img('1596755094514-f87e34085b2c'),
  };
  const match =
    byCategory[product.category?.toLowerCase()] ??
    demoProducts.find((dp) => dp.name.toLowerCase() === product.name?.toLowerCase())?.imageUrl ??
    img('1445205170230-053b83016050');
  return match;
};
