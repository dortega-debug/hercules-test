// Traducir el sitio al inglés sin pelearse con el traductor de Storyblok.
//
// EL PROBLEMA
//
// El sitio es bilingüe por campo: cada campo traducible guarda su inglés
// aparte, en "<campo>__i18n__en". Si está vacío, Storyblok devuelve el
// español como respaldo y la página en inglés sale en español, sin error y
// sin avisar. "npm run idiomas" cuenta cuánto falta; este comando lo llena.
//
// CÓMO FUNCIONA
//
// En dos tiempos, porque la traducción la hace una persona (o un modelo) y
// no este script:
//
//   1. npm run traducir -- --exportar
//      Baja todo lo que falta y lo deja en traducciones/pendientes.json,
//      con un campo "en" vacío al lado de cada español. No escribe nada en
//      Storyblok.
//
//   2. Se llenan los "en" de ese archivo y se guarda.
//
//   3. npm run traducir -- --aplicar traducciones/pendientes.json --si
//      Escribe cada traducción en su campo de inglés. El español NO se
//      toca: solo se escriben claves "__i18n__en".
//
// POR QUÉ EN DOS TIEMPOS Y NO AUTOMÁTICO
//
// Porque así la traducción se puede leer antes de que entre, y porque el
// archivo intermedio es un respaldo en sí mismo: si algo sale mal, se vuelve
// a aplicar y ya. Un comando que traduce y escribe de un golpe no deja nada
// que revisar.
//
// EL RICHTEXT
//
// Es donde más se atora la traducción automática. Un richtext no es texto:
// es un árbol de párrafos, negritas y enlaces. Traducirlo entero como si
// fuera una cadena rompe el formato y, peor, se lleva los enlaces.
//
// Aquí se sacan SOLO los trozos de texto, en orden, como una lista. Se
// traduce cada trozo y al aplicar se vuelven a meter en su sitio, sobre una
// copia del árbol español. El formato y los enlaces quedan intactos porque
// nunca se tocan.
//
// SEGURIDAD
//
//  - Nunca escribe en un campo español. Solo en "__i18n__en".
//  - Antes de escribir, baja la página y la guarda en respaldos/.
//  - Comprueba que el español siga siendo el mismo que cuando se exportó.
//    Si alguien editó el texto mientras tanto, esa traducción se salta y lo
//    dice, en vez de meter un inglés que ya no corresponde.
//  - Sin --si no escribe nada: enseña lo que haría.
//  - Sin --publicar lo deja como borrador.
//  - No pisa un inglés que ya exista, salvo con --forzar.
//
// Uso:
//   npm run traducir -- --exportar
//   npm run traducir -- --aplicar traducciones/pendientes.json
//   npm run traducir -- --aplicar traducciones/pendientes.json --si
//   npm run traducir -- --aplicar traducciones/pendientes.json --si --publicar

import fs from "node:fs";
import path from "node:path";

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
const exportar = argv.includes("--exportar");
const iAplicar = argv.indexOf("--aplicar");
const archivo = iAplicar >= 0 ? argv[iAplicar + 1] : null;
const guardar = argv.includes("--si");
const publicar = argv.includes("--publicar");
const forzar = argv.includes("--forzar");

async function api(metodo, ruta, cuerpo) {
  const r = await fetch(`${HOST}/v1/spaces/${ESPACIO}${ruta}`, {
    method: metodo,
    headers: { Authorization: TOKEN, "Content-Type": "application/json" },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  if (!r.ok) throw new Error(`${metodo} ${ruta} → ${r.status} ${(await r.text()).slice(0, 300)}`);
  return r.status === 204 ? null : r.json();
}

// Los campos traducibles salen del esquema del proyecto, no de una lista
// escrita a mano, para que no se desfase cuando alguien agregue un campo.
function camposTraducibles() {
  const d = JSON.parse(fs.readFileSync("storyblok/components.json", "utf8"));
  const comps = Array.isArray(d) ? d : d.components;
  const mapa = {};
  for (const c of comps) {
    const campos = Object.entries(c.schema || {})
      .filter(([, v]) => v.translatable)
      .map(([k]) => k);
    if (campos.length) mapa[c.name] = campos;
  }
  return mapa;
}

// NOMBRES PROPIOS: lo que no se traduce nunca.
//
// Un nombre propio en inglés sigue siendo el mismo nombre. "República" no
// es "Republic", el Salón Salvaje no es el "Wild Hall" y la Compañía
// Cervecera Hércules se llama igual en los dos idiomas. Traducirlos es el
// error más común de la traducción automática y el que peor se ve, porque
// el cliente lee su propia marca mal escrita.
//
// Estos campos se saltan en la exportación, así que ni siquiera llegan a la
// lista de lo que hay que traducir. Al quedarse vacío el campo de inglés,
// Storyblok devuelve el español —el nombre tal cual— que es justo lo que se
// quiere. Aquí el respaldo al español juega a favor.
const CAMPOS_SIN_TRADUCIR = new Set([
  "venue_section.name",   // Taberna Hércules, Salón Salvaje, Jardín…
  "beer_family.name",     // Lager Apparatus, Hefe-Techniques, Cask Ale…
  "cerveza.style",        // Czech Pilsner, Saison, Cask Ale: ya son términos
                          // internacionales, iguales en los dos idiomas.
]);

// Y esto, cuando el campo entero es exactamente el nombre de la marca.
// (Si va dentro de una frase más larga, el campo sí se traduce; el nombre
// se respeta al traducir, no aquí.)
const MARCA = [
  "compania cervecera hercules",
  "cerveceria hercules",
  "hercules",
];
const sinAcentos = (s) =>
  String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const esNombreDeMarca = (v) => typeof v === "string" && MARCA.includes(sinAcentos(v));

const esRichtext = (v) => v && typeof v === "object" && !Array.isArray(v) && v.type === "doc";

// Saca los trozos de texto de un richtext, en el orden en que se leen.
function trozosDe(doc) {
  const out = [];
  const anda = (n) => {
    if (Array.isArray(n)) return n.forEach(anda);
    if (!n || typeof n !== "object") return;
    if (n.type === "text" && typeof n.text === "string" && n.text.trim()) out.push(n.text);
    if (n.content) anda(n.content);
  };
  anda(doc.content);
  return out;
}

// Mete los trozos traducidos en una copia del árbol, en el mismo orden.
// Si no llegan suficientes, los que falten se quedan en español.
function conTrozos(doc, trozos) {
  const copia = structuredClone(doc);
  let i = 0;
  const anda = (n) => {
    if (Array.isArray(n)) return n.forEach(anda);
    if (!n || typeof n !== "object") return;
    if (n.type === "text" && typeof n.text === "string" && n.text.trim()) {
      if (typeof trozos[i] === "string" && trozos[i].trim()) n.text = trozos[i];
      i += 1;
    }
    if (n.content) anda(n.content);
  };
  anda(copia.content);
  return copia;
}

const hayAlgo = (v) =>
  v !== null &&
  v !== undefined &&
  (typeof v === "string" ? v.trim() !== "" : JSON.stringify(v) !== "{}" && JSON.stringify(v) !== "[]");

// Ya traducido = tiene algo escrito Y es distinto del español. Lo segundo
// importa: pegar el español en el campo de inglés es lo que hace quien cree
// que así se guarda, y deja el contador en verde sin traducir nada.
function yaTraducido(en, es) {
  if (!hayAlgo(en)) return false;
  const a = typeof en === "string" ? en.trim() : JSON.stringify(en);
  const b = typeof es === "string" ? es.trim() : JSON.stringify(es ?? "");
  return a !== b;
}

// Recorre el contenido guardando la ruta exacta de cada campo, para poder
// volver a ese mismo sitio al aplicar.
function recolectar(nodo, mapa, acc, ruta = []) {
  if (Array.isArray(nodo)) {
    nodo.forEach((v, i) => recolectar(v, mapa, acc, [...ruta, i]));
    return acc;
  }
  if (!nodo || typeof nodo !== "object") return acc;

  const campos = mapa[nodo.component];
  if (campos) {
    for (const campo of campos) {
      const es = nodo[campo];
      if (!hayAlgo(es)) continue;
      if (CAMPOS_SIN_TRADUCIR.has(`${nodo.component}.${campo}`)) continue;
      if (esNombreDeMarca(es)) continue;
      if (!forzar && yaTraducido(nodo[`${campo}__i18n__en`], es)) continue;

      if (typeof es === "string") {
        acc.push({ _ruta: [...ruta, campo], bloque: `${nodo.component}.${campo}`, tipo: "texto", es, en: "" });
      } else if (esRichtext(es)) {
        const trozos = trozosDe(es);
        if (trozos.length) {
          acc.push({ _ruta: [...ruta, campo], bloque: `${nodo.component}.${campo}`, tipo: "richtext", es: trozos, en: [] });
        }
      }
      // Lo demás (imágenes, enlaces, opciones) no es texto: no se traduce.
    }
  }

  for (const [clave, valor] of Object.entries(nodo)) {
    if (clave.includes("__i18n__")) continue;
    recolectar(valor, mapa, acc, [...ruta, clave]);
  }
  return acc;
}

const enRuta = (raiz, ruta) => ruta.reduce((n, k) => (n == null ? n : n[k]), raiz);

async function todasLasHistorias() {
  const out = [];
  for (let pagina = 1; ; pagina++) {
    const { stories } = await api("GET", `/stories?per_page=100&page=${pagina}`);
    if (!stories?.length) break;
    out.push(...stories);
    if (stories.length < 100) break;
  }
  return out.filter((s) => !s.is_folder);
}

async function hacerExportacion() {
  const mapa = camposTraducibles();
  const resumenes = await todasLasHistorias();
  console.log(`Revisando ${resumenes.length} páginas.\n`);

  const campos = [];
  for (const r of resumenes) {
    const { story } = await api("GET", `/stories/${r.id}`);
    const suyos = recolectar(story.content, mapa, []);
    if (!suyos.length) continue;
    for (const c of suyos) {
      c._story = story.id;
      c.pagina = story.name || story.slug;
      campos.push(c);
    }
    console.log(`  ${(story.name || story.slug).padEnd(34)} ${String(suyos.length).padStart(3)} por traducir`);
  }

  const palabras = campos.reduce(
    (s, c) => s + (c.tipo === "texto" ? c.es : c.es.join(" ")).split(/\s+/).filter(Boolean).length,
    0,
  );

  fs.mkdirSync("traducciones", { recursive: true });
  const destino = path.join("traducciones", "pendientes.json");
  fs.writeFileSync(
    destino,
    JSON.stringify({ generado: new Date().toISOString(), espacio: ESPACIO, campos }, null, 2) + "\n",
  );

  console.log(`\n  ${campos.length} campos · ${palabras} palabras aprox.`);
  console.log(`  Guardado en ${destino}\n`);
  console.log("  Llena los \"en\" de ese archivo y luego:");
  console.log(`    npm run traducir -- --aplicar ${destino} --si`);
}

async function hacerAplicacion() {
  if (!fs.existsSync(archivo)) {
    console.error(`No encuentro ${archivo}`);
    process.exit(1);
  }
  const datos = JSON.parse(fs.readFileSync(archivo, "utf8"));
  const campos = datos.campos || [];

  const llenos = campos.filter((c) =>
    c.tipo === "texto" ? String(c.en || "").trim() : Array.isArray(c.en) && c.en.some((x) => String(x || "").trim()),
  );
  console.log(`${llenos.length} de ${campos.length} campos traen traducción.\n`);
  if (!llenos.length) {
    console.log("  No hay nada que aplicar. ¿Se llenaron los \"en\"?");
    return;
  }

  const porPagina = new Map();
  for (const c of llenos) {
    if (!porPagina.has(c._story)) porPagina.set(c._story, []);
    porPagina.get(c._story).push(c);
  }

  fs.mkdirSync("respaldos", { recursive: true });
  let escritos = 0;
  let saltados = 0;

  for (const [id, suyos] of porPagina) {
    // Si una página ya no está —la borraron, la movieron, cambió de id—, se
    // salta y se sigue con las demás. Antes esto reventaba la corrida entera
    // a la mitad, dejando unas páginas escritas y otras no, que es el peor
    // de los finales posibles: no se sabe por dónde iba.
    let story;
    try {
      ({ story } = await api("GET", `/stories/${id}`));
    } catch (e) {
      console.log(`  ⚠ no pude leer la página ${id}, me la salto (${e.message.slice(0, 60)})`);
      saltados += suyos.length;
      continue;
    }
    if (!story?.content) {
      console.log(`  ⚠ la página ${id} vino vacía, me la salto`);
      saltados += suyos.length;
      continue;
    }
    const nombre = story.name || story.slug;

    // Respaldo antes de tocar nada.
    if (guardar) {
      const sello = new Date().toISOString().replace(/[:.]/g, "-");
      fs.writeFileSync(
        path.join("respaldos", `${story.slug}-${sello}.json`),
        JSON.stringify(story, null, 2) + "\n",
      );
    }

    let puestos = 0;
    for (const c of suyos) {
      const padre = enRuta(story.content, c._ruta.slice(0, -1));
      const campo = c._ruta[c._ruta.length - 1];
      if (!padre || typeof padre !== "object") {
        console.log(`  ⚠ ${nombre}: ya no existe ${c.bloque}, me lo salto`);
        saltados++;
        continue;
      }
      const esAhora = padre[campo];

      // ¿Sigue siendo el mismo español que se exportó?
      const igual =
        c.tipo === "texto"
          ? typeof esAhora === "string" && esAhora === c.es
          : esRichtext(esAhora) && JSON.stringify(trozosDe(esAhora)) === JSON.stringify(c.es);
      if (!igual) {
        console.log(`  ⚠ ${nombre}: "${c.bloque}" cambió desde que se exportó, me lo salto`);
        saltados++;
        continue;
      }

      if (!forzar && yaTraducido(padre[`${campo}__i18n__en`], esAhora)) {
        saltados++;
        continue;
      }

      padre[`${campo}__i18n__en`] = c.tipo === "texto" ? c.en.trim() : conTrozos(esAhora, c.en);
      puestos++;
    }

    escritos += puestos;
    console.log(`  ${guardar ? "✓" : "·"} ${nombre.padEnd(34)} ${String(puestos).padStart(3)} campos`);

    if (guardar && puestos) {
      await api("PUT", `/stories/${id}`, { story: { content: story.content }, publish: publicar ? 1 : undefined });
    }
  }

  console.log(`\n  ${escritos} campos de inglés ${guardar ? "escritos" : "por escribir"}.`);
  if (saltados) console.log(`  ${saltados} saltados (ya traducidos o cambiados).`);
  if (!guardar) {
    console.log("\n  Esto fue un ensayo: no se escribió nada.");
    console.log(`  Para hacerlo de verdad:  npm run traducir -- --aplicar ${archivo} --si`);
  } else if (!publicar) {
    console.log("\n  Guardado como BORRADOR. Para que se vea en el sitio hay que");
    console.log("  publicar las páginas, o volver a correrlo con --publicar.");
  }
}

async function main() {
  if (exportar) return hacerExportacion();
  if (archivo) return hacerAplicacion();
  console.log("¿Qué quieres hacer?\n");
  console.log("  npm run traducir -- --exportar");
  console.log("  npm run traducir -- --aplicar traducciones/pendientes.json --si");
}

main().catch((e) => {
  console.error("\n" + e.message);
  process.exit(1);
});
