import React, { createContext, useContext, useReducer, useEffect, useState, useCallback, ReactNode } from 'react';
import { Product, CartItem } from '../types';

interface CartState {
  items: CartItem[];
  total: number;
  itemCount: number;
}

export interface AddOptions {
  quantity?: number;
  size?: string;
  color?: string;
}

type CartAction =
  | { type: 'ADD_ITEM'; payload: { product: Product; options?: AddOptions } }
  | { type: 'REMOVE_ITEM'; payload: string }
  | { type: 'UPDATE_QUANTITY'; payload: { cartKey: string; quantity: number } }
  | { type: 'CLEAR_CART' }
  | { type: 'HYDRATE'; payload: CartItem[] };

const initialState: CartState = { items: [], total: 0, itemCount: 0 };

export const cartKeyFor = (productId: string, size?: string, color?: string) =>
  `${productId}__${size ?? 'standard'}__${color ?? 'default'}`;

const priceOf = (item: CartItem): number => {
  const price = typeof item.price === 'string' ? parseFloat(item.price as any) : item.price;
  return Number.isFinite(price) ? price : 0;
};

const calculateTotal = (items: CartItem[]): number =>
  items.reduce((sum, item) => sum + priceOf(item) * item.quantity, 0);

const calculateItemCount = (items: CartItem[]): number =>
  items.reduce((count, item) => count + item.quantity, 0);

const withTotals = (items: CartItem[]): CartState => ({
  items,
  total: calculateTotal(items),
  itemCount: calculateItemCount(items),
});

const cartReducer = (state: CartState, action: CartAction): CartState => {
  switch (action.type) {
    case 'HYDRATE':
      return withTotals(action.payload);
    case 'ADD_ITEM': {
      const { product, options } = action.payload;
      const quantity = Math.max(1, options?.quantity ?? 1);
      const size = options?.size ?? product.sizes?.[2] ?? product.sizes?.[0];
      const color = options?.color ?? product.colors?.[0]?.name;
      const key = cartKeyFor(product.id, size, color);
      const stock = product.inventory ?? 99;
      const existing = state.items.find((i) => i.cartKey === key);
      if (existing) {
        return withTotals(
          state.items.map((i) =>
            i.cartKey === key ? { ...i, quantity: Math.min(i.quantity + quantity, stock || 99) } : i,
          ),
        );
      }
      return withTotals([
        ...state.items,
        { ...product, quantity, cartKey: key, selectedSize: size, selectedColor: color },
      ]);
    }
    case 'REMOVE_ITEM':
      return withTotals(state.items.filter((i) => i.cartKey !== action.payload));
    case 'UPDATE_QUANTITY': {
      const { cartKey, quantity } = action.payload;
      if (quantity <= 0) return withTotals(state.items.filter((i) => i.cartKey !== cartKey));
      return withTotals(state.items.map((i) => (i.cartKey === cartKey ? { ...i, quantity } : i)));
    }
    case 'CLEAR_CART':
      return initialState;
    default:
      return state;
  }
};

interface CartContextType extends CartState {
  addItem: (product: Product, options?: AddOptions) => void;
  removeItem: (cartKey: string) => void;
  updateQuantity: (cartKey: string, quantity: number) => void;
  clearCart: () => void;
  drawerOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const STORAGE_KEY = 'atelier-cart';

const normalizeStored = (raw: any): CartItem[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((i) => i && i.id)
    .map((i) => ({
      ...i,
      cartKey: i.cartKey || cartKeyFor(String(i.id), i.selectedSize, i.selectedColor),
      quantity: Math.max(1, i.quantity ?? 1),
    }));
};

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, initialState);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('flowstack-cart');
      if (raw) {
        const items = normalizeStored(JSON.parse(raw));
        if (items.length > 0) dispatch({ type: 'HYDRATE', payload: items });
      }
    } catch {
      // ignore corrupt storage
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    } catch {
      // storage unavailable, cart still works in memory
    }
  }, [state.items]);

  const addItem = useCallback((product: Product, options?: AddOptions) => {
    dispatch({ type: 'ADD_ITEM', payload: { product, options } });
  }, []);
  const removeItem = useCallback((cartKey: string) => dispatch({ type: 'REMOVE_ITEM', payload: cartKey }), []);
  const updateQuantity = useCallback(
    (cartKey: string, quantity: number) => dispatch({ type: 'UPDATE_QUANTITY', payload: { cartKey, quantity } }),
    [],
  );
  const clearCart = useCallback(() => dispatch({ type: 'CLEAR_CART' }), []);
  const openCart = useCallback(() => setDrawerOpen(true), []);
  const closeCart = useCallback(() => setDrawerOpen(false), []);

  return (
    <CartContext.Provider
      value={{ ...state, addItem, removeItem, updateQuantity, clearCart, drawerOpen, openCart, closeCart }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};
