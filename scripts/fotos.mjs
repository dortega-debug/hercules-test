// Fotos del seed: conservar las que el equipo ya eligió en Storyblok.
//
// Por defecto el seed NO sube fotos ni toca las que ya están puestas. Cuando
// una página se vuelve a cargar, sus fotos se copian de la versión que está
// en Storyblok: se emparejan por el identificador del bloque (_uid) y el
// nombre del campo, así que aunque se reordenen los bloques cada foto vuelve
// a su lugar, con su punto de enfoque.
//
// Para volver a subir las fotos de ejemplo (solo en una carga inicial):
//   npm run seed:pagina -- --pagina=home --con-fotos
//
// Va en su propio archivo para poder probarlo sin conectarse a Storyblok.

export const esFoto = (v) => Boolean(v && typeof v === "object" && v.fieldtype === "asset");
const esLocal = (v) => esFoto(v) && typeof v.filename === "string" && v.filename.startsWith("/");

// Mapa de las fotos de una historia: "uid::campo" -> foto
export function recogerFotos(nodo, uid = "raiz", mapa = new Map()) {
  if (Array.isArray(nodo)) {
    for (const n of nodo) recogerFotos(n, uid, mapa);
    return mapa;
  }
  if (!nodo || typeof nodo !== "object" || esFoto(nodo)) return mapa;
  const propio = nodo._uid || uid;
  for (const [campo, valor] of Object.entries(nodo)) {
    if (esFoto(valor)) {
      if (valor.filename) mapa.set(`${propio}::${campo}`, valor);
    } else if (Array.isArray(valor)) {
      valor.forEach((v, i) => {
        if (esFoto(v) && v.filename) mapa.set(`${propio}::${campo}[${i}]`, v);
      });
      recogerFotos(valor, propio, mapa);
    } else if (valor && typeof valor === "object") {
      recogerFotos(valor, propio, mapa);
    }
  }
  return mapa;
}

// Devuelve la función que recorre el contenido nuevo y deja cada foto como
// debe quedar. Recibe de fuera lo que depende del seed (subir, leer disco),
// para que la prueba pueda pasarle versiones de mentiras.
export function crearCambiarFotos({ subirFoto, subir = false, sitio = null, fs, path }) {
  const existeEnDisco = (rutaPublica) => {
    if (!fs || !path) return false;
    try {
      return fs.existsSync(path.join("public", rutaPublica));
    } catch {
      return false;
    }
  };

  const servirDesdeElSitio = (foto, cuenta) => {
    foto.id = null;
    if (sitio) foto.filename = `${sitio.replace(/\/$/, "")}${foto.filename}`;
    cuenta.sinSubir++;
  };

  async function resolverFoto(foto, clave, vivas, cuenta) {
    const viva = vivas.get(clave);
    if (viva) {
      // Se conserva la foto elegida por el equipo, con su punto de enfoque.
      // El texto alternativo del zip solo se usa si allá estaba vacío.
      const alt = foto.alt;
      for (const k of Object.keys(foto)) delete foto[k];
      Object.assign(foto, viva);
      if (alt && !foto.alt) foto.alt = alt;
      cuenta.conservadas++;
      return;
    }
    if (!esLocal(foto) || !existeEnDisco(foto.filename)) return;
    if (!subir) {
      servirDesdeElSitio(foto, cuenta);
      return;
    }
    try {
      Object.assign(foto, await subirFoto(foto.filename));
    } catch (e) {
      console.warn(`  aviso: ${e.message}. Se usará la foto del sitio.`);
      servirDesdeElSitio(foto, cuenta);
    }
  }

  return async function cambiarFotos(nodo, vivas = new Map(), cuenta = { conservadas: 0, sinSubir: 0 }, uid = "raiz") {
    if (Array.isArray(nodo)) {
      for (const n of nodo) await cambiarFotos(n, vivas, cuenta, uid);
      return cuenta;
    }
    if (!nodo || typeof nodo !== "object" || esFoto(nodo)) return cuenta;
    const propio = nodo._uid || uid;
    for (const [campo, valor] of Object.entries(nodo)) {
      if (esFoto(valor)) {
        await resolverFoto(valor, `${propio}::${campo}`, vivas, cuenta);
      } else if (Array.isArray(valor)) {
        for (let i = 0; i < valor.length; i++) {
          if (esFoto(valor[i])) await resolverFoto(valor[i], `${propio}::${campo}[${i}]`, vivas, cuenta);
        }
        await cambiarFotos(valor, vivas, cuenta, propio);
      } else if (valor && typeof valor === "object") {
        await cambiarFotos(valor, vivas, cuenta, propio);
      }
    }
    return cuenta;
  };
}
