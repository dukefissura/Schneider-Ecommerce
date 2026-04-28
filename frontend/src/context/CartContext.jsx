import React, { createContext, useState, useEffect, useCallback } from 'react';

export const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);

  const getStockLimit = useCallback((item) => {
    const stock = Number(item?.stock);
    if (Number.isFinite(stock) && stock >= 0) {
      return stock;
    }
    return Infinity;
  }, []);

  // Load cart from localStorage on mount
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem('cart');
      if (savedCart) {
        setCartItems(JSON.parse(savedCart));
      }
    } catch (error) {
      localStorage.removeItem('cart');
    }
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('cart', JSON.stringify(cartItems));
    } catch (error) {
      // localStorage is full, silently fail
    }
  }, [cartItems]);

  const addToCart = useCallback((product) => {
    if (!product || !product.id) {
      console.error('addToCart: produto inválido ou sem id');
      return;
    }

    const requestedQuantity = Math.max(1, parseInt(product.quantity, 10) || 1);
    const productStockLimit = getStockLimit(product);
    if (productStockLimit === 0) {
      return;
    }

    // Ensure price is a number
    const normalizedProduct = {
      ...product,
      price: parseFloat(product.price) || 0,
      quantity: requestedQuantity
    };

    setCartItems(prevItems => {
      const existingItem = prevItems.find(item => item.id === product.id);
      
      if (existingItem) {
        const stockLimit = Math.min(productStockLimit, getStockLimit(existingItem));
        const nextQuantity = Number.isFinite(stockLimit)
          ? Math.min(existingItem.quantity + requestedQuantity, stockLimit)
          : existingItem.quantity + requestedQuantity;

        return prevItems.map(item =>
          item.id === product.id
            ? { ...item, ...normalizedProduct, quantity: nextQuantity }
            : item
        );
      }

      const initialQuantity = Number.isFinite(productStockLimit)
        ? Math.min(requestedQuantity, productStockLimit)
        : requestedQuantity;

      if (initialQuantity <= 0) {
        return prevItems;
      }
      
      return [...prevItems, { ...normalizedProduct, quantity: initialQuantity }];
    });
  }, [getStockLimit]);

  const removeFromCart = useCallback((productId) => {
    setCartItems(prevItems => prevItems.filter(item => item.id !== productId));
  }, []);

  const updateQuantity = useCallback((productId, quantity) => {
    const requestedQuantity = parseInt(quantity, 10) || 0;

    if (requestedQuantity <= 0) {
      removeFromCart(productId);
    } else {
      setCartItems(prevItems => {
        const targetItem = prevItems.find(item => item.id === productId);
        if (!targetItem) {
          return prevItems;
        }

        const stockLimit = getStockLimit(targetItem);
        const clampedQuantity = Number.isFinite(stockLimit)
          ? Math.min(requestedQuantity, stockLimit)
          : requestedQuantity;

        return prevItems.map(item =>
          item.id === productId
            ? { ...item, quantity: clampedQuantity }
            : item
        );
      });
    }
  }, [removeFromCart, getStockLimit]);

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const getTotal = useCallback(() => {
    return cartItems.reduce((total, item) => {
      const price = parseFloat(item.price) || 0;
      const quantity = parseInt(item.quantity) || 1;
      return total + (price * quantity);
    }, 0);
  }, [cartItems]);

  const getItemCount = useCallback(() => {
    return cartItems.reduce((count, item) => count + (parseInt(item.quantity) || 1), 0);
  }, [cartItems]);

  return (
    <CartContext.Provider value={{
      cartItems,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      getTotal,
      getItemCount,
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = React.useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
