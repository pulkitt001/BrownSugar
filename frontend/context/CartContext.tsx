"use client";
import React, { createContext, useContext, useState, useEffect } from 'react';

export type PackType = 'pack4' | 'pack6';

type CartItem = {
  slug: string;
  productSlug?: string;
  name: string;
  price: number;
  mrp?: number;
  image: string;
  quantity: number;
  packType?: PackType | null;
  id?: string;
};

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: any) => void;
  updateQuantity: (slug: string, delta: number) => void;
  removeFromCart: (slug: string) => void;
  cartCount: number;
  cartTotal: number;
  shippingCharge: number;
  finalTotal: number;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const otherPackSlug = (productSlug: string, packType: PackType) =>
  `${productSlug}__${packType === 'pack4' ? 'pack6' : 'pack4'}`;

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const savedCart = localStorage.getItem('brownsugar_cart');
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        const normalized = Array.isArray(parsed)
          ? parsed.map((item: any) => ({
              ...item,
              image: (item.image || '').replace(/\\/g, '/'),
            }))
          : [];
        setCartItems(normalized);
      } catch (e) {
        console.error("Cart parse error", e);
      }
    }
    setIsInitialized(true);
  }, []);

  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem('brownsugar_cart', JSON.stringify(cartItems));
    }
  }, [cartItems, isInitialized]);

  const addToCart = (product: any) => {
    setCartItems(prev => {
      const packType: PackType | null = product.packType || null;
      const productSlug = product.productSlug || product.slug?.replace(/__(pack4|pack6)$/, '') || product.slug;
      const cartSlug = packType ? `${productSlug}__${packType}` : productSlug;
      const qtyToAdd = product.quantity || 1;
      const image = (product.image || '').replace(/\\/g, '/');
      const replaceQuantity = !!product.replaceQuantity;

      // Only one pack type at a time (pack4 replaces pack6 and vice versa).
      // Single-unit line for the same product is never removed — both can coexist.
      let next = prev;
      if (packType) {
        const rivalSlug = otherPackSlug(productSlug, packType);
        next = prev.filter(item => item.slug !== rivalSlug);
      }

      const existing = next.find(item => item.slug === cartSlug);

      if (existing) {
        return next.map(item =>
          item.slug === cartSlug
            ? {
                ...item,
                quantity: replaceQuantity ? qtyToAdd : item.quantity + qtyToAdd,
                price: Number(product.price),
                mrp: product.mrp != null ? Number(product.mrp) : item.mrp,
                image: image || item.image,
                name: product.name || item.name,
              }
            : item
        );
      }

      return [
        ...next,
        {
          ...product,
          slug: cartSlug,
          productSlug,
          packType,
          quantity: qtyToAdd,
          price: Number(product.price),
          mrp: product.mrp != null ? Number(product.mrp) : undefined,
          image,
        },
      ];
    });
  };

  const updateQuantity = (slug: string, delta: number) => {
    setCartItems(prev =>
      prev.flatMap(item => {
        if (item.slug !== slug) return [item];

        const nextQty = item.quantity + delta;

        if (nextQty < 1) {
          return [];
        }

        return [{ ...item, quantity: nextQty }];
      })
    );
  };

  const removeFromCart = (slug: string) => {
    setCartItems(prev => prev.filter(item => item.slug !== slug));
  };

  const cartCount = cartItems.length;

  const cartTotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  const shippingCharge = (cartTotal > 0 && cartTotal < 500) ? 40 : 0;
  const finalTotal = cartTotal + shippingCharge;

  const clearCart = () => {
    setCartItems([]);
  };

  return (
    <CartContext.Provider value={{ cartItems, addToCart, updateQuantity, removeFromCart, cartCount, cartTotal, shippingCharge, finalTotal, clearCart }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within a CartProvider");
  return context;
};
