"use client";
import React, { createContext, useContext, useState, useEffect } from 'react';

type CartItem = {
  slug: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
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

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const savedCart = localStorage.getItem('brownsugar_cart');
    if (savedCart) {
      try {
        setCartItems(JSON.parse(savedCart));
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
      const existing = prev.find(item => item.slug === product.slug);
      // 🔹 Support quantity passed from ProductPage, default to 1
      const qtyToAdd = product.quantity || 1;

      if (existing) {
        return prev.map(item => 
          item.slug === product.slug ? { ...item, quantity: item.quantity + qtyToAdd } : item
        );
      }
      return [...prev, { ...product, quantity: qtyToAdd, price: Number(product.price) }];
    });
  };

  const updateQuantity = (slug: string, delta: number) => {
    setCartItems(prev =>
      prev.flatMap(item => {
        if (item.slug !== slug) return [item];

        const nextQty = item.quantity + delta;

        // 🔹 If quantity would drop below 1, remove item from cart entirely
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

  // 🔹 Count only UNIQUE items in the cart
  const cartCount = cartItems.length; 
  
  // Total money remains based on price * quantity
  const cartTotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  // 🔹 Calculate shipping dynamically: free above 500, else 40 INR (unless empty)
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