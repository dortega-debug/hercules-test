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
