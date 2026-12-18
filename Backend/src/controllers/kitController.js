// controllers/kitController.js
import configModel from "../services/models/configModel.js";
import productModel from "../services/models/productModel.js";
import { esServiceAprobado, SERVICE_DISCOUNT } from "./orderController.js";

const MAX_QTY = 999; // el mismo tope que los pedidos: el kit termina en el carrito

export const priceInstallKit = async (req, res) => {
  try {
    const { quantities = {}, variant = {} } = req.body || {};
    const cfg = await configModel.findOne().lean();
    const items = cfg?.installKit?.items || [];

    // El descuento se calculaba en el navegador y se escribía en el WhatsApp sin
    // que nadie lo validara. Ahora sale del servidor, igual que en los pedidos.
    const conDescuento = await esServiceAprobado(req);
    const aplicar = (v) => (conDescuento ? v * SERVICE_DISCOUNT : v);

    // Pre-cargar todos los productCodes a consultar (mejor performance)
    const codes = new Set();
    for (const it of items) {
      if (Array.isArray(it.variants) && variant[it.key]) {
        const match = it.variants.find(
          (v) => v.value === String(variant[it.key])
        );
        if (match?.productCode) codes.add(match.productCode);
      } else if (it.productCode) {
        codes.add(it.productCode);
      }
    }
    // Solo productos publicados: si el admin desactiva un caño, la calculadora
    // no puede seguir cotizándolo.
    const products = await productModel
      .find({ productCode: { $in: [...codes] }, active: true })
      .select("productCode name image priceARS inStock")
      .lean();
    const byCode = new Map(products.map((p) => [p.productCode, p]));

    const lines = [];
    // Ítems configurados en el kit que ya no existen o están desactivados: antes
    // desaparecían del total en silencio y la cotización salía más barata.
    const faltantes = [];

    for (const item of items) {
      const qty = Number(quantities[item.key] ?? item.defaultQty ?? 0);
      // Medios metros sí (caño, cable, manguera); cualquier otra fracción, no.
      // `qty <= 0` solo no filtraba NaN (NaN <= 0 es false).
      if (!Number.isInteger(qty * 2) || qty <= 0 || qty > MAX_QTY) continue;

      // Resolver productCode por variante (genérico)
      let pc = item.productCode;
      if (Array.isArray(item.variants) && variant[item.key]) {
        const match = item.variants.find(
          (v) => v.value === String(variant[item.key])
        );
        pc = match?.productCode || pc;
      }
      if (!pc) continue;

      const prod = byCode.get(pc);
      if (!prod) {
        faltantes.push({ key: item.key, label: item.label });
        continue;
      }

      // priceARS, igual que el carrito y los pedidos. Antes se recalculaba con la
      // lógica vieja del dólar y el total del kit no coincidía con el del carrito.
      const unitPriceARS = Math.round(aplicar(Number(prod.priceARS) || 0));
      const inStock = prod.inStock !== false;

      lines.push({
        key: item.key,
        label: item.label,
        unit: item.unit,
        qty,
        step: Number(item.step) || 1,
        variant: variant[item.key] || null, // ← útil para mostrar en front
        productCode: pc,
        unitPriceARS,
        // Sin stock se muestra pero no suma: el carrito no lo deja pedir.
        subtotal: inStock ? unitPriceARS * qty : 0,
        inStock,
        // El producto tal como lo guarda el carrito, con el precio de LISTA: el
        // -10% service lo aplican el carrito al mostrar y el pedido al cotizar.
        product: {
          _id: prod._id,
          name: prod.name,
          productCode: prod.productCode,
          image: prod.image || null,
          priceARS: Number(prod.priceARS) || 0,
          inStock,
        },
      });
    }

    const total = lines.reduce((a, b) => a + b.subtotal, 0);
    res.json({ lines, total, conDescuento, faltantes });
  } catch (error) {
    console.error("Error cotizando kit:", error);
    res.status(500).json({ message: "No se pudo calcular el kit" });
  }
};
