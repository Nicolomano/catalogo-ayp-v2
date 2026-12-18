import { createContext, useContext, useState, useEffect } from "react";

const CartContext = createContext();

const CART_KEY = "ayp_cart_v1";

// Las cantidades van de a medio: 0,1 + 0,2 en coma flotante no da 0,3, y el
// pedido rechaza cualquier cosa que no sea múltiplo de 0,5.
const redondearMedio = (n) => Math.round(Number(n) * 2) / 2;

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(loadCart);

  // Persistir en localStorage en cada cambio
  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // localStorage lleno o no disponible (modo privado Safari)
    }
  }, [cart]);

  /**
   * `product.step` viene del kit de instalación: el caño, el cable y la manguera
   * se venden de a medio metro (0,5). El resto de los productos no lo trae y va
   * de a 1. Si el mismo producto entra una vez por el catálogo y otra por el
   * kit, queda el paso más chico, para poder sacar el medio metro.
   */
  const addToCart = (product, quantity = 1) => {
    setCart((prev) => {
      const exists = prev.find((p) => p._id === product._id);
      if (exists) {
        const step = Math.min(exists.step || 1, product.step || 1);
        return prev.map((p) =>
          p._id === product._id
            ? {
                ...p,
                step,
                desdeKit: p.desdeKit || product.desdeKit || undefined,
                quantity: redondearMedio(p.quantity + quantity),
              }
            : p
        );
      }
      return [...prev, { ...product, quantity: redondearMedio(quantity) }];
    });
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((item) => item._id !== id));
  };

  // Unificado para usar _id (antes usaba productCode causando bug silencioso)
  const updateQuantity = (id, quantity) => {
    const q = redondearMedio(quantity);
    if (q <= 0) return removeFromCart(id);
    setCart((prev) =>
      prev.map((p) => (p._id === id ? { ...p, quantity: q } : p))
    );
  };

  /** Reemplaza el carrito entero. Lo usa la revalidación de precios al abrirlo. */
  const replaceCart = (items) => setCart(Array.isArray(items) ? items : []);

  const clearCart = () => {
    setCart([]);
    try {
      localStorage.removeItem(CART_KEY);
    } catch {
      // silencioso
    }
  };

  return (
    <CartContext.Provider
      value={{ cart, addToCart, removeFromCart, clearCart, updateQuantity, replaceCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
