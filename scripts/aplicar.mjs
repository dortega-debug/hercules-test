// Aplica SOLO los cambios de estructura nuevos, sin pisar el contenido.
//
// Para qué sirve: "npm run seed:pagina" reemplaza la página entera con la
// copia local, y con ella todos los textos que marketing haya escrito en
// Storyblok. Este script hace lo contrario: toma la página que ya está en
// Storyblok y le cambia únicamente lo que hace falta.
//
// Qué toca, y nada más:
//   Cervecería
//     1. El carrusel de fotos pasa a Galería (las mismas fotos, con fundido)
//     2. "Dónde encontrarnos" pasa de lista de texto a muro de logos
//     3. Les pone el ancla a las cuatro secciones, si está vacía
//     4. Deja Tours antes de Dónde encontrarnos, y el cierre al final
//   Venues
//     5. Agrega una galería después de la portada
//
// Qué NO toca: ningún otro bloque, ningún texto, ninguna foto. Las fotos de
// las galerías salen de las que YA están en Storyblok, así que no sube ni
// cambia ninguna.
//
// Se puede correr dos veces sin miedo: lo que ya está hecho lo salta.
//
// Uso:  npm run aplicar            (solo muestra lo que haría)
//       npm run aplicar -- --si    (lo guarda)

const TOKEN = process.env.STORYBLOK_PERSONAL_TOKEN;
const ESPACIO = process.env.STORYBLOK_SPACE_ID;
const REGION = (process.env.STORYBLOK_REGION || "eu").toLowerCase();

const HOSTS = {
  eu: "https://mapi.storyblok.com",
  us: "https://api-us.storyblok.com",
  ca: "https://api-ca.storyblok.com",
  ap: "https://api-ap.storyblok.com",
  cn: "https://app.storyblokchina.cn",
};

if (!TOKEN || !ESPACIO) {
  console.error("Falta STORYBLOK_PERSONAL_TOKEN o STORYBLOK_SPACE_ID en .env.local");
  process.exit(1);
}
if (!HOSTS[REGION]) {
  console.error(`Región desconocida "${REGION}". Usa: ${Object.keys(HOSTS).join(", ")}`);
  process.exit(1);
}

const BASE = `${HOSTS[REGION]}/v1/spaces/${ESPACIO}`;
const guardar = process.argv.includes("--si");
const uid = () => crypto.randomUUID();

async function api(metodo, ruta, cuerpo) {
  const res = await fetch(BASE + ruta, {
    method: metodo,
    headers: { Authorization: TOKEN, "Content-Type": "application/json" },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  if (!res.ok) throw new Error(`${metodo} ${ruta} → ${res.status} ${await res.text()}`);
  return res.json();
}

async function traer(slug) {
  const { stories = [] } = await api("GET", `/stories/?with_slug=${slug}`);
  if (!stories[0]) return null;
  const { story } = await api("GET", `/stories/${stories[0].id}`);
  return story;
}

const ml = (u) => ({ id: "", url: u, linktype: "url", fieldtype: "multilink", cached_url: u });
const archivo = (ruta, alt = "") => ({
  id: null, alt, name: "", focus: "", title: "", filename: ruta, fieldtype: "asset",
});

// Los logos de Hércules. Se sirven desde el propio sitio, no se suben a
// Storyblok: así no aparecen duplicados en la biblioteca de medios.
const MARCAS = [
  ["Jardín Hércules", "jardin.svg", "/venues#jardin"],
  ["Almacén Hércules", "almacen.svg", "/venues#almacen"],
  ["Taberna Hércules", "taberna.svg", "/venues#taberna"],
  ["Lagerbar", "lagerbar.svg", "/venues#lagerbar"],
  ["Tienda de Cerveza Hércules", "tienda-cerveza.svg", "/venues#tienda-de-cerveza"],
  ["Buenavista", "buenavista.svg", "/venues#buenavista"],
  ["Hotel Hércules", "hotel.svg", "https://hotelhercules.com/queretaro"],
  ["Compañía Cervecera Hércules", "cerveceria.svg", "/cerveceria"],
];

const ANCLAS = {
  "Quiénes somos": "quienes-somos",
  "Nuestras cervezas": "nuestras-cervezas",
  "Dónde encontrarnos": "donde-encontrarnos",
  Tours: "tours",
};

// Saca todas las fotos de un bloque, vengan de donde vengan
function fotosDe(nodo, salida = []) {
  if (Array.isArray(nodo)) nodo.forEach((n) => fotosDe(n, salida));
  else if (nodo && typeof nodo === "object") {
    if (typeof nodo.filename === "string" && nodo.filename) salida.push(nodo);
    else Object.values(nodo).forEach((v) => fotosDe(v, salida));
  }
  return salida;
}

const cambios = [];
const apunta = (txt) => {
  cambios.push(txt);
  console.log("   " + txt);
};

// ───────────────────────────── Cervecería ─────────────────────────────
async function cerveceria() {
  const story = await traer("cerveceria");
  if (!story) return console.log("Cervecería: no existe en Storyblok, se salta.");
  console.log("\nCervecería");
  const body = story.content?.body;
  if (!Array.isArray(body)) return console.log("   (sin cuerpo, se salta)");
  let tocado = false;

  // 1. El carrusel pasa a galería, con sus mismas fotos
  const i = body.findIndex((b) => b.component === "carousel");
  if (i >= 0) {
    const viejo = body[i];
    const fotos = fotosDe(viejo.items || []);
    body[i] = {
      _uid: viejo._uid,
      component: "galeria",
      anchor: viejo.anchor || "",
      title: viejo.title || "",
      intro: viejo.intro || "",
      ratio: "16:9",
      images: fotos,
    };
    for (const k of Object.keys(viejo)) if (k.includes("__i18n__")) body[i][k] = viejo[k];
    apunta(`carrusel "${viejo.title || "(sin título)"}" -> galería, con sus ${fotos.length} fotos`);
    tocado = true;
  } else if (body.some((b) => b.component === "galeria")) {
    console.log("   la galería ya estaba puesta");
  }

  // 2. "Dónde encontrarnos" pasa a muro de logos
  const j = body.findIndex(
    (b) => b.component !== "logos" && (b.anchor === "donde-encontrarnos" || /d[óo]nde encontrarnos|where to find/i.test(b.title || "")),
  );
  if (j >= 0) {
    const viejo = body[j];
    body[j] = {
      _uid: viejo._uid,
      component: "logos",
      anchor: "donde-encontrarnos",
      title: viejo.title || "Dónde encontrarnos",
      text: viejo.intro || viejo.text || "",
      link_label: viejo.link_label || "",
      link: viejo.link || ml(""),
      items: MARCAS.map(([nombre, svg, url]) => ({
        _uid: uid(), component: "logo_item", name: nombre,
        image: archivo(`/logos/${svg}`, nombre), link: ml(url),
      })),
    };
    for (const k of Object.keys(viejo)) if (k.includes("__i18n__")) body[j][k] = viejo[k];
    apunta(`"${viejo.title || "Dónde encontrarnos"}" -> muro con ${MARCAS.length} logos`);
    tocado = true;
  } else if (body.some((b) => b.component === "logos")) {
    console.log("   el muro de logos ya estaba puesto");
  }

  // 3. Las anclas, solo si están vacías
  for (const b of body) {
    const destino = ANCLAS[(b.title || "").trim()];
    if (destino && !b.anchor?.trim()) {
      b.anchor = destino;
      apunta(`ancla "${destino}" en "${b.title}"`);
      tocado = true;
    }
  }

  // 4. Tours antes de Dónde encontrarnos, y el cierre al final
  const pos = (f) => body.findIndex(f);
  const t = pos((b) => b.anchor === "tours");
  const d = pos((b) => b.anchor === "donde-encontrarnos");
  if (t >= 0 && d >= 0 && t > d) {
    const [tours] = body.splice(t, 1);
    body.splice(body.findIndex((b) => b.anchor === "donde-encontrarnos"), 0, tours);
    apunta("Tours movido antes de Dónde encontrarnos");
    tocado = true;
  }
  const c = pos((b) => b.component === "cta");
  if (c >= 0 && c !== body.length - 1) {
    body.push(...body.splice(c, 1));
    apunta("el bloque de cierre movido al final");
    tocado = true;
  }

  if (!tocado) return console.log("   ya estaba todo aplicado, no hay nada que hacer");
  await escribir(story);
}

// ─────────────────────────────── Venues ───────────────────────────────
async function venues() {
  const story = await traer("venues");
  if (!story) return console.log("\nVenues: no existe en Storyblok, se salta.");
  console.log("\nVenues");
  const body = story.content?.body;
  if (!Array.isArray(body)) return console.log("   (sin cuerpo, se salta)");

  if (body.some((b) => b.component === "galeria")) return console.log("   la galería ya estaba puesta");

  // Las fotos salen de los propios venues: una por lugar, las primeras cinco
  const fotos = body
    .filter((b) => b.component === "venue_section")
    .map((b) => b.image)
    .filter((f) => f?.filename)
    .slice(0, 5);

  if (!fotos.length) return console.log("   los venues no tienen foto todavía, no hay con qué armarla");

  const corte = body.findIndex((b) => b.component === "venue_section");
  body.splice(corte < 0 ? body.length : corte, 0, {
    _uid: uid(), component: "galeria", anchor: "",
    title: "Los espacios", title__i18n__en: "The spaces",
    intro: "", ratio: "16:9", images: fotos,
  });
  apunta(`galería nueva antes del primer venue, con ${fotos.length} fotos de los propios venues`);
  await escribir(story);
}

async function escribir(story) {
  if (!guardar) return console.log("   --- no se guardó nada (corre con --si para aplicarlo) ---");
  await api("PUT", `/stories/${story.id}`, {
    story: { name: story.name, slug: story.slug, content: story.content },
    publish: story.published ? 1 : 0,
  });
  console.log("   guardado" + (story.published ? " y publicado" : " como borrador"));
}

console.log(guardar ? "Aplicando cambios en Storyblok…" : "Vista previa: no se va a guardar nada.");
await cerveceria();
await venues();
console.log(
  cambios.length
    ? `\n${cambios.length} cambio(s)${guardar ? " aplicados." : ". Corre otra vez con --si para guardarlos."}`
    : "\nNo había nada que cambiar.",
);
