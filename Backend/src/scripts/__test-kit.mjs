/**
 * Kit de instalación → carrito, medios metros y fotos en Órdenes.
 *
 * Corre contra una base en memoria (mongodb-memory-server):
 *
 *   cd Backend
 *   node src/scripts/__test-kit.mjs
 *
 * El kit ya no manda la cotización por WhatsApp: cada renglón entra al carrito
 * como un producto más. Para eso tiene que devolver el producto tal como lo
 * guarda el carrito, cotizar con el mismo precio que los pedidos, y los pedidos
 * tienen que aceptar medio metro de caño.
 */
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

process.env.JWT_SECRET ||= "secreto-solo-para-esta-prueba-descartable";

const ok = [];
const fallos = [];

async function check(nombre, fn) {
  try {
    const detalle = await fn();
    ok.push(nombre);
    console.log(`  ✔ ${nombre}${detalle ? ` — ${detalle}` : ""}`);
  } catch (e) {
    fallos.push(`${nombre}: ${e.message}`);
    console.log(`  ✘ ${nombre}\n      ${e.message}`);
  }
}
const esperar = (real, esp, que) => {
  if (real !== esp) throw new Error(`${que}: ${real}, se esperaba ${esp}`);
};

const mongod = await MongoMemoryServer.create();
process.env.MONGO_URI = mongod.getUri();
await mongoose.connect(process.env.MONGO_URI);

const productModel = (await import("../services/models/productModel.js")).default;
const orderModel = (await import("../services/models/orderModel.js")).default;
const configModel = (await import("../services/models/configModel.js")).default;
const SiteConfig = (await import("../services/models/siteConfigModel.js")).default;
const { priceInstallKit } = await import("../controllers/kitController.js");
const { createOrder, getOrders } = await import("../controllers/orderController.js");

function fakeRes() {
  const r = { statusCode: 200, body: null, headers: {} };
  r.status = (c) => ((r.statusCode = c), r);
  r.json = (b) => ((r.body = b), r);
  r.set = (k, v) => ((r.headers[k] = v), r);
  return r;
}
async function llamar(controller, { body = {}, query = {}, headers = {} } = {}) {
  const res = fakeRes();
  await controller({ body, params: {}, headers, query }, res);
  return res;
}

await productModel.insertMany([
  // fixedInARS false y un priceUSD a propósito: la lógica vieja del kit daba
  // 10 × 1200 = 12000, y el carrito cobraba los 9000 de priceARS.
  { productCode: "CANO14", name: "CAÑO COBRE 1/4 POR METRO", description: "x",
    priceARS: 9000, priceUSD: 10, fixedInARS: false, image: "https://img/cano.jpg",
    active: true, inStock: true },
  { productCode: "AISL14", name: "Funda Aislación 6mm 1/4", description: "x",
    priceARS: 1200, active: true, inStock: false },
  { productCode: "TORN", name: "KIT DE TORNILLOS", description: "x",
    priceARS: 1500, active: true, inStock: true },
]);
await configModel.create({
  exchangeRate: 1200,
  installKit: {
    items: [
      { key: "cano", label: "Caño de cobre", unit: "m", step: 0.5, defaultQty: 3,
        variants: [{ value: "1/4", productCode: "CANO14" }] },
      { key: "aislante", label: "Aislante", unit: "u", step: 1, defaultQty: 2,
        variants: [{ value: "1/4", productCode: "AISL14" }] },
      { key: "tornillos", label: "Kit de tornillos", unit: "u", step: 1, defaultQty: 1,
        productCode: "TORN" },
    ],
  },
});
await SiteConfig.create({ whatsapp: "5491122334455" });

console.log("\nEl kit devuelve productos listos para el carrito");
console.log("─".repeat(50));

let kit;
await check("Cada renglón trae el producto con su _id, foto y precio de lista", async () => {
  const res = await llamar(priceInstallKit, {
    body: { quantities: { cano: 3.5, aislante: 2, tornillos: 1 }, variant: { cano: "1/4", aislante: "1/4" } },
  });
  esperar(res.statusCode, 200, "status");
  kit = res.body;
  const cano = kit.lines.find((l) => l.key === "cano");
  if (!cano.product?._id) throw new Error("falta product._id");
  esperar(cano.product.image, "https://img/cano.jpg", "foto");
  esperar(cano.product.priceARS, 9000, "precio de lista");
  esperar(cano.step, 0.5, "step");
  esperar(cano.qty, 3.5, "medio metro");
});

await check("Cotiza con priceARS, igual que el carrito y los pedidos", async () => {
  const cano = kit.lines.find((l) => l.key === "cano");
  esperar(cano.unitPriceARS, 9000, "precio unitario");
  esperar(cano.subtotal, 31500, "subtotal de 3,5 m");
});

await check("Lo que figura sin stock se cotiza igual y suma al total", async () => {
  // Decisión del local: el stock de los materiales de instalación no es
  // confiable (se fraccionan por metro) y los consiguen igual.
  const aislante = kit.lines.find((l) => l.key === "aislante");
  if (!aislante) throw new Error("el renglón sin stock desapareció de la lista");
  esperar(aislante.subtotal, 2400, "subtotal");
  esperar(kit.total, 31500 + 2400 + 1500, "total");
});

await check("Una fracción que no es medio se ignora", async () => {
  const res = await llamar(priceInstallKit, {
    body: { quantities: { cano: 3.3, aislante: 0, tornillos: 0 }, variant: { cano: "1/4" } },
  });
  esperar(res.body.lines.length, 0, "renglones");
});

console.log("\nPedidos de a medio metro");
console.log("─".repeat(50));

let pedido;
await check("Un pedido con 3,5 m de caño se acepta y guarda 3,5", async () => {
  const cano = await productModel.findOne({ productCode: "CANO14" }).lean();
  const res = await llamar(createOrder, {
    body: {
      products: [{ productId: cano._id, quantity: 3.5 }],
      customerName: "Técnico Prueba",
      customerPhone: "1122334455",
    },
  });
  esperar(res.statusCode, 201, "status");
  pedido = res.body.order;
  esperar(pedido.products[0].quantity, 3.5, "cantidad guardada");
  esperar(pedido.totalARS, 31500, "total");
  esperar(res.body.descartados.length, 0, "descartados");
});

await check("0,3 m no es una cantidad válida: se descarta", async () => {
  const cano = await productModel.findOne({ productCode: "CANO14" }).lean();
  const res = await llamar(createOrder, {
    body: {
      products: [{ productId: cano._id, quantity: 0.3 }],
      customerName: "Técnico Prueba",
      customerPhone: "1122334455",
    },
  });
  esperar(res.statusCode, 400, "status");
  esperar(res.body.descartados[0]?.motivo, "cantidad inválida", "motivo");
});

await check("Un material del kit sin stock se puede pedir igual", async () => {
  const aislante = await productModel.findOne({ productCode: "AISL14" }).lean();
  const res = await llamar(createOrder, {
    body: {
      products: [{ productId: aislante._id, quantity: 2 }],
      customerName: "Técnico Prueba",
      customerPhone: "1122334455",
    },
  });
  esperar(res.statusCode, 201, "status");
  esperar(res.body.order.products.length, 1, "renglones");
  await orderModel.deleteOne({ _id: res.body.order._id });
});

await check("Un producto sin stock que NO es del kit se sigue descartando", async () => {
  const otro = await productModel.create({
    productCode: "FUERA", name: "OTRO SIN STOCK", description: "x",
    priceARS: 500, active: true, inStock: false,
  });
  const res = await llamar(createOrder, {
    body: {
      products: [{ productId: otro._id, quantity: 1 }],
      customerName: "Técnico Prueba",
      customerPhone: "1122334455",
    },
  });
  esperar(res.statusCode, 400, "status");
  esperar(res.body.descartados[0]?.motivo, "sin stock", "motivo");
});

console.log("\nÓrdenes con foto");
console.log("─".repeat(50));

await check("El listado de órdenes trae la foto de cada producto", async () => {
  const res = await llamar(getOrders, { query: {} });
  const orden = res.body.orders.find((o) => String(o._id) === String(pedido._id));
  esperar(orden.products[0].image, "https://img/cano.jpg", "foto");
});

await check("Producto borrado: la orden sale igual, sin foto", async () => {
  await productModel.deleteOne({ productCode: "CANO14" });
  const res = await llamar(getOrders, { query: {} });
  esperar(res.statusCode, 200, "status");
  const orden = res.body.orders.find((o) => String(o._id) === String(pedido._id));
  esperar(orden.products[0].image, null, "foto");
});

await mongoose.disconnect();
await mongod.stop();

console.log(`\n${ok.length} pruebas OK${fallos.length ? `, ${fallos.length} FALLARON` : ""}`);
if (fallos.length) {
  fallos.forEach((f) => console.log(`  - ${f}`));
  process.exit(1);
}
