// Cuánto falta por traducir al inglés.
//
// El sitio es bilingüe por campo: cada campo traducible guarda su versión
// en inglés aparte, en "<campo>__i18n__en". Si está vacío, Storyblok
// devuelve el español como respaldo, así que la página en inglés nunca se
// rompe: simplemente sale en español sin avisar a nadie.
//
// Eso es cómodo y es justo el problema. No hay ningún error que mirar, y
// desde fuera no se distingue "esto ya se tradujo" de "esto nadie lo ha
// tocado". Este comando lo cuenta.
//
// No traduce nada ni escribe nada. Solo mira y reporta.
//
// Uso:  npm run idiomas
//       npm run idiomas -- --detalle    (lista campo por campo lo que falta)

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

const HOST = process.env.STORYBLOK_MAPI_HOST || HOSTS[REGION] || HOSTS.eu;
const detalle = process.argv.includes("--detalle");

// Qué campos son traducibles, según el esquema del proyecto. Se lee del
// archivo y no de una lista escrita a mano para que no se desfase cuando
// alguien agregue un campo nuevo.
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

async function api(ruta) {
  const r = await fetch(`${HOST}/v1/spaces/${ESPACIO}${ruta}`, {
    headers: { Authorization: TOKEN },
  });
  if (!r.ok) throw new Error(`GET ${ruta} → ${r.status} ${await r.text()}`);
  return r.json();
}

// Un campo cuenta como traducido si tiene algo escrito que no sea igual al
// español. Lo segundo importa: copiar y pegar el español en el campo de
// inglés es lo que hace alguien cuando cree que así se guarda, y deja el
// contador en verde con la página sin traducir.
function traducido(valor, original) {
  if (valor === null || valor === undefined) return false;
  const texto = typeof valor === "string" ? valor.trim() : JSON.stringify(valor);
  if (!texto || texto === "{}" || texto === "[]") return false;
  const esp = typeof original === "string" ? original.trim() : JSON.stringify(original ?? "");
  return texto !== esp;
}

// Recorre el contenido entero buscando bloques con campos traducibles.
function revisar(nodo, mapa, acc, ruta = "") {
  if (Array.isArray(nodo)) {
    nodo.forEach((v, i) => revisar(v, mapa, acc, `${ruta}[${i}]`));
    return acc;
  }
  if (!nodo || typeof nodo !== "object") return acc;

  const campos = mapa[nodo.component];
  if (campos) {
    for (const campo of campos) {
      const original = nodo[campo];
      // Un campo vacío en español no cuenta: no hay nada que traducir.
      const hayOriginal =
        original !== null &&
        original !== undefined &&
        (typeof original === "string"
          ? original.trim() !== ""
          : JSON.stringify(original) !== "{}" && JSON.stringify(original) !== "[]");
      if (!hayOriginal) continue;

      acc.total += 1;
      if (traducido(nodo[`${campo}__i18n__en`], original)) acc.hechos += 1;
      else acc.faltan.push(`${nodo.component}.${campo}${ruta ? ` en ${ruta}` : ""}`);
    }
  }

  for (const [clave, valor] of Object.entries(nodo)) {
    if (clave.includes("__i18n__")) continue;
    revisar(valor, mapa, acc, ruta);
  }
  return acc;
}

async function main() {
  const mapa = camposTraducibles();
  console.log(`Buscando en ${Object.keys(mapa).length} tipos de bloque con campos traducibles.\n`);

  const { stories } = await api("/stories?per_page=100");
  let total = 0;
  let hechos = 0;
  const pendientes = [];

  for (const resumen of stories) {
    if (resumen.is_folder) continue;
    const { story } = await api(`/stories/${resumen.id}`);
    const acc = revisar(story.content, mapa, { total: 0, hechos: 0, faltan: [] });
    if (!acc.total) continue;

    total += acc.total;
    hechos += acc.hechos;
    const pct = Math.round((acc.hechos / acc.total) * 100);
    const barra = pct === 100 ? "✓" : pct === 0 ? "✗" : "·";
    console.log(`  ${barra} ${(story.name || story.slug).padEnd(32)} ${String(acc.hechos).padStart(3)}/${String(acc.total).padEnd(3)} (${pct}%)`);
    if (acc.faltan.length) pendientes.push([story.name || story.slug, acc.faltan]);
  }

  const pct = total ? Math.round((hechos / total) * 100) : 0;
  console.log(`\n  TOTAL: ${hechos} de ${total} campos con inglés propio (${pct}%)`);
  console.log(`  Faltan ${total - hechos}.`);

  if (detalle && pendientes.length) {
    console.log("\nCampo por campo:");
    for (const [nombre, faltan] of pendientes) {
      console.log(`\n  ${nombre}`);
      for (const f of faltan) console.log(`     · ${f}`);
    }
  } else if (pendientes.length) {
    console.log("\n  Para ver cuáles: npm run idiomas -- --detalle");
  }

  console.log("\nRecuerda: lo que no tenga inglés propio sale en español en /en,");
  console.log("sin error ni aviso. Por eso no se nota hasta que alguien lo lee.");
}

main().catch((e) => {
  console.error("\n" + e.message);
  process.exit(1);
});
