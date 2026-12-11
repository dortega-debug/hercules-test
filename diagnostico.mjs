// Diagnóstico: pregunta a Storyblok lo mismo que pregunta el sitio.
//
// El seed y el menú hablan con la API de gestión (la del panel). El sitio
// lee por otra, la de entrega (CDN), con otro token y otro permiso. Que una
// funcione no dice nada de la otra, así que aquí se prueba la del sitio.
//
// Uso:  npm run diagnostico

const TOKEN = process.env.STORYBLOK_PREVIEW_TOKEN;
const REGION = (process.env.STORYBLOK_REGION || "eu").toLowerCase();
const VERSION = process.env.STORYBLOK_VERSION || "draft";

const HOSTS = {
  eu: "https://api.storyblok.com",
  us: "https://api-us.storyblok.com",
  ca: "https://api-ca.storyblok.com",
  ap: "https://api-ap.storyblok.com",
  cn: "https://app.storyblokchina.cn",
};

console.log("Variables de entorno");
console.log(`  STORYBLOK_PREVIEW_TOKEN  ${TOKEN ? `presente (${TOKEN.slice(0, 6)}…, ${TOKEN.length} caracteres)` : "FALTA ← sin esto el sitio corre en modo demo"}`);
console.log(`  STORYBLOK_REGION         ${REGION}${HOSTS[REGION] ? "" : "  ← región desconocida"}`);
console.log(`  STORYBLOK_VERSION        ${VERSION}`);
console.log(`  STORYBLOK_SPACE_ID       ${process.env.STORYBLOK_SPACE_ID || "(no definido; solo lo usa el seed)"}`);
console.log("");

if (!TOKEN) process.exit(1);
if (!HOSTS[REGION]) process.exit(1);

const explicacion = {
  401: "token inválido o de otro espacio",
  403: "el token no tiene permiso: suele ser el plan del espacio o un token de otra región",
  404: "esa historia no existe con esa versión",
  422: "parámetros mal formados",
  429: "Storyblok está limitando las peticiones; espera un minuto",
};

async function probar(slug, version, idioma) {
  const url = new URL(`${HOSTS[REGION]}/v2/cdn/stories/${slug}`);
  url.searchParams.set("token", TOKEN);
  url.searchParams.set("version", version);
  if (idioma) url.searchParams.set("language", idioma);
  const etiqueta = `${slug} (${version}${idioma ? `, ${idioma}` : ""})`;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.log(`  ✗ ${etiqueta.padEnd(30)} HTTP ${res.status} — ${explicacion[res.status] || "error"}`);
      return false;
    }
    const { story } = await res.json();
    const bloques = Array.isArray(story?.content?.body) ? story.content.body.length : 0;
    const menu = Array.isArray(story?.content?.menu) ? `${story.content.menu.length} entradas de menú` : "";
    console.log(`  ✓ ${etiqueta.padEnd(30)} ${bloques ? `${bloques} bloques` : ""}${menu}`);
    return true;
  } catch (e) {
    console.log(`  ✗ ${etiqueta.padEnd(30)} no hubo respuesta — ${e.message}`);
    return false;
  }
}

console.log("Lo que el sitio le pide a Storyblok");
const r = [];
r.push(await probar("configuracion", VERSION));
r.push(await probar("home", VERSION));
r.push(await probar("venues", VERSION));
r.push(await probar("home", VERSION, "en"));
console.log("");

// Si falló con la versión que usa el sitio, probamos la otra: muchas veces
// el problema es que el contenido está guardado pero no publicado.
if (r.some((x) => !x)) {
  const otra = VERSION === "published" ? "draft" : "published";
  console.log(`Misma prueba con version=${otra}, por si es cosa de publicar`);
  await probar("home", otra);
  await probar("configuracion", otra);
  console.log("");
}

console.log(r.every(Boolean) ? "Storyblok responde bien a todo lo que el sitio pide." : "Ahí está el problema: lo marcado con ✗ es lo que el sitio no puede leer.");

// ──────────────── Las franjas de las familias de cerveza ────────────────
//
// Para qué sirve: una familia con el modo puesto pero sin fotos ni tarjetas
// se ve EXACTAMENTE igual que antes, porque la franja de arriba solo se
// dibuja cuando hay material. Esto lee lo mismo que lee el sitio y dice, de
// una, en cuál de los tres sitios se atoró la cosa:
//
//   · Storyblok no tiene el material  → falta correr npm run aplicar -- --si
//   · Lo tiene en draft pero no en published → falta publicar la página
//   · Lo tiene en los dos pero el sitio no → es caché o falta desplegar
async function franjas(version) {
  const url = new URL(`${HOSTS[REGION]}/v2/cdn/stories/cerveceria`);
  url.searchParams.set("token", TOKEN);
  url.searchParams.set("version", version);
  url.searchParams.set("cv", Date.now());          // sin caché de Storyblok
  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.log(`  ✗ ${version}: HTTP ${res.status}`);
      return;
    }
    const { story } = await res.json();
    const familias = [];
    const buscar = (n) => {
      if (Array.isArray(n)) return n.forEach(buscar);
      if (!n || typeof n !== "object") return;
      if (n.component === "beer_family") familias.push(n);
      Object.values(n).forEach(buscar);
    };
    buscar(story?.content?.body);

    if (version === "draft") {
      // Qué secciones tiene la página. Sirve para ver de un vistazo si falta
      // alguna —Tradición cervecera, Otras bebidas fermentadas— en vez de
      // deducirlo por ausencia.
      const secciones = (story?.content?.body || []).map(
        (b) => (b.title || b.anchor || b.component) + (b.anchor ? ` (#${b.anchor})` : ""),
      );
      console.log("  secciones de Cervecería:");
      for (const x of secciones) console.log(`    · ${x}`);
    }

    if (!familias.length) {
      console.log(`  ✗ ${version}: no encontré ninguna familia en la página`);
      return;
    }
    console.log(`  ${version}:`);
    for (const f of familias) {
      const fotos = (f.images || []).filter((x) => x?.filename).length;
      const tar = (f.cards || []).filter(Boolean).length;
      const modo = f.top || "(sin modo)";
      const seVe = f.top === "fotos" ? fotos > 0 : f.top === "tarjetas" ? tar > 0 : null;
      const marca = seVe === null ? "·" : seVe ? "✓" : "✗";
      console.log(`    ${marca} ${(f.name || f.family || "?").padEnd(22)} ${modo.padEnd(11)} fotos: ${fotos}  tarjetas: ${tar}`);
    }
  } catch (e) {
    console.log(`  ✗ ${version}: no hubo respuesta — ${e.message}`);
  }
}

console.log("");
console.log("Franjas de las familias (✗ = tiene modo pero no tiene con qué dibujarse)");
await franjas("published");
await franjas("draft");
console.log(`  El sitio está leyendo: ${VERSION}`);

// ─────────────────────────── Instagram ───────────────────────────
//
// Las tareas programadas de Vercel no avisan cuando fallan. Si el permiso de
// Instagram se venciera, el carrusel se quedaría vacío sin decir nada, así
// que aquí se puede preguntar en voz alta cómo va.
//
// Necesita SITE_URL y CRON_SECRET en .env.local. Sin eso, solo dice qué hay
// configurado y se calla.
console.log("");
console.log("Instagram");

const feed = process.env.INSTAGRAM_FEED_URL?.trim();
const tokenIg = process.env.INSTAGRAM_TOKEN?.trim();

if (feed) {
  console.log("  Modo: Behold (INSTAGRAM_FEED_URL). El permiso lo mantiene Behold, aquí no hay nada que vigilar.");
} else if (!tokenIg) {
  console.log("  Sin conectar: el carrusel sale con el título y el botón al perfil, sin fotos.");
} else {
  console.log("  Modo: API de Instagram directo (INSTAGRAM_TOKEN).");
  const sitio = process.env.SITE_URL?.trim()?.replace(/\/+$/, "");
  const secreto = process.env.CRON_SECRET?.trim();

  if (!sitio || !secreto) {
    console.log("  Para ver cuántos días le quedan al permiso, pon SITE_URL y CRON_SECRET en .env.local.");
  } else {
    try {
      const res = await fetch(`${sitio}/api/instagram/refrescar`, {
        headers: { Authorization: `Bearer ${secreto}` },
      });
      const datos = await res.json();
      const e = datos.estado || {};
      console.log(`  Almacén para el token renovado: ${e.hayBlob ? "conectado" : "FALTA ← sin esto el permiso caduca a los 60 días"}`);
      if (e.diasRestantes === null || e.diasRestantes === undefined) {
        console.log("  Todavía no se ha renovado ninguna vez; la tarea diaria lo hará sola.");
      } else if (e.diasRestantes < 0) {
        console.log(`  ✗ EL PERMISO YA VENCIÓ. Hay que sacar uno nuevo en developers.facebook.com.`);
      } else if (e.diasRestantes < 10) {
        console.log(`  ✗ Le quedan ${e.diasRestantes} días y no se está renovando. Revisa la tarea en Vercel.`);
      } else {
        console.log(`  ✓ Le quedan ${e.diasRestantes} días (origen: ${e.origen}).`);
      }
      console.log(`  Última respuesta de la tarea: ${datos.mensaje || datos.motivo}`);
    } catch (error) {
      console.log(`  No se pudo preguntarle al sitio: ${error?.message || error}`);
    }
  }
}
