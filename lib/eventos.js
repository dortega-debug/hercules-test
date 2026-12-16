// Los eventos de la página Cartelera, para que otras páginas los reutilicen.
//
// Marketing pidió que lo que cargan en una sola parte salga también en la
// portada. Lo que NO se hizo fue duplicar: si los eventos se capturaran en
// las dos páginas, tarde o temprano una se queda vieja y el sitio acaba
// anunciando un concierto que ya pasó. Así que hay un solo lugar donde se
// escriben —la página Cartelera— y la portada los lee de ahí.
//
// La dirección importa: la Cartelera es la fuente porque es la que los
// tiene todos. Al revés no funcionaría, porque la portada enseña solo los
// próximos y la Cartelera se quedaría sin el resto.

import { getStoryblokApi } from "@storyblok/react/rsc";

import { cargarHistoria } from "./contenido";
import { idiomaBase } from "./i18n";
import { version } from "./storyblok-datos";
import { prepararEnlaces } from "./utilidades";

const PAGINA = "cartelera";
const CARPETA = "eventos/";
const conectado = Boolean(process.env.STORYBLOK_PREVIEW_TOKEN);
const ZONA = "America/Mexico_City";

// El día de hoy como "2026-12-15", en la hora de Querétaro y no en UTC.
// Con UTC, a partir de las 6 de la tarde el sitio ya se cree en mañana y
// un evento de esta noche desaparecería de la portada mientras la gente
// todavía va en camino.
function hoy() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// Storyblok guarda las fechas como "2026-12-20 21:00". Solo interesa el
// día, y comparado como texto: "2026-12-20" >= "2026-12-15" es verdad sin
// convertir nada a hora local ni arriesgarse a un desfase de zona horaria.
const dia = (ev) => (typeof ev?.date === "string" ? ev.date.slice(0, 10) : "");

function vigente(ev, desde) {
  const d = dia(ev);
  // Sin fecha no se puede saber si ya pasó, así que se queda. Un evento sin
  // fecha es casi siempre algo permanente ("todos los jueves"), y esconderlo
  // sería peor que mostrarlo.
  return !d || d >= desde;
}

function porFecha(a, b) {
  const da = dia(a);
  const db = dia(b);
  if (da && db) return da < db ? -1 : da > db ? 1 : 0;
  if (da) return -1; // los que tienen fecha van primero
  if (db) return 1;
  return 0;
}

// Devuelve los eventos próximos de la página Cartelera, ya ordenados y
// listos para pintar. Si algo falla —la página no existe, Storyblok no
// contesta— devuelve una lista vacía y quien llama se queda con los suyos.
export async function eventosDeCartelera(lang, { limite = 0 } = {}) {
  let story = null;
  try {
    story = await cargarHistoria(PAGINA, lang);
  } catch {
    return [];
  }

  const cuerpo = story?.content?.body;
  if (!Array.isArray(cuerpo)) return [];

  // Puede haber más de un bloque de eventos en esa página (conciertos,
  // temporada, lo que agreguen después). Se juntan todos.
  const crudos = cuerpo
    .filter((b) => b?.component === "cartelera")
    .flatMap((b) => (Array.isArray(b.items) ? b.items : []))
    .filter(Boolean);

  const desde = hoy();
  const proximos = crudos.filter((ev) => vigente(ev, desde)).sort(porFecha);
  const recortados = limite > 0 ? proximos.slice(0, limite) : proximos;

  // Los enlaces vienen sin idioma porque se guardaron en otra página: hay
  // que pasarlos por el mismo preparador que usa la página al pintarse, o
  // el botón de un evento mandaría a /evento en vez de /es/evento.
  return prepararEnlaces(recortados, lang);
}


// ─────────────────── Los eventos de la carpeta "eventos" ───────────────────
//
// Igual que las cervezas: cada evento es una historia suya, dentro de una
// carpeta. Marketing lo captura una vez y sale solo en la portada y en la
// Cartelera, sin tener que acordarse de pegarlo en dos sitios.
//
// Por qué una carpeta y no bloques dentro de una página: un evento que
// vive en la página de Cartelera solo existe ahí. Uno que es historia
// propia se puede enseñar donde haga falta —hoy en dos partes, mañana en
// la de un venue— y además se publica y se despublica por su cuenta, que
// es justo lo que se necesita cuando un concierto se cancela.
export async function eventosDeCarpeta(lang, { limite = 0 } = {}) {
  // En modo demo no hay carpeta: se usan los de la página, que es lo que
  // trae el repositorio. Así el sitio se puede ver sin Storyblok.
  if (!conectado) return eventosDeCartelera(lang, { limite });

  let historias = [];
  try {
    const { data } = await getStoryblokApi().get("cdn/stories", {
      version: version(),
      starts_with: CARPETA,
      content_type: "evento",
      per_page: 100,
      ...(lang !== idiomaBase && { language: lang }),
    });
    historias = data?.stories || [];
  } catch {
    // La carpeta todavía no existe, o Storyblok no contesta. Se cae a los
    // eventos de la página de Cartelera, que es como funcionaba antes:
    // así el sitio nunca se queda sin cartelera por esto.
    return eventosDeCartelera(lang, { limite });
  }

  // Carpeta creada pero vacía: mientras migran, siguen valiendo los de la
  // página. El día que agreguen el primero, manda la carpeta.
  if (!historias.length) return eventosDeCartelera(lang, { limite });

  const crudos = historias
    // El identificador sale del uuid de la HISTORIA, nunca del _uid que
    // trae su contenido. Ese segundo se repite entre fichas —al duplicar
    // una, o porque Storyblok lo reutiliza en los tipos de contenido— y
    // React, que usa esta clave para saber cuál es cuál, acababa pintando
    // una ficha dos veces y perdiendo otra. Era el "tengo tres eventos y
    // solo salen dos, repetidos".
    .map((s) => ({ ...s.content, _uid: s.uuid, _slug: s.full_slug }))
    .filter(Boolean);

  const desde = hoy();
  const proximos = crudos.filter((ev) => vigente(ev, desde)).sort(porFecha);
  const recortados = limite > 0 ? proximos.slice(0, limite) : proximos;
  return prepararEnlaces(recortados, lang);
}
