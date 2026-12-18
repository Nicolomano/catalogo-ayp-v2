/** Recordar que el visitante ya vio el aviso de "el kit ahora va al carrito". */
export const AVISO_KIT_KEY = "ayp_aviso_kit_carrito_v1";

/** Lo usan el aviso al cerrarse y la página del kit: quien entra ahí ya se enteró. */
export function marcarAvisoKitVisto() {
  try {
    localStorage.setItem(AVISO_KIT_KEY, "visto");
  } catch {
    // Sin localStorage el aviso vuelve a salir en la próxima visita: no pasa nada.
  }
}
