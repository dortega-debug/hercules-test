// Publicar lo que está guardado pero sin publicar.
//
// POR QUÉ HACE FALTA
//
// En Storyblok, guardar y publicar son dos cosas. El sitio lee la versión
// publicada, así que una traducción guardada y no publicada no se ve: sale el
// español, sin error y sin aviso. Es la causa número uno de "ya lo cambié y no
// se refleja".
//
// Con una página se arregla a mano. Con ochenta cervezas, cada una su propia
// historia, no.
//
// Y hay un hueco del comando de traducir que este tapa: aquel solo publica las
// páginas que ÉL escribió. Si una cerveza ya traía su inglés —porque alguien
// la tradujo a mano en Storyblok y le dio Guardar—, la salta, y al saltarla
// tampoco la publica. Se quedaba guardada para siempre.
//
// NO TOCA EL CONTENIDO. Solo publica lo que ya está escrito.
//
// Uso:
//   npm run publicar                          ensayo: dice qué publicaría
//   npm run publicar -- --si                  publica todo lo pendiente
//   npm run publicar -- --solo cervezas/      solo esa carpeta
//   npm run publicar -- --solo cervezas/ --si

const TOKEN = process.env.STORYBLOK_PERSONAL_TOKEN;
const ESPACIO = process.env.STORYBLOK_SPACE_ID;
const HOSTS = { eu: "https://mapi.storyblok.com", us: "https://api-us.storyblok.com" };
const REGION = (process.env.STORYBLOK_REGION || "eu").toLowerCase();
const HOST = process.env.STORYBLOK_MAPI_HOST || HOSTS[REGION] || HOSTS.eu;

if (!TOKEN || !ESPACIO) {
  console.error("Falta STORYBLOK_PERSONAL_TOKEN o STORYBLOK_SPACE_ID en .env.local");
  process.exit(1);
}

const argv = process.argv.slice(2);
const guardar = argv.includes("--si");
const iSolo = argv.indexOf("--solo");
const prefijo = iSolo >= 0 ? argv[iSolo + 1] : null;

async function api(metodo, ruta) {
  const r = await fetch(`${HOST}/v1/spaces/${ESPACIO}${ruta}`, {
    method: metodo,
    headers: { Authorization: TOKEN, "Content-Type": "application/json" },
  });
  if (!r.ok) throw new Error(`${metodo} ${ruta} → ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.status === 204 ? null : r.json();
}

async function todas() {
  const out = [];
  for (let pagina = 1; ; pagina++) {
    const q = `/stories?per_page=100&page=${pagina}${prefijo ? `&starts_with=${encodeURIComponent(prefijo)}` : ""}`;
    const { stories } = await api("GET", q);
    if (!stories?.length) break;
    out.push(...stories);
    if (stories.length < 100) break;
  }
  return out.filter((s) => !s.is_folder);
}

async function main() {
  const historias = await todas();
  console.log(`${historias.length} páginas${prefijo ? ` bajo "${prefijo}"` : ""}.\n`);

  // Hay dos formas de estar sin publicar: no haberse publicado nunca, o
  // tener cambios guardados encima de lo que está publicado.
  const pendientes = historias.filter((s) => !s.published || s.unpublished_changes);
  if (!pendientes.length) {
    console.log("  Todo está publicado. Si aun así ves español en el sitio:");
    console.log("    · en local, reinicia npm run dev (hay una hora de caché)");
    console.log("    · en Vercel, espera una hora o vuelve a desplegar\n");
    return;
  }

  console.log(`  ${pendientes.length} sin publicar:\n`);
  for (const s of pendientes) {
    const motivo = !s.published ? "nunca publicada" : "cambios sin publicar";
    console.log(`    ${guardar ? "✓" : "·"} ${(s.name || s.slug).padEnd(34)} ${motivo}`);
  }

  if (!guardar) {
    console.log("\n  Esto fue un ensayo: no se publicó nada.");
    console.log(`  Para hacerlo:  npm run publicar${prefijo ? ` -- --solo ${prefijo} --si` : " -- --si"}`);
    return;
  }

  let bien = 0;
  const fallos = [];
  for (const s of pendientes) {
    try {
      // Publicar es un GET a /publish. No lleva cuerpo y no cambia el
      // contenido: toma lo guardado y lo pone en vivo.
      await api("GET", `/stories/${s.id}/publish`);
      bien++;
    } catch (e) {
      fallos.push([s.name || s.slug, e.message.slice(0, 80)]);
    }
  }

  console.log(`\n  ${bien} publicadas.`);
  if (fallos.length) {
    console.log(`  ${fallos.length} fallaron:`);
    for (const [n, m] of fallos) console.log(`    ✗ ${n}: ${m}`);
  }
  console.log("\n  El sitio guarda una hora de caché:");
  console.log("    · en local, reinicia npm run dev");
  console.log("    · en Vercel, espera o vuelve a desplegar");
}

main().catch((e) => {
  console.error("\n" + e.message);
  process.exit(1);
});
