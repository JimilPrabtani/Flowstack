import apiClient from './api';
import { Product } from '../types';
import { demoProducts, fallbackImageFor } from '../data/demoProducts';
import { clothingSizes } from '../config/store';

const now = new Date().toISOString();

const num = (v: any): number => {
  const n = typeof v === 'number' ? v : parseFloat(v || '0');
  return Number.isNaN(n) || !Number.isFinite(n) ? 0 : n;
};

const transformProduct = (product: any): Product => {
  const category = product.category || product.category_id || 'Clothing';
  const base: Product = {
    id: String(product.id),
    name: product.name,
    description: product.description || '',
    price: num(product.price),
    originalPrice:
      product.compare_price || product.originalPrice
        ? num(product.compare_price || product.originalPrice)
        : undefined,
    imageUrl: product.image_url || product.imageUrl || '',
    category,
    brand: product.brand || 'Atelier',
    inventory: product.inventory_quantity ?? product.inventory ?? 10,
    rating: product.rating || 4.5,
    reviewCount: product.reviewCount || 0,
    isNew: Boolean(product.is_featured || product.new_arrival || product.isNew),
    discountPercentage: product.discountPercentage,
    createdAt: product.created_at || product.createdAt || now,
    updatedAt: product.updated_at || product.updated_at || now,
    sizes: Array.isArray(product.sizes) && product.sizes.length ? product.sizes : clothingSizes,
    colors: Array.isArray(product.colors) && product.colors.length ? product.colors : undefined,
    fabric: product.materials || product.fabric,
    care: product.care_instructions || product.care,
  };
  if (!base.imageUrl) {
    base.imageUrl = fallbackImageFor(base);
  }
  if (!base.discountPercentage && base.originalPrice && base.originalPrice > base.price) {
    base.discountPercentage = Math.round((1 - base.price / base.originalPrice) * 100);
  }
  return base;
};

/** Parse every catalogue shape the gateway has returned over time. */
const parseList = (apiResponse: any): Product[] | null => {
  if (apiResponse?.success && apiResponse.data?.products) {
    return apiResponse.data.products.map(transformProduct);
  }
  if (Array.isArray(apiResponse)) return apiResponse.map(transformProduct);
  if (apiResponse?.data && Array.isArray(apiResponse.data)) {
    return apiResponse.data.map(transformProduct);
  }
  if (apiResponse?.products && Array.isArray(apiResponse.products)) {
    return apiResponse.products.map(transformProduct);
  }
  return null;
};

export const productService = {
  getAll: async (): Promise<Product[]> => {
    try {
      const response = await apiClient.get('/products');
      const parsed = parseList(response.data);
      // An empty catalogue (fresh install) previews with the sample
      // catalogue so the template is never blank. See data/demoProducts.ts.
      if (parsed && parsed.length > 0) return parsed;
      return demoProducts;
    } catch {
      return demoProducts;
    }
  },

  getById: async (id: string): Promise<Product> => {
    // Sample products (and any id the API no longer knows) resolve locally.
    const local = demoProducts.find((dp) => dp.id === id);
    if (local) return local;
    try {
      const response = await apiClient.get(`/products/${id}`);
      const product = response.data.data || response.data;
      if (product && product.id) {
        return transformProduct(product);
      }
      throw new Error('Product not found in API');
    } catch (error) {
      // Fall back to whatever the catalogue list knows about this id.
      const all = await productService.getAll();
      const found = all.find((p) => p.id === id);
      if (found) return found;
      throw error;
    }
  },
};
