import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ShoppingCart, X } from "lucide-react";
import { AVISO_KIT_KEY, marcarAvisoKitVisto } from "../utils/avisoKit.js";

/**
 * Aviso de una sola vez: el kit de instalación ahora se agrega al carrito, en
 * lugar de mandarse por WhatsApp. Mismo patrón que el banner de cookies, pero
 * arriba a la derecha para no taparse con él, que está abajo.
 *
 * En la página del kit no se muestra: ahí lo explica una línea fija.
 */
export default function AvisoKitCarrito() {
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(AVISO_KIT_KEY)) setVisible(true);
    } catch {
      // Sin localStorage no se puede recordar que lo cerró: mejor no insistir.
    }
  }, []);

  const cerrar = () => {
    marcarAvisoKitVisto();
    setVisible(false);
  };

  // Entrar al kit cuenta como visto: al volver a otra página no reaparece.
  const enElKit = pathname.startsWith("/kit-instalacion");
  useEffect(() => {
    if (enElKit) setVisible(false);
  }, [enElKit]);

  if (!visible || enElKit) return null;

  return (
    <div
      className="fixed left-3 right-3 top-20 md:left-auto md:right-6 md:top-24 md:w-80"
      style={{ zIndex: "var(--z-toast)" }}
      role="status"
    >
      <div
        className="rounded-2xl border shadow-xl p-4 flex gap-3"
        style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--text)" }}
      >
        <div
          className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
        >
          <ShoppingCart className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">¡Novedad!</p>
          <p className="text-sm leading-snug mt-0.5" style={{ color: "var(--text2)" }}>
            Ahora podés agregar el kit de instalación al carrito y seguir comprando.
          </p>
          <Link
            to="/kit-instalacion"
            onClick={cerrar}
            className="inline-block text-sm font-semibold px-3 py-1.5 rounded-xl text-white mt-2.5"
            style={{ background: "var(--brand)" }}
          >
            Ver el kit
          </Link>
        </div>
        <button
          onClick={cerrar}
          aria-label="Cerrar aviso"
          className="shrink-0 w-8 h-8 -mr-1 -mt-1 rounded-lg flex items-center justify-center transition-colors hover:bg-[var(--surface2)]"
          style={{ color: "var(--muted)" }}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
