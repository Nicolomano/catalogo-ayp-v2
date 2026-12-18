// src/pages/KitInstalacion.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import API from "../api/axios";
import toast from "react-hot-toast";
import { useAuth } from "../Context/AuthContext.jsx";
import { useCart } from "../Context/CartContext.jsx";
import { marcarAvisoKitVisto } from "../utils/avisoKit.js";
import { Helmet } from "react-helmet-async";
import { TITULO_KIT, DESCRIPCION_KIT } from "../utils/seo.js";

const SITE_URL = import.meta.env.VITE_SITE_URL || "https://www.refrigeracionayp.com";

const stepperClamp = (n, step = 0.5) =>
  Math.max(0, Math.round(n / step) * step);

const inputCls = "border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 transition-colors";
const inputStyle = {
  background: "var(--surface2)",
  borderColor: "var(--border)",
  color: "var(--text)",
};

export default function KitInstalacion() {
  const { isServiceApproved } = useAuth();
  const { addToCart } = useCart();
  // Los precios que llegan del backend YA vienen con el descuento aplicado si
  // corresponde. Es solo para mostrar: lo que se agrega al carrito es el
  // producto con su precio de lista, y el -10% lo aplica el carrito como con
  // cualquier otro producto.

  const [meta, setMeta]       = useState([]);
  const [qty, setQty]         = useState({});
  const [variant, setVariant] = useState({});
  const [pricing, setPricing] = useState({ lines: [], total: 0 });
  const [loading, setLoading] = useState(false);

  // Quien llega al kit ya se enteró de que se puede agregar al carrito.
  useEffect(() => { marcarAvisoKitVisto(); }, []);

  /* Cargar metadata */
  useEffect(() => {
    API.get("/kits/install/meta")
      .then((res) => {
        const items = res.data.items || [];
        setMeta(items);
        const initialQty = {};
        const initialVar = {};
        items.forEach((it) => {
          initialQty[it.key] = it.defaultQty ?? 0;
          if (Array.isArray(it.variants) && it.variants.length) {
            initialVar[it.key] = it.variants[0].value;
          }
        });
        setQty(initialQty);
        setVariant(initialVar);
      })
      .catch(() => toast.error("No se pudo cargar el kit"));
  }, []);

  /* Exclusión: patas de ménsula vs piso */
  const handleQty = (key, value) => {
    const item = meta.find((i) => i.key === key);
    const step = item?.step || 0.5;
    const v = stepperClamp(Number(value || 0), step);
    setQty((prev) => {
      const next = { ...prev, [key]: v };
      if (key === "feet_bracket" && v > 0) next["feet_floor"] = 0;
      if (key === "feet_floor" && v > 0) next["feet_bracket"] = 0;
      // Las claves que tiene cargadas hoy el kit en producción.
      if (key === "patas_mensula" && v > 0) next["patas_piso"] = 0;
      if (key === "patas_piso" && v > 0) next["patas_mensula"] = 0;
      return next;
    });
  };

  const handleVariant = (key, value) =>
    setVariant((prev) => ({ ...prev, [key]: value }));

  /* Calcular precio
   *
   * Cada "+" disparaba un pedido al instante y el resumen se reemplazaba por el
   * esqueleto de carga mientras tanto. Con el kit armado (10 renglones), la lista
   * se vaciaba y volvía en cada toque, la página cambiaba de alto y saltaba; y si
   * dos respuestas llegaban desordenadas quedaba a la vista la vieja. Un cliente
   * lo contó como "pongo más de 6 productos y me desaparecen de la lista".
   *
   * Ahora se espera a que deje de tocar, se descarta cualquier respuesta que no
   * sea la del último cambio, y el resumen anterior queda visible mientras se
   * recalcula. */
  useEffect(() => {
    if (!meta.length) return;
    const controller = new AbortController();
    // Desde el toque, no desde el pedido: mientras se espera, el total a la
    // vista ya es viejo y "Agregar al pedido" no lo tiene que usar.
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await API.post(
          "/kits/install/price",
          { quantities: qty, variant },
          { signal: controller.signal }
        );
        setPricing(res.data);
      } catch (err) {
        if (controller.signal.aborted) return;
        toast.error(err.response?.data?.message || "No se pudo calcular el precio");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [qty, variant, meta.length]);

  /* Agregar al pedido
   *
   * Antes el kit terminaba en un WhatsApp aparte: el técnico no podía seguir
   * comprando y el kit no quedaba en Órdenes ni en el CSV para el sistema. Ahora
   * cada renglón entra al carrito como un producto más, con el paso de medio
   * metro donde corresponde. Lo que no tiene stock no se agrega: el pedido lo
   * descartaría igual, y es mejor decirlo ahora. */
  const agregarAlPedido = () => {
    const conStock = pricing.lines.filter((l) => l.inStock !== false && l.product?._id);
    const sinStock = pricing.lines.filter((l) => l.inStock === false);
    if (!conStock.length) {
      toast.error("Ningún producto del kit tiene stock ahora.");
      return;
    }
    conStock.forEach((l) => addToCart({ ...l.product, step: l.step || 1 }, l.qty));

    toast.success(
      (t) => (
        <span className="text-sm">
          Kit agregado al pedido ({conStock.length} producto{conStock.length !== 1 ? "s" : ""}).{" "}
          <Link to="/cart" onClick={() => toast.dismiss(t.id)} className="font-semibold underline">
            Ver pedido
          </Link>
        </span>
      ),
      { duration: 6000 }
    );
    if (sinStock.length) {
      toast(`Sin stock, quedaron afuera: ${sinStock.map((l) => l.label).join(", ")}.`, {
        icon: "⚠️",
        duration: 7000,
      });
    }
  };

  const variantLabel = (key) => {
    if (key === "copper_small" || key === "copper_big") return "Medida:";
    if (key === "cable")      return "Sección:";
    if (key === "insulation") return "Para caños:";
    if (key === "bracket")    return "Tamaño:";
    return "Variante:";
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* Título y canonical propios: sin esto heredaba los de la home desde
          index.html, y Google la marcaba como copia de la home. */}
      <Helmet>
        <title>{TITULO_KIT}</title>
        <meta name="description" content={DESCRIPCION_KIT} />
        <link rel="canonical" href={`${SITE_URL}/kit-instalacion`} />
        <meta property="og:title" content={TITULO_KIT} />
        <meta property="og:description" content={DESCRIPCION_KIT} />
        <meta property="og:url" content={`${SITE_URL}/kit-instalacion`} />
      </Helmet>

      {/* Encabezado */}
      <div>
        <span
          className="text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-full inline-block mb-3"
          style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
        >
          Calculadora
        </span>
        <h1 className="text-2xl font-bold" style={{ color: "var(--text)" }}>
          Kit de instalación
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
          Ajustá cantidades y elegí las variantes. El total se calcula automáticamente.
        </p>
        <p
          className="text-sm mt-3 px-3 py-2 rounded-xl inline-flex items-center gap-2"
          style={{ background: "var(--brand-tint)", color: "var(--text)" }}
        >
          <ShoppingCart size={15} style={{ color: "var(--brand)" }} className="shrink-0" />
          Armá el kit y agregalo al pedido: podés seguir comprando y mandar todo junto.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* ── Configurador ── */}
        <section className="bento p-4 sm:p-6 space-y-4">
          <h2 className="text-base font-bold pb-2 border-b"
            style={{ color: "var(--text)", borderColor: "var(--border)" }}>
            Configuración
          </h2>

          {!meta.length ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <div className="flex-1 space-y-1.5">
                    <div className="skeleton skeleton-text w-3/4" />
                    <div className="skeleton skeleton-text w-1/2" style={{ height: "1.5rem" }} />
                  </div>
                  <div className="flex gap-1.5 self-end sm:self-auto">
                    <div className="skeleton w-11 h-11 rounded-xl" />
                    <div className="skeleton w-16 h-11 rounded-xl" />
                    <div className="skeleton w-11 h-11 rounded-xl" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            meta.map((item) => (
              // min-h fija la altura de la fila para que un label de dos líneas
              // no desalinee el stepper respecto de las filas de al lado.
              <div
                key={item.key}
                className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:min-h-[56px]"
              >
                {/* Nombre y variante en la misma fila, con wrap: así un label largo
                    ("Caño de cobre (chico)") no empuja el select a otro renglón. */}
                <div className="flex-1 min-w-0 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p
                    className="text-sm font-medium min-w-[9rem] sm:min-w-[11rem]"
                    style={{ color: "var(--text)" }}
                  >
                    {item.label}
                  </p>

                  {Array.isArray(item.variants) && item.variants.length > 0 && (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs whitespace-nowrap" style={{ color: "var(--muted)" }}>
                        {variantLabel(item.key)}
                      </span>
                      <select
                        value={variant[item.key] || item.variants[0].value}
                        onChange={(e) => handleVariant(item.key, e.target.value)}
                        className={inputCls + " text-xs py-1 px-2 w-auto"}
                        style={inputStyle}
                      >
                        {item.variants.map((v) => (
                          <option key={v.value} value={v.value}>
                            {v.value}{item.key === "bracket" ? " cm" : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Stepper */}
                <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                  <button
                    onClick={() => handleQty(item.key, (qty[item.key] || 0) - (item.step || 0.5))}
                    className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-sm font-bold transition-all hover:bg-[var(--brand)] hover:text-white hover:border-[var(--brand)]"
                    style={{ background: "var(--surface2)", color: "var(--text)", border: "1.5px solid var(--border)" }}
                  >−</button>
                  <input
                    type="number"
                    step={item.step || 0.5}
                    min="0"
                    value={qty[item.key] ?? 0}
                    onChange={(e) => handleQty(item.key, e.target.value)}
                    className="input-field w-16 text-center text-sm"
                    style={{ padding: "6px 4px" }}
                  />
                  <button
                    onClick={() => handleQty(item.key, (qty[item.key] || 0) + (item.step || 0.5))}
                    className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-sm font-bold transition-all hover:bg-[var(--brand)] hover:text-white hover:border-[var(--brand)]"
                    style={{ background: "var(--surface2)", color: "var(--text)", border: "1.5px solid var(--border)" }}
                  >+</button>
                  {/* w-14: con w-8 se cortaban unidades como "metros" o "unidades" */}
                  <span className="w-14 text-xs leading-tight" style={{ color: "var(--muted)" }}>
                    {item.unit}
                  </span>
                </div>
              </div>
            ))
          )}
        </section>

        {/* ── Resumen ── */}
        <section className="bento p-6 space-y-3">
          <h2 className="text-base font-bold pb-2 border-b"
            style={{ color: "var(--text)", borderColor: "var(--border)" }}>
            Resumen
          </h2>

          {/* El esqueleto solo la primera vez: después, mientras recalcula, queda
              el resumen anterior un poco atenuado. */}
          {loading && !pricing.lines.length ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="flex-1 space-y-1">
                    <div className="skeleton skeleton-text w-3/5" />
                    <div className="skeleton skeleton-text w-2/5" />
                  </div>
                  <div className="skeleton skeleton-text w-16" />
                </div>
              ))}
            </div>
          ) : pricing.lines.length ? (
            <div className="space-y-3 transition-opacity" style={{ opacity: loading ? 0.6 : 1 }}>
              <ul className="divide-y" style={{ borderColor: "var(--border)" }}>
                {pricing.lines.map((l) => {
                  const sinStock = l.inStock === false;
                  return (
                    <li key={l.key} className="py-2.5 flex items-center justify-between gap-2"
                      style={{ opacity: sinStock ? 0.55 : 1 }}>
                      <div className="min-w-0">
                        <p className="text-sm font-medium" style={{ color: "var(--text)" }}>
                          {l.label}
                          {l.variant
                            ? ` (${l.key === "bracket" ? `${l.variant} cm` : l.variant})`
                            : ""}
                        </p>
                        <p className="text-xs" style={{ color: "var(--muted)" }}>
                          {l.qty.toLocaleString("es-AR")} {l.unit} × ${l.unitPriceARS.toLocaleString("es-AR")}
                        </p>
                      </div>
                      {sinStock ? (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0"
                          style={{ background: "rgba(220,38,38,0.1)", color: "#DC2626" }}>
                          Sin stock
                        </span>
                      ) : (
                        <span className="text-sm font-semibold flex-shrink-0" style={{ color: "var(--text)" }}>
                          ${l.subtotal.toLocaleString("es-AR")}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>

              <div className="pt-3 border-t flex items-center justify-between gap-2"
                style={{ borderColor: "var(--border)" }}>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium" style={{ color: "var(--muted)" }}>Total estimado</span>
                  {isServiceApproved && (
                    <span
                      className="text-xs font-bold px-2 py-0.5 rounded-full"
                      style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
                    >
                      Precio service · -10%
                    </span>
                  )}
                </div>
                <span className="text-2xl font-black" style={{ color: "var(--brand)" }}>
                  ${pricing.total.toLocaleString("es-AR")}
                </span>
              </div>

              {/* Deshabilitado mientras recalcula: si no, se agregarían las
                  cantidades de antes del último toque. */}
              <button
                type="button"
                onClick={agregarAlPedido}
                disabled={loading}
                className="btn-primary w-full py-3 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <ShoppingCart size={16} />
                {loading ? "Calculando…" : "Agregar al pedido"}
              </button>
            </div>
          ) : (
            <p className="text-sm py-4 text-center" style={{ color: "var(--muted)" }}>
              Elegí cantidades para ver el total.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
