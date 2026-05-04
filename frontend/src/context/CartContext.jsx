import React, { createContext, useState, useEffect, useCallback, useContext } from 'react';
import { AuthContext } from './AuthContext';

export const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [cartItems, setCartItems] = useState([]);

  // Chave única por usuário
  const storageKey = user?.id ? `cart_${user.id}` : null;

  const getStockLimit = useCallback((item) => {
    const stock = Number(item?.stock);
    if (Number.isFinite(stock) && stock >= 0) {
      return stock;
    }
    return Infinity;
  }, []);

  // Ao logar: carrega o carrinho salvo deste usuário
  // Ao deslogar: limpa o state (mas mantém o localStorage para quando logar de novo)
  useEffect(() => {
    if (!user?.id) {
      setCartItems([]);
      return;
    }
    try {
      const saved = localStorage.getItem(`cart_${user.id}`);
      setCartItems(saved ? JSON.parse(saved) : []);
    } catch {
      localStorage.removeItem(`cart_${user.id}`);
      setCartItems([]);
    }
  }, [user?.id]);

  // Persiste sempre que o carrinho mudar (apenas quando logado)
  useEffect(() => {
    if (!storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(cartItems));
    } catch {
      // localStorage cheio
    }
  }, [cartItems, storageKey]);

  const addToCart = useCallback((product) => {
    if (!user?.id) return; // não logado: ignorar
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
  }, [getStockLimit, user]);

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
