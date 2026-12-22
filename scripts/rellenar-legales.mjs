// Llena Términos, Privacidad y Preguntas frecuentes con el texto real.
//
// Por qué hace falta un script aparte: "npm run aplicar" CREA esas tres
// páginas si no están, pero si ya están no las toca (a propósito: es lo que
// evita pisar lo que escribe marketing). Como se crearon antes de que
// tuviéramos el texto real y el acordeón, se quedaron con el relleno de
// "Texto pendiente" y nunca les entró nada.
//
// Qué hace:
//   1. Se baja la página que está en Storyblok y la guarda en respaldos/
//   2. Revisa si tiene texto que NO sea relleno. Si encuentra algo, NO la
//      toca y te dice qué encontró, para que lo veas antes de decidir
//   3. Si solo tiene relleno, le pone el cuerpo nuevo (acordeones + texto)
//   4. Si ya le habían puesto foto a la portada, la respeta
//   5. La deja como BORRADOR: nadie ve nada hasta que ustedes publiquen
//      (con --publicar la deja publicada de una vez)
//
// No sube ni cambia ninguna foto. No toca ninguna otra página.
//
// Uso:  npm run legales              (solo muestra lo que haría)
//       npm run legales -- --si      (lo guarda, como borrador)
//       npm run legales -- --si --publicar (lo guarda y lo publica)
//       npm run legales -- --si --forzar   (pisa aunque haya texto propio)
//       npm run legales -- --solo terminos,privacidad   (solo esas páginas)

import fs from "node:fs";
import path from "node:path";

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

const HOST = process.env.STORYBLOK_MAPI_HOST || HOSTS[REGION] || HOSTS.eu;
const guardar = process.argv.includes("--si");
const forzar = process.argv.includes("--forzar");
const publicar = process.argv.includes("--publicar");

// Con qué páginas trabajar. Sin esto, cualquier operación es las tres o
// ninguna, y no siempre conviene: reemplazar términos y privacidad es
// cambiar relleno por el texto bueno, pero reemplazar preguntas frecuentes
// cambia respuestas de ejemplo por nada, porque todavía no las tenemos.
// Peor es dejar el acordeón vacío que dejarlo con un ejemplo que se nota.
const solo = (() => {
  const i = process.argv.indexOf("--solo");
  if (i === -1 || !process.argv[i + 1]) return null;
  return process.argv[i + 1].split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
})();

const PAGINAS = [
  { slug: "terminos-y-condiciones", nombre: "Términos y condiciones" },
  { slug: "politica-de-privacidad", nombre: "Aviso de privacidad" },
  { slug: "preguntas-frecuentes", nombre: "Preguntas frecuentes" },
];

// Lo que escribimos nosotros como relleno cuando no había texto. Si una
// sección dice esto, no es de nadie: se puede reemplazar sin perder nada.
const RELLENOS = [/^texto pendiente/i, /^lorem ipsum/i, /^pendiente\b/i];

async function api(metodo, ruta, cuerpo) {
  const r = await fetch(`${HOST}/v1/spaces/${ESPACIO}${ruta}`, {
    method: metodo,
    headers: { Authorization: TOKEN, "Content-Type": "application/json" },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  if (!r.ok) throw new Error(`${metodo} ${ruta} → ${r.status} ${await r.text()}`);
  return r.json();
}

async function traer(slug) {
  const { stories } = await api("GET", `/stories?with_slug=${encodeURIComponent(slug)}`);
  if (!stories?.length) return null;
  const { story } = await api("GET", `/stories/${stories[0].id}`);
  return story;
}

// Junta todo el texto suelto de un contenido, venga de donde venga: campos
// normales, richtext, bloques anidados. Es como vemos si alguien escribió.
function textos(nodo, acc = []) {
  if (typeof nodo === "string") {
    const t = nodo.trim();
    if (t) acc.push(t);
  } else if (Array.isArray(nodo)) {
    for (const v of nodo) textos(v, acc);
  } else if (nodo && typeof nodo === "object") {
    // Una foto entera se salta: su "alt" y su nombre de archivo no son
    // texto que alguien haya escrito, y si los contáramos, cualquier
    // portada con texto alternativo bloquearía el llenado.
    if ("filename" in nodo || nodo.fieldtype === "asset") return acc;
    for (const [clave, valor] of Object.entries(nodo)) {
      // Nada de esto es texto que alguien haya escrito.
      if (["_uid", "component", "plugin", "id", "filename", "fieldtype", "type"].includes(clave)) continue;
      textos(valor, acc);
    }
  }
  return acc;
}

const esRelleno = (t) => RELLENOS.some((r) => r.test(t));

// Busca la foto que le hayan puesto a la portada, para no borrarla.
function fotoDePortada(contenido) {
  const hero = (contenido?.body || []).find((b) => b?.component === "hero");
  return hero?.image?.filename ? hero.image : null;
}

function uidsNuevos(nodo) {
  if (Array.isArray(nodo)) return nodo.map(uidsNuevos);
  if (nodo && typeof nodo === "object") {
    const salida = {};
    for (const [clave, valor] of Object.entries(nodo)) {
      salida[clave] = clave === "_uid" ? crypto.randomUUID() : uidsNuevos(valor);
    }
    return salida;
  }
  return nodo;
}

function respaldar(slug, story) {
  const carpeta = "respaldos";
  fs.mkdirSync(carpeta, { recursive: true });
  const sello = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  const ruta = path.join(carpeta, `${slug}-${sello}.json`);
  fs.writeFileSync(ruta, JSON.stringify(story, null, 2) + "\n");
  return ruta;
}

async function main() {
  console.log(guardar ? "Guardando cambios.\n" : "Vista previa: no se va a guardar nada.\n");
  let hechas = 0;

  for (const pagina of PAGINAS) {
    if (solo && !solo.some((x) => pagina.slug.includes(x) || pagina.nombre.toLowerCase().includes(x))) continue;
    console.log(`${pagina.nombre}`);

    const archivo = `storyblok/paginas/${pagina.slug}.json`;
    if (!fs.existsSync(archivo)) {
      console.log(`   ✗ falta ${archivo}, se salta\n`);
      continue;
    }

    const story = await traer(pagina.slug);
    if (!story) {
      console.log("   ✗ no está en Storyblok. Córrele antes: npm run aplicar -- --si\n");
      continue;
    }

    const nuevo = uidsNuevos(JSON.parse(fs.readFileSync(archivo, "utf8")));
    const cuerpoNuevo = nuevo.content?.body || nuevo.body;
    if (!cuerpoNuevo) {
      console.log("   ✗ el archivo local no trae cuerpo, se salta\n");
      continue;
    }

    // Lo que ya dice la página, menos lo que también está en nuestro texto
    // nuevo (títulos, preguntas) y menos el relleno. Lo que sobre es de
    // alguien y no se pisa.
    const mios = new Set(textos(nuevo));
    const ajeno = [...new Set(textos(story.content))].filter(
      (t) => !mios.has(t) && !esRelleno(t) && t.length > 2,
    );

    if (ajeno.length && !forzar) {
      console.log(`   ⚠ NO la toco: tiene ${ajeno.length} texto(s) que no son relleno.`);
      for (const t of ajeno.slice(0, 6)) console.log(`      · ${t.slice(0, 70)}${t.length > 70 ? "…" : ""}`);
      if (ajeno.length > 6) console.log(`      · … y ${ajeno.length - 6} más`);
      console.log("     Revísalos. Si de todos modos quieres reemplazarla: --forzar\n");
      continue;
    }
    if (ajeno.length && forzar) {
      console.log(`   ⚠ tiene ${ajeno.length} texto(s) propios y se van a PERDER (--forzar)`);
    }

    const foto = fotoDePortada(story.content);
    if (foto) {
      const hero = cuerpoNuevo.find((b) => b?.component === "hero");
      if (hero) {
        hero.image = foto;
        console.log("   · conservo la foto de portada que ya tenía");
      }
    }

    const vacias = textos(cuerpoNuevo).length;
    console.log(`   · ${cuerpoNuevo.length} bloques, ${vacias} textos`);

    if (!guardar) {
      console.log("   (vista previa)\n");
      continue;
    }

    const ruta = respaldar(pagina.slug, story);
    console.log(`   · respaldo guardado en ${ruta}`);

    await api("PUT", `/stories/${story.id}`, {
      story: { ...story, content: { ...story.content, body: cuerpoNuevo } },
      publish: publicar ? 1 : 0,
    });
    console.log(publicar ? "   ✓ actualizada y PUBLICADA\n" : "   ✓ actualizada COMO BORRADOR\n");
    hechas += 1;
  }

  if (!guardar) {
    console.log("Para guardarlo:  npm run legales -- --si");
    return;
  }

  // Guardar no es lo mismo que publicar, y esta es la confusión más fácil
  // de tener: el sitio puede estar leyendo la versión publicada, y
  // entonces un borrador guardado no se ve por ningún lado. Parece que el
  // comando no hizo nada cuando sí lo hizo.
  if (hechas && !publicar) {
    console.log(`Listo: ${hechas} página(s) actualizadas, GUARDADAS COMO BORRADOR.`);
    console.log("");
    console.log("Si el sitio lee la versión publicada, todavía NO vas a ver nada.");
    console.log("Dos caminos:");
    console.log("  · revisarlas en Storyblok y darles Publicar a mano, o");
    console.log("  · npm run legales -- --si --publicar");
  }
}

main().catch((e) => {
  console.error("\n" + e.message);
  process.exit(1);
});
