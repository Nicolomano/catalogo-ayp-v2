# Estado del trabajo

> Última actualización: **18/12/2026**
> Este archivo viaja con el repositorio: en cualquier computadora, `git pull` y está acá.

---

## Dónde estamos

El sitio está **en producción y funcionando**: www.refrigeracionayp.com

| | |
|---|---:|
| Productos publicados | 3973 |
| **Sin categoría** | **1426 (36%)** |
| Categorías principales | 29 |

> Medido el 10/11 contra el catálogo publicado. Subió porque las importaciones trajeron
> productos nuevos, que entran sin categoría. **El script ya asignaría 988 de esos 1426**:
> ver "Lo próximo → 1".

Lo último que se terminó, todo desplegado y verificado contra producción:

1. la **segunda vuelta del buscador** (`03c55ef`, `1055f53`, `beb00a8`);
2. los **combos** (`3f198a3`);
3. una **auditoría** con 13 arreglos (`a249847`, `161cbe4`) — entre ellos, que el catálogo
   se podía bajar entero de un pedido y que en el celular no se podía ordenar;
4. **SEO** (`905a875`, `5a0f798`) — falta tu parte: Search Console y el Perfil de Empresa
   (ver abajo).
5. **Importación del Excel agrupado** (`1aae9bb`): el sistema contable ya solo exporta ese.
6. **Auditoría completa del 04/11** — se arreglaron los 8 puntos críticos (backup que no
   restauraba, config del sitio que se podía borrar, error tras cada deploy, dependencias
   con fallas, niveles de admin, fechas del sitemap). **El resto quedó anotado, en orden,
   en [PLAN-MEJORAS.md](PLAN-MEJORAS.md): seguir por ahí.**

> ⚠️ **Hacé una copia de seguridad nueva.** Las anteriores al 04/11 no se pueden
> restaurar (ver el manual, sección 11).

**18/12 — el kit de instalación va al carrito**: ya no
se manda por WhatsApp aparte; cada componente entra al carrito, se permiten medios metros
(3,5 m de caño) en carrito, pedidos y CSV, las Órdenes muestran una foto chica de cada
producto y a los visitantes les sale una vez el cartel "Ahora podés agregar el kit al
carrito". **A probar con un pedido real:** que el sistema contable acepte `3.5` al importar
el CSV.

---

## Lo que se hizo el 04/11: los 8 arreglos críticos de la auditoría

Todo desplegado y verificado contra producción: 171 pruebas del backend y 28 de SEO, lint
y build del frontend bien, la ruta de importación vieja da 404 y la home, el catálogo,
Contacto y el sitemap responden.

1. **Copia de seguridad** (`6b8bfa3`): no servía para recuperar la tienda. Guardaba los
   IDs y las fechas como texto, y al restaurar duplicaba todo. Ahora restaura bien, y una
   prueba hace la copia y la restaura de punta a punta. Para restaurar hay que escribir la
   conexión (`MONGO_URI`) en el comando, así no se restaura sobre la tienda real por error.
2. **"Página de inicio" del admin** (`7251302`): si la configuración no cargaba, al
   guardar se borraban el WhatsApp, la dirección, el teléfono y el mapa de todo el sitio.
   Ahora no deja editar hasta que carga.
3. **Después de cada deploy** (`c8850d6`): los clientes con la página abierta veían una
   pantalla de error técnico. Ahora la página se recarga sola.
4. **Configuración del sitio** (`10d3647`): el modo mantenimiento y el WhatsApp de los
   pedidos podían leer una configuración distinta de la que se edita en el panel. Ahora
   todo lee la misma.
5. **Librerías** (`f391dba`): multer y xlsx tenían fallas de seguridad conocidas. Se
   actualizaron y se sacó una que no se usaba; `npm audit` da 0 vulnerabilidades.
6. **Importación vieja** (`7708f43`): se sacó la de un solo paso, que seguía disponible
   sin el control de la columna de stock.
7. **Niveles de administrador** (`5187005`): bajar a un admin de "total" a "limitado"
   tardaba hasta 2 días en tener efecto. Ahora es inmediato.
8. **Fechas del sitemap** (`1476bea`): cada visita o venta cambiaba la fecha de
   modificación del producto, que es la que lee Google. Ya no la cambian.

### Lo que tenés que hacer vos

- **Una copia de seguridad nueva**: las anteriores no se pueden restaurar y el script
  ahora las rechaza. El comando está en el manual, sección 11.

### Para retomar: por dónde seguir

El resto quedó en [PLAN-MEJORAS.md](PLAN-MEJORAS.md), ordenado por prioridad: errores que
ve el cliente, panel de admin, seguridad, métricas, operación, accesibilidad y 7 ideas de
funciones nuevas. Lo primero (Tanda A y B):

- Si la API falla, el catálogo dice "No se encontraron productos".
- Al volver desde un producto se pierden la búsqueda y el scroll.
- Los banners de la home no se ven en el celular.
- En los diálogos de confirmación del admin, Enter confirma aunque estés parado en
  "Cancelar".

> ❓ **Pregunta pendiente para decidir:** un producto que se desactivó por faltar en un
> Excel sigue desactivado aunque vuelva a aparecer en el siguiente (la importación no
> toca el campo `active`). ¿Es lo que querés, o debería reactivarse solo? Está anotada en
> PLAN-MEJORAS.md, Tanda D punto 5.

---

## Lo que se hizo el 23/10: el buscador entiende lo que escriben mal

Los técnicos escriben `lokring` por lockring y `tecunse` por tecumseh. Y había un
problema que había quedado del arreglo anterior: el reintento **inventaba palabras**.
Armaba variantes cambiando una letra, y `jabon` se volvía `labon`, que no existe pero
aparece dentro de "ESLABON de lujo": buscar jabón devolvía 10 productos sin ninguna
relación. Mostrar diez resultados equivocados es peor que no mostrar ninguno.

Ahora hay un **vocabulario** con las ~3000 palabras que de verdad están en los nombres y
las marcas, y la corrección va hacia ellas. Medido en producción:

| Búsqueda | Antes | Ahora | |
|---|---:|---:|---|
| `lokring` | 0 | 1 | dice "te mostramos resultados para **lockring**" |
| `jabon` | 10 basura | 0 | muestra lo más vendido |
| `válvula de seguridad` | 0 | 1 | el producto se llama "Valv.de seguridad" |
| `whirlpool` | 39 | 79 | las cuatro grafías de la marca |
| `tecunse` | 25 | 28 | |
| `tuvo` | 81 | 111 | |
| `ruleman` | 60 | 60 | sin cambios, como tiene que ser |

Tres cosas nuevas:

1. **Corrige hacia palabras que existen**, tolerando una letra de más, de menos, cambiada
   o dos invertidas (`drena` → `drean`). Si lo escrito no se parece a nada del catálogo,
   devuelve **cero** en vez de inventar.
2. **Acepta los nombres abreviados** del sistema contable: el cliente escribe "valvula" y
   el producto dice "Valv.". Solo se acepta el recorte si la forma corta **es** una palabra
   del catálogo y no se comió más de 4 letras — si no, buscar "capacitor" traería todo lo
   que diga "capa".
3. **Cuando no hay nada, muestra lo más vendido** de la categoría en la que estaba
   buscando, en vez de una pantalla vacía.

### Falta correr el script de marcas (3 minutos)

**Whirlpool está cargada de las dos formas: 39 productos bien escritos y 33 como
`WHIRPOOL`, sin la L.** El buscador ya las encuentra todas, pero conviene arreglar los
nombres igual, porque se ven mal en el catálogo. También hay `TECUMSHE`, `KOHINOR` y
`DANFOS`.

```powershell
cd Backend
$env:MONGO_URI = 'la-cadena-de-conexión-de-Atlas'

# ver qué haría y revisar el CSV que deja (no escribe nada)
node src/scripts/corregirMarcas.mjs

# aplicarlo
node src/scripts/corregirMarcas.mjs --confirmar

# si algo salió mal
node src/scripts/corregirMarcas.mjs --deshacer marcas-FECHA-HORA.json --confirmar
```

Es permanente: la importación de Excel toca precio, stock y categorías, pero **nunca el
nombre**.

---

## Lo que se hizo el 23/10: combos

Productos armados con otros productos, **mezclados en el catálogo** como uno más.
Se arman desde **Tienda → Combos**: se busca cada producto por nombre o código, se pone
la cantidad, y el panel muestra el precio que va a salir mientras se arma.

| | |
|---|---|
| Precio | La **suma de las piezas al precio del día**, sin descuento por ser combo. No se congela: después de importar el Excel se actualiza solo. |
| Stock | Sin stock si **cualquier** pieza lo está, y dice cuál falta, para poder reponer esa pieza. |
| En el pedido | **Una sola línea** con su precio. |

**El WhatsApp llega con el detalle de cada pieza y su código**, porque en el sistema los
combos no existen y el presupuesto se carga pieza por pieza:

```
• 2× Combo instalación split 3500W (Código: COMBO-001) — $90.000 ARS
    ↳ 4× CAÑO 1/4 X 1MT (Código: 10234)
    ↳ 2× AISLANTE 1/4 (Código: 10567)
```

Las cantidades ya vienen **multiplicadas por la cantidad de combos**: son las que se
cargan para facturar. Lo mismo se ve en el carrito y en el detalle de la orden en el
panel, que queda como una foto del día del pedido: si después se le cambian las piezas
al combo, el presupuesto viejo sigue diciendo lo que se pidió.

Tres cosas que el sistema **no** deja hacer, a propósito: poner un combo adentro de otro,
armar uno con una sola pieza, y convertir en combo un producto del contable (sería una
forma silenciosa de reescribirle el precio).

> **Lo que había que cubrir primero**: la importación lista como "faltantes" todo lo que
> no viene en el Excel, y un combo no va a venir en ninguno. Sin la guarda aparecía en la
> pantalla de borrado con un tilde al lado, y no hay vuelta atrás.

---

## Lo próximo, en orden

### 1. Terminar de categorizar — lo que más impacto tiene

**1426 productos (36%) no están en ninguna categoría** (10/11): solo se encuentran con el
buscador. Simulando las reglas contra el catálogo de hoy, **el script asigna solo 988**
(Electricidad 136, Lavarropas 108, Plaquetas 108, Motocompresores 77, Herramientas 73,
Refrigeración comercial 68, Caños 66, Aire acondicionado 56…). Quedan unos 440 para
revisar a mano o con reglas nuevas.

Los dos scripts **simulan por defecto**; recién con `--confirmar` escriben, y dejan un
registro para deshacer. Correrlos en este orden:

```powershell
cd Backend
$env:MONGO_URI = 'la-cadena-de-conexión-de-Atlas'

# 1) Cámaras frigoríficas: crea la categoría con sus 5 subcategorías y ubica 29 productos
node src/scripts/categoriaCamaras.mjs               # ver qué haría
node src/scripts/categoriaCamaras.mjs --confirmar

# 2) El resto, por las palabras del nombre (deja un CSV para revisar)
node src/scripts/asignarCategorias.mjs
node src/scripts/asignarCategorias.mjs --categoria "Termostatos" --confirmar   # de a una, para empezar
node src/scripts/asignarCategorias.mjs --confirmar                              # todo junto

# deshacer
node src/scripts/categoriaCamaras.mjs --deshacer camaras-FECHA-HORA.json --confirmar
node src/scripts/asignarCategorias.mjs --deshacer asignacion-FECHA-HORA.json --confirmar
```

**Cámaras frigoríficas** (nueva, decidido el 10/11): es una categoría propia, en vez de
quedar escondida dentro de Refrigeración comercial.

| Subcategoría | Qué lleva |
|---|---|
| Paneles y perfiles | paneles de poliuretano 60/100 mm, cenefas, chapas U, ángulo, esquinero |
| Puertas y herrajes | manijas, enganches, cierre 1810 |
| Cortinas | cortina de PVC cristal y su soporte |
| Evaporadores | cúbicos y de baja silueta |
| Tableros y controladores | tableros A&P de cámara (siguen también en Electricidad) y controladores con defrost |

Va por código: la lista está en `categoriaCamaras.mjs`. Además, `asignarCategorias.mjs`
tiene una regla para que los productos de cámara que entren en futuras importaciones
caigan en la categoría (la subcategoría se elige a mano).

**Después de correrlo, limpiar en Panel → Categorías:**

- Borrar **Evaporadores** (Cúbicos / De techo): está vacía y los cúbicos pasan a Cámaras.
- Borrar **Refrigeración comercial → Accesorios cámara frigorífica**: su único producto
  (la cenefa de 100 mm) pasa a Cámaras.
- Subcategorías sin ningún producto: Aire acondicionado → Punteras y tapas, Soportes y
  ménsulas; Autógena → Válvulas reguladoras de flujo; Condensadoras y evaporadoras →
  Evaporadoras; Dispensers → Condensadores; Electricidad → Sensores, Termocontraíbles;
  Filtros → Bidireccionales; Plaquetas → Display e interfaces; Motores → Motor
  microondas; Materiales → Mangueras y flexibles. Borrarlas o cargarles productos.
- Nombres a emprolijar: `r404a` y `r600a` (el resto va R134a, R22…), `lavarropas` en
  Plaquetas, `Cubicos`, `Hasta 2hp`.

> Se arregló de paso: la regla de condensadores buscaba "Condensadores y evaporadores",
> pero en el panel la categoría se llama **"Condensadoras y evaporadoras"**, así que el
> script salteaba esos 26 productos. Ahora coincide.
>
> `asignarCategorias.mjs` **no inventa categorías**: si una no existe en el panel, avisa
> y la saltea. Ninguno de los dos le saca la categoría a un producto que ya la tiene
> (salvo la cenefa de 100 mm, que se mueve a propósito).

### 2. Que los productos llamen más la atención

- Badge **"Más vendido"** con `soldCount`, que ya existe y ya es el orden por defecto.
- La cuota está en 10 px gris: subirla de jerarquía.
- Jerarquía en la grilla: los destacados a doble ancho.
- Nombre comercial opcional, que la importación no pise.

> **Decidido: el precio service NO se muestra a quien no está registrado.** Exhibirlo
> invita a que un particular falsee datos para que lo den de alta como técnico. Se
> promociona donde solo miran técnicos: registro, WhatsApp y circulares.

### 3. SEO — el código está, falta tu parte

**Lo que ya está hecho** (23/10):

- **Google recibe páginas de verdad.** Antes, de cada producto veía el nombre dos veces y
  nada más. Ahora ve marca, código, precio de lista, stock, migas de pan, productos
  relacionados y datos estructurados (`Product`). Lo arman `frontend/api/og-*.js`; las
  personas siguen recibiendo la SPA.
- **Categorías con URL propia**: `/catalogo/lavarropas`, `/catalogo/lavarropas/bombas`. Para
  Google, cada categoría lista **todos** sus productos como links (antes veía 24: no
  scrollea). Los links viejos `?cat=` redirigen.
- **La home** le pasa a Google la dirección, el teléfono y el horario del panel.
- **El sitemap** suma las categorías, y la fecha de cada producto ahora es real: la
  importación solo escribe lo que cambió.
- Producto borrado → **404**, para que salga del índice.

**Lo que tenés que hacer vos** (20 minutos, sin código):

1. **Google Search Console** (search.google.com/search-console): agregar
   `refrigeracionayp.com` como *dominio*, verificarlo con el registro TXT que te da en el
   DNS, y en *Sitemaps* enviar `https://www.refrigeracionayp.com/sitemap.xml`. Después, en
   *Inspección de URLs*, pedir la indexación de la home y de 4 o 5 categorías. Es la única
   forma de ver qué indexa Google y qué no.
2. **Perfil de Empresa de Google** (business.google.com) con la misma dirección, teléfono y
   horario que el panel, y el link al sitio. Para "repuestos de refrigeración cerca de mí"
   pesa más que todo lo anterior.
3. **Dominio propio para las fotos** (ver la tabla de abajo).

> **Categorizar ahora también es SEO**: un producto sin categoría no aparece en ninguna
> página de categoría ni tiene relacionados, así que Google solo lo encuentra por el
> sitemap. El más vendido de la tienda (`12100321`, bolsa recolectora) está así.

---

## Pendientes que no dependen del código

| Qué | Dónde | Por qué importa |
|---|---|---|
| **Cambiar la contraseña de Atlas** | MongoDB Atlas → Database Access | La cadena de conexión se pegó en un chat. Después actualizar `MONGO_URI` en Railway. |
| `ADMIN_EMAIL` | Railway → Variables | Sin esto no llega el aviso de técnicos nuevos ni funciona el Reply-To. |
| Confirmar `RESEND_API_KEY` | Railway → Variables | Si falta, **ningún correo se manda** y falla en silencio. |
| Borrar `GMAIL_ACCOUNT`, `GMAIL_PASSWORD` | Railway → Variables | No las usa nadie; quedaron de antes de Resend. |
| Borrar `ADMIN_NAME`, `ADMIN_PASSWORD` | Railway → Variables | Solo las usa el script del primer admin. Tu contraseña está ahí en texto plano. |
| **DMARC** | DNS del dominio | `_dmarc` TXT = `v=DMARC1; p=none; rua=mailto:...`. Sin él, más chance de spam. |
| Plan pago de Resend | resend.com → Billing | El gratuito corta en **100 correos por día**. Una circular a más de 100 técnicos no entra. |
| Dominio propio de R2 | Cloudflare | Hoy las fotos salen por `pub-...r2.dev`, el dominio de desarrollo. |
| Copia de seguridad | `node Backend/src/scripts/backup.js` | Atlas cobra por los backups automáticos. |

---

## Cómo probar que todo anda

```powershell
# las suites del backend (necesitan mongodb-memory-server)
cd Backend
npm install --no-save mongodb-memory-server
node src/scripts/__test-importacion.mjs    # 13 pruebas — importación de Excel
node src/scripts/__test-catalogo.mjs       # 11 pruebas — parámetros del catálogo
node src/scripts/__test-combos.mjs         # 32 pruebas — combos y fecha del sitemap
node src/scripts/__test-busqueda.mjs       # 36 pruebas — buscador
node src/scripts/__test-marcas.mjs         # 13 pruebas — script de marcas
node src/scripts/__test-registro.mjs       # 39 pruebas — registro de técnicos
node src/scripts/__test-recuperacion.mjs   # 21 pruebas — contraseñas, backup y niveles
node src/scripts/__test-categorias.mjs     #  6 pruebas — menú de categorías
node src/scripts/__test-kit.mjs            # 10 pruebas — kit al carrito, medio metro y fotos en Órdenes

# el frontend
cd ../frontend
npm run lint    # 14 problemas es el valor normal, no sumar ninguno
npm run build
node scripts/__test-seo.mjs   # 28 pruebas — lo que ve Google (lee la API de producción)

# contra producción (pide el token de admin: F12 → Application → Local Storage → token)
node scripts/test-produccion.mjs TU_TOKEN
node scripts/verificar-matriculas.mjs TU_TOKEN
```

---

## Mapa rápido del código

| Dónde | Qué hay |
|---|---|
| `Backend/src/controllers/productsController.js` | Catálogo, búsqueda, importación de Excel |
| `Backend/src/utils/busqueda.js` | Armado del filtro de búsqueda (palabras, plurales, sinónimos, marcas) |
| `Backend/src/utils/vocabulario.js` | Las palabras que existen en el catálogo, para corregir hacia ellas |
| `Backend/src/controllers/serviceUserController.js` | Técnicos: registro, matrículas, exportaciones |
| `Backend/src/utils/combos.js` | Precio, stock y detalle de los combos |
| `Backend/src/controllers/comboController.js` | Armar combos, con toda la validación |
| `frontend/src/pages/AdminCombos.jsx` | La pantalla para armarlos |
| `Backend/src/controllers/kitController.js` | Kit de instalación (el mismo criterio de precio que los combos) |
| `Backend/src/scripts/asignarCategorias.mjs` | Asignación masiva de categorías |
| `Backend/src/scripts/corregirMarcas.mjs` | Corrección masiva de marcas mal escritas |
| `frontend/src/pages/Catalogo.jsx` | El catálogo público y su buscador |
| `frontend/src/components/ProductCard.jsx` | La tarjeta de producto |
| `frontend/api/og-product.js`, `og-categoria.js` | Las páginas que reciben Google y WhatsApp (las personas reciben la SPA). La home no tiene: Vercel sirve `index.html` antes de mirar las reglas, así que ahí Google ejecuta la SPA |
| `frontend/src/utils/negocio.js` | Dirección, teléfono y horario del panel como datos para Google (los usa la home) |
| `frontend/src/utils/slug.js` | La única forma de armar una URL de categoría (la usan la SPA y Google) |
| `frontend/src/utils/seo.js` | Títulos y descripciones, los mismos para la SPA y para Google |
| `MANUAL-EMPLEADOS.md` | Manual de uso, al día |

---

## Para retomar en otra computadora

1. `git pull` en `catalogo-ayp-v2`
2. Abrir Claude Code en la carpeta del proyecto
3. Decirle: **"leé ESTADO.md y seguimos"**

La conversación anterior no viaja entre computadoras, pero este archivo y los comentarios
del código tienen el porqué de cada decisión.
