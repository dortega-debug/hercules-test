// El mapa de "nombre del venue" → enlace a su parte de la página Venues.
//
// Sirve para que el lugar de un evento sea un enlace sin que nadie tenga
// que pegarlo a mano. Marketing escribe "Jardín Hércules" en el evento, y
// aquí se resuelve a /es/venues#jardin.
//
// El mapa sale de la propia página de Venues, no de una lista escrita en
// el código. Si mañana abren un venue nuevo o le cambian el nombre a uno,
// los enlaces de los eventos lo siguen solos. Una lista a mano se habría
// quedado vieja al primer cambio y nadie se habría dado cuenta.

import { cache } from "react";
import { cargarHistoria } from "./contenido";

const PAGINA = "venues";

// Para comparar nombres sin que estorben acentos, mayúsculas ni espacios
// de más: "JARDÍN HÉRCULES " y "jardin hercules" tienen que coincidir.
function normaliza(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function recoge(bloques, destino) {
  if (!Array.isArray(bloques)) return;
  for (const b of bloques) {
    if (!b || typeof b !== "object") continue;
    if (b.component === "venue_section") {
      const nombre = normaliza(b.name);
      const ancla = String(b.anchor || "").trim();
      if (nombre && ancla) destino.set(nombre, ancla);
    }
    // Los venues en columnas van anidados, así que hay que bajar.
    for (const clave of ["venues", "items", "body"]) {
      if (Array.isArray(b[clave])) recoge(b[clave], destino);
    }
  }
}

// cache() de React: aunque la página pida el mapa una vez por evento, la
// petición a Storyblok se hace una sola vez por render.
export const mapaDeVenues = cache(async function mapaDeVenues(lang) {
  const destino = new Map();
  try {
    const story = await cargarHistoria(PAGINA, lang);
    recoge(story?.content?.body, destino);
  } catch {
    // Sin mapa, el lugar se queda como texto. Es exactamente como se veía
    // antes, así que no se rompe nada.
  }
  return destino;
});

// El enlace para un lugar escrito a mano. Devuelve undefined cuando el
// texto no corresponde a ningún venue —"Centro Histórico", "por definir"—
// y entonces quien llama lo pinta como texto normal.
export async function enlaceDeLugar(lugar, lang) {
  const nombre = normaliza(lugar);
  if (!nombre) return undefined;

  const mapa = await mapaDeVenues(lang);
  let ancla = mapa.get(nombre);

  // Si no hay coincidencia exacta, se acepta que el texto contenga el
  // nombre de un venue ("Terraza del Jardín Hércules") o al revés. Se
  // prefiere el nombre más largo que encaje, para que "Tienda de Cerveza
  // Hércules" no pierda contra un hipotético "Tienda".
  if (!ancla) {
    let mejor = 0;
    for (const [clave, valor] of mapa) {
      if (clave.length > mejor && (nombre.includes(clave) || clave.includes(nombre))) {
        mejor = clave.length;
        ancla = valor;
      }
    }
  }

  return ancla ? `/${lang}/${PAGINA}#${ancla}` : undefined;
}
