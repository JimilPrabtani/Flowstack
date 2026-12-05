import apiClient from './api';
import { Product } from '../types';

const now = new Date().toISOString();

const transformProduct = (product: any): Product => ({
  id: String(product.id),
  name: product.name,
  description: product.description,
  price: typeof product.price === 'number' ? product.price : parseFloat(product.price || '0'),
  originalPrice: product.compare_price || product.originalPrice ? parseFloat(product.compare_price || product.originalPrice) : undefined,
  imageUrl: product.image_url || product.imageUrl || '',
  category: product.category || product.category_id || 'General',
  brand: product.brand || 'Flowstack Basics',
  inventory: product.inventory_quantity ?? product.inventory ?? 10,
  rating: product.rating || 4.5,
  reviewCount: product.reviewCount || 10,
  isNew: Boolean(product.is_featured || product.new_arrival || product.isNew),
  discountPercentage: product.discountPercentage,
  createdAt: product.created_at || product.createdAt || now,
  updatedAt: product.updated_at || product.updatedAt || now,
});

export const productService = {
  getAll: async (): Promise<Product[]> => {
    const response = await apiClient.get('/products');
    const apiResponse = response.data;

    if (apiResponse.success && apiResponse.data?.products) {
      return apiResponse.data.products.map(transformProduct);
    }
    if (Array.isArray(apiResponse)) {
      return apiResponse.map(transformProduct);
    }
    if (apiResponse.data && Array.isArray(apiResponse.data)) {
      return apiResponse.data.map(transformProduct);
    }
    return [];
  },

  getById: async (id: string): Promise<Product> => {
    const response = await apiClient.get(`/products/${id}`);
    const product = response.data.data || response.data;
    if (product && product.id) {
      return transformProduct(product);
    }
    throw new Error('Product not found in API');
  },
};
