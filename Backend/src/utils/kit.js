import configModel from "../services/models/configModel.js";

/**
 * Todos los códigos cargados en el kit de instalación (fijos y de cada variante).
 *
 * El pedido los acepta aunque figuren sin stock: el stock de los materiales de
 * instalación no es confiable (caño, cable y aislante se fraccionan por metro) y
 * el local los consigue igual. Lo decide el servidor con la configuración del
 * kit, no una marca que mande el navegador.
 */
export async function codigosDelKit() {
  const cfg = await configModel.findOne().select("installKit").lean();
  const codigos = new Set();
  for (const it of cfg?.installKit?.items || []) {
    if (it.productCode) codigos.add(String(it.productCode));
    for (const v of it.variants || []) if (v.productCode) codigos.add(String(v.productCode));
  }
  return codigos;
}
