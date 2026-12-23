// Qué cervezas hay en Storyblok y cuáles están repetidas.
//
// POR QUÉ EXISTE ESTO
//
// El sitio pinta en cada familia TODAS las cervezas de la carpeta que
// tengan esa línea y estén disponibles. No deduplica ni corrige nada, a
// propósito: si una cerveza está dos veces en Storyblok, sale dos veces en
// la página, y es lo correcto —esconderla por lo bajo sería peor, porque
// entonces alguien sube una cerveza nueva, no aparece, y no hay forma de
// saber por qué.
//
// Duplicar una cerveza para usarla de plantilla es lo más normal del mundo
// y es justo como aparece la copia de más. Este comando la encuentra.
//
// NO BORRA NADA. Solo mira y reporta. El borrado se hace en Storyblok, a
// mano, viendo cuál es cuál.
//
// Uso:  npm run cervezas
//       npm run cervezas -- --todas   (lista también las que no se repiten)

import fs from "node:fs";

const TOKEN = process.env.STORYBLOK_PERSONAL_TOKEN;
const ESPACIO = process.env.STORYBLOK_SPACE_ID;
const HOSTS = { eu: "https://mapi.storyblok.com", us: "https://api-us.storyblok.com" };
const REGION = (process.env.STORYBLOK_REGION || "eu").toLowerCase();
const HOST = process.env.STORYBLOK_MAPI_HOST || HOSTS[REGION] || HOSTS.eu;
const todas = process.argv.includes("--todas");

if (!TOKEN || !ESPACIO) {
  console.error("Falta STORYBLOK_PERSONAL_TOKEN o STORYBLOK_SPACE_ID en .env.local");
  process.exit(1);
}

async function api(ruta) {
  const r = await fetch(`${HOST}/v1/spaces/${ESPACIO}${ruta}`, { headers: { Authorization: TOKEN } });
  if (!r.ok) throw new Error(`GET ${ruta} → ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

// Para comparar nombres: sin acentos, sin mayúsculas, sin espacios de más.
// "República" y "republica " son la misma cerveza escrita por dos personas.
const clave = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

const LINEAS = { linea: "de línea", temporada: "de temporada" };

async function main() {
  const cervezas = [];
  for (let pagina = 1; ; pagina++) {
    const { stories } = await api(`/stories?per_page=100&page=${pagina}&starts_with=cervezas/`);
    if (!stories?.length) break;
    for (const s of stories) if (!s.is_folder) cervezas.push(s);
    if (stories.length < 100) break;
  }

  // El listado no trae el contenido, así que hay que abrir cada una.
  const fichas = [];
  for (const r of cervezas) {
    const { story } = await api(`/stories/${r.id}`);
    const c = story.content || {};
    if (c.component !== "cerveza") continue;
    fichas.push({
      slug: story.slug,
      nombre: c.name || story.name,
      linea: c.line || "—",
      disponible: c.available !== false,
      publicada: Boolean(story.published),
    });
  }

  console.log(`${fichas.length} cervezas en la carpeta.\n`);

  // Se agrupan por nombre Y línea: una misma receta puede existir a
  // propósito en dos líneas distintas; repetida dentro de la misma línea,
  // no. Solo cuentan las disponibles, que son las que el sitio pinta.
  const grupos = new Map();
  for (const f of fichas) {
    if (!f.disponible) continue;
    const k = `${clave(f.nombre)}|${f.linea}`;
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(f);
  }

  const repetidas = [...grupos.values()].filter((g) => g.length > 1);

  if (!repetidas.length) {
    console.log("  Ninguna repetida. Si ves una cerveza dos veces en la");
    console.log("  página, avísame: entonces no es el contenido.\n");
  } else {
    console.log(`  ${repetidas.length} cerveza(s) repetida(s) dentro de su misma línea:\n`);
    for (const g of repetidas) {
      console.log(`  ✗ ${g[0].nombre}  (${LINEAS[g[0].linea] || g[0].linea}) — ${g.length} veces:`);
      for (const f of g) {
        console.log(`       slug: ${f.slug.padEnd(28)} ${f.publicada ? "publicada" : "borrador"}`);
      }
      console.log("");
    }
    console.log("  Qué hacer, en Storyblok, en la carpeta Cervezas:");
    console.log("    · Abre las dos y quédate con la que tenga la foto y los datos buenos.");
    console.log("    · A la otra, o la borras, o le quitas la palomita de \"available\".");
    console.log("      Quitar la palomita la saca del sitio sin perderla, por si acaso.");
    console.log("    · Si la borras, vuelve a publicar la página de Cervecería.\n");
  }

  if (todas) {
    console.log("Todas:\n");
    for (const f of fichas.sort((a, b) => a.linea.localeCompare(b.linea) || a.nombre.localeCompare(b.nombre))) {
      const marca = f.disponible ? " " : "·";
      console.log(`  ${marca} ${f.nombre.padEnd(26)} ${(LINEAS[f.linea] || f.linea).padEnd(14)} ${f.slug}`);
    }
    console.log("\n  (· = no disponible, no sale en el sitio)");
  } else if (fichas.length) {
    console.log("  Para ver la lista completa: npm run cervezas -- --todas");
  }
}

main().catch((e) => {
  console.error("\n" + e.message);
  process.exit(1);
});
