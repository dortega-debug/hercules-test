// Aplica SOLO el menú de "Configuración del sitio" en Storyblok.
//
// Para qué sirve: el seed normal reemplaza la configuración completa, y con
// ella la dirección, el teléfono, el correo y las redes que ya hayas escrito.
// Este script toma la configuración que ya está en Storyblok, le cambia
// únicamente el menú principal y el secundario, y la vuelve a guardar. Todo
// lo demás se queda igual.
//
// Uso:  npm run menu
//       npm run menu -- --ver     (solo muestra lo que haría, no guarda nada)

import fs from "node:fs";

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
const soloVer = process.argv.includes("--ver");

async function api(metodo, ruta, cuerpo) {
  const res = await fetch(BASE + ruta, {
    method: metodo,
    headers: { Authorization: TOKEN, "Content-Type": "application/json" },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  if (!res.ok) throw new Error(`${metodo} ${ruta} → ${res.status} ${await res.text()}`);
  return res.json();
}

const local = JSON.parse(fs.readFileSync("storyblok/paginas/configuracion.json", "utf8"));
const menuNuevo = local.content?.menu ?? local.menu ?? [];
const secundarioNuevo = local.content?.secondary_menu ?? local.secondary_menu ?? [];

const lista = (m, sangria = "  ") =>
  m
    .map(
      (x) =>
        `${sangria}${x.label}${x.link?.cached_url ? ` → ${x.link.cached_url}` : " (sin página)"}` +
        (x.children?.length ? "\n" + lista(x.children, sangria + "    ") : ""),
    )
    .join("\n");

console.log("Menú que se va a aplicar:\n" + lista(menuNuevo) + "\n");

const { stories } = await api("GET", "/stories?search_term=configuracion&per_page=25");
const historia = stories.find((s) => s.slug === "configuracion" || s.full_slug === "configuracion");
if (!historia) {
  console.error("No encontré la historia 'configuracion' en Storyblok. Córrela primero con npm run seed:pagina -- --pagina=configuracion");
  process.exit(1);
}

const { story } = await api("GET", `/stories/${historia.id}`);
const conservados = Object.keys(story.content).filter((k) => k !== "menu" && k !== "secondary_menu");
console.log(`Se conservan sin tocar ${conservados.length} campos: ${conservados.join(", ")}\n`);

if (soloVer) {
  console.log("Lo que hay ahora mismo en Storyblok:");
  console.log("  component:", JSON.stringify(story.content.component));
  console.log("  menú actual:", Array.isArray(story.content.menu) ? `${story.content.menu.length} entradas` : JSON.stringify(story.content.menu));
  if (Array.isArray(story.content.menu)) {
    for (const m of story.content.menu) {
      const hijos = m?.children;
      console.log(
        `    ${m?.label ?? "(sin texto)"} · component=${m?.component ?? "(falta)"} · children=${
          Array.isArray(hijos) ? hijos.length : JSON.stringify(hijos)
        }`,
      );
    }
  }
  console.log("\n--ver: no se guardó nada.");
  process.exit(0);
}

// Se manda SOLO lo que se puede escribir. Reenviar la historia completa
// incluye campos que el servidor genera (uuid, fechas, versiones) y puede
// dejarla en mal estado.
const contenido = { ...story.content, menu: menuNuevo, secondary_menu: secundarioNuevo };
const cambio = {
  story: { name: story.name, slug: story.slug, content: contenido },
  publish: 1,
};

await api("PUT", `/stories/${story.id}`, cambio);
console.log("Listo: menú actualizado y publicado. Lo demás quedó como estaba.");
