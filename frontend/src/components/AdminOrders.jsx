import { useEffect, useState } from "react";
import API from "../api/axios";
import { ClipboardList, Phone, Calendar, BadgeCheck, Clock, ChevronDown, ChevronUp, Download, Package } from "lucide-react";
import { descargarCsvParaSistema } from "../utils/csvSistema";

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [expanded, setExpanded] = useState({});

  const toggleExpand = (id) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  // El endpoint ahora pagina (antes devolvía todas las órdenes de una).
  const cargar = (p) => {
    const primera = p === 1;
    if (primera) setLoading(true); else setLoadingMore(true);
    API.get("/orders", { params: { page: p, limit: 50 } })
      .then((res) => {
        const lote = Array.isArray(res.data?.orders) ? res.data.orders : [];
        setOrders((prev) => (primera ? lote : [...prev, ...lote]));
        setTotal(res.data?.total ?? lote.length);
        setHasMore(Boolean(res.data?.hasMore));
        setPage(p);
      })
      .catch((err) => console.error("Error cargando órdenes:", err))
      .finally(() => { setLoading(false); setLoadingMore(false); });
  };

  useEffect(() => { cargar(1); }, []);

  const toggleStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === "pendiente" ? "contestada" : "pendiente";
    try {
      const res = await API.patch(`/orders/${id}/status`, { status: newStatus });
      setOrders(orders.map((o) => (o._id === id ? res.data : o)));
    } catch (err) {
      console.error("Error actualizando estado:", err);
    }
  };

  if (loading)
    return (
      <p className="text-sm" style={{ color: "var(--muted)" }}>
        Cargando órdenes…
      </p>
    );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold" style={{ color: "var(--text)" }}>
          Órdenes
        </h2>
        <p className="text-sm mt-0.5" style={{ color: "var(--muted)" }}>
          {total} orden{total !== 1 ? "es" : ""} registrada{total !== 1 ? "s" : ""}
          {orders.length < total ? ` · mostrando ${orders.length}` : ""}
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="bento p-12 text-center">
          <ClipboardList size={40} style={{ color: "var(--muted)", margin: "0 auto 12px" }} />
          <p style={{ color: "var(--muted)" }}>No hay órdenes registradas todavía.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <div key={order._id} className="bento overflow-hidden">
              {/* Cabecera — toda clickeable para ver el detalle */}
              {(() => {
                const hasProducts = order.products?.length > 0;
                const isOpen = !!expanded[order._id];
                const onHeaderClick = () => { if (hasProducts) toggleExpand(order._id); };
                return (
                  <div
                    className={`p-5 flex flex-col sm:flex-row sm:items-center gap-4 transition-colors ${hasProducts ? "cursor-pointer hover:bg-[var(--surface2)]" : ""}`}
                    onClick={onHeaderClick}
                    role={hasProducts ? "button" : undefined}
                    tabIndex={hasProducts ? 0 : undefined}
                    onKeyDown={(e) => {
                      if (hasProducts && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggleExpand(order._id); }
                    }}
                  >
                    {/* Ícono de estado */}
                    <div className="shrink-0">
                      <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
                        style={{ background: order.status === "pendiente" ? "rgba(234,179,8,0.15)" : "rgba(22,163,74,0.15)" }}>
                        {order.status === "pendiente"
                          ? <Clock size={18} style={{ color: "#B45309" }} />
                          : <BadgeCheck size={18} style={{ color: "#16A34A" }} />}
                      </div>
                    </div>

                    {/* Info cliente */}
                    <div className="flex-1 space-y-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="font-semibold text-sm" style={{ color: "var(--text)" }}>
                          {order.customerName}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                          style={{
                            background: order.status === "pendiente" ? "rgba(234,179,8,0.15)" : "rgba(22,163,74,0.15)",
                            color: order.status === "pendiente" ? "#B45309" : "#16A34A",
                          }}>
                          {order.status === "pendiente" ? "Pendiente" : "Contestada"}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: "var(--muted)" }}>
                        <span className="flex items-center gap-1"><Phone size={11} />{order.customerPhone}</span>
                        <span className="flex items-center gap-1">
                          <Calendar size={11} />
                          {new Date(order.createdAt).toLocaleString("es-AR")}
                        </span>
                        <span className="font-semibold" style={{ color: "var(--text)" }}>
                          {order.totalARS?.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 })}
                        </span>
                      </div>
                      {/* Afordance del detalle */}
                      {hasProducts ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium mt-0.5" style={{ color: "var(--brand)" }}>
                          {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                          {isOpen ? "Ocultar productos" : `Ver productos (${order.products.length})`}
                        </span>
                      ) : (
                        <span className="text-xs italic mt-0.5 inline-block" style={{ color: "var(--muted)" }}>
                          Sin detalle de productos
                        </span>
                      )}
                    </div>

                    {/* Acciones — el botón de estado no dispara el desplegado */}
                    <div className="flex items-center gap-2 shrink-0">
                      {hasProducts && (
                        <button
                          onClick={(e) => { e.stopPropagation(); descargarCsvParaSistema(order); }}
                          title="CSV para cargar en la proforma: Importar detalle desde archivo CSV → Usar IdArticulo"
                          className="px-3 py-2 rounded-xl text-xs font-medium transition-colors inline-flex items-center gap-1.5"
                          style={{ background: "var(--surface2)", color: "var(--text)", border: "1px solid var(--border)" }}>
                          <Download size={13} />
                          CSV para el sistema
                        </button>
                      )}
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleStatus(order._id, order.status); }}
                        className="px-3 py-2 rounded-xl text-xs font-medium transition-colors"
                        style={{
                          background: order.status === "pendiente" ? "rgba(22,163,74,0.12)" : "rgba(234,179,8,0.12)",
                          color: order.status === "pendiente" ? "#16A34A" : "#B45309",
                        }}>
                        Marcar como {order.status === "pendiente" ? "contestada" : "pendiente"}
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Detalle de productos (expandible) */}
              {expanded[order._id] && order.products?.length > 0 && (
                <div className="border-t px-5 pb-5 pt-3 space-y-2" style={{ borderColor: "var(--border)" }}>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--muted)" }}>
                    Productos del pedido
                  </p>
                  {order.products.map((p, i) => (
                    <div key={i} className="py-2 border-b last:border-0"
                      style={{ borderColor: "var(--border)" }}>
                    <div className="flex items-center justify-between gap-3">
                      {/* La foto, para saber de qué habla el cliente sin buscar el
                          código. La manda el backend al listar, así que también
                          está en las órdenes viejas; producto borrado, sin foto. */}
                      <div className="w-10 h-10 shrink-0 rounded-lg overflow-hidden flex items-center justify-center"
                        style={{ background: "var(--surface2)" }}>
                        {p.image ? (
                          <img src={p.image} alt="" loading="lazy" className="w-full h-full object-contain" />
                        ) : (
                          <Package size={16} style={{ color: "var(--muted)" }} />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate" style={{ color: "var(--text)" }}>{p.name}</p>
                        {p.productCode && (
                          <p className="text-xs font-mono" style={{ color: "var(--muted)" }}>#{p.productCode}</p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                          {p.quantity?.toLocaleString("es-AR")} × {p.priceARS?.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 })}
                        </p>
                        <p className="text-xs" style={{ color: "var(--muted)" }}>
                          = {(p.quantity * p.priceARS)?.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 })}
                        </p>
                      </div>
                    </div>

                    {/* Las piezas de un combo, con su código y la cantidad total.

                        En el sistema los combos no existen: el presupuesto se
                        carga pieza por pieza. Esto es para poder cargarlo desde
                        acá sin tener que volver al WhatsApp.

                        Es la foto del día del pedido: si después se le cambiaron
                        las piezas al combo, acá sigue estando lo que se pidió. */}
                    {p.componentes?.length > 0 && (
                      <div className="mt-1.5 ml-3 pl-3" style={{ borderLeft: "2px solid var(--border)" }}>
                        {p.componentes.map((c, j) => (
                          <p key={j} className="text-xs flex gap-2" style={{ color: "var(--muted)" }}>
                            <span className="font-semibold">{c.quantity}×</span>
                            <span className="flex-1 truncate">{c.name}</span>
                            <span className="font-mono">#{c.productCode}</span>
                          </p>
                        ))}
                      </div>
                    )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {hasMore && (
            <div className="pt-2 text-center">
              <button
                onClick={() => cargar(page + 1)}
                disabled={loadingMore}
                className="px-5 py-2.5 rounded-xl text-sm font-medium transition-colors disabled:opacity-40"
                style={{ background: "var(--surface2)", color: "var(--text)", border: "1px solid var(--border)" }}
              >
                {loadingMore ? "Cargando…" : "Ver más órdenes"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AdminOrders;
