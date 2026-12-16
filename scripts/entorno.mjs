// Qué variables ve el SITIO, comparadas con las que ve el diagnóstico.
//
// Los dos leen .env.local, pero no de la misma manera:
//
//   · npm run diagnostico usa "node --env-file", que lee el archivo tal
//     cual: línea por línea, sin interpretar nada.
//   · next dev usa el cargador de Next, que además busca otros archivos
//     (.env, .env.development, .env.development.local), expande las
//     referencias tipo $OTRA_VARIABLE, y resuelve a su manera las líneas
//     repetidas.
//
// Si una línea del archivo lleva un "$", o una variable está escrita dos
// veces, o quedó un archivo .env viejo por ahí, los dos caminos terminan
// con valores distintos. Entonces el diagnóstico dice que todo está bien
// mientras el sitio está pidiendo con otro token. Esto los pone lado a
// lado para que se vea.
//
// No imprime ningún secreto: de cada valor solo salen los primeros seis
// caracteres y cuántos mide.
//
// Uso:  npm run entorno

import fs from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;

const CLAVES = [
  "STORYBLOK_PREVIEW_TOKEN",
  "STORYBLOK_VERSION",
  "STORYBLOK_REGION",
  "STORYBLOK_SPACE_ID",
  "NEXT_PUBLIC_SITE_URL",
];

const huella = (v) =>
  v === undefined
    ? "(sin definir)"
    : v === ""
      ? "(vacía)"
      : `${v.slice(0, 6)}… ${v.length} car.`;

// 1. Lo que ve el diagnóstico: el archivo leído a secas.
const crudo = {};
const archivo = path.join(process.cwd(), ".env.local");
if (fs.existsSync(archivo)) {
  for (const linea of fs.readFileSync(archivo, "utf8").split(/\r?\n/)) {
    const limpia = linea.trim();
    if (!limpia || limpia.startsWith("#")) continue;
    const i = limpia.indexOf("=");
    if (i < 1) continue;
    const clave = limpia.slice(0, i).replace(/^export\s+/, "").trim();
    let valor = limpia.slice(i + 1).trim();
    if ((valor.startsWith('"') && valor.endsWith('"')) || (valor.startsWith("'") && valor.endsWith("'"))) {
      valor = valor.slice(1, -1);
    }
    // Si está dos veces, aquí gana la última, igual que con --env-file
    crudo[clave] = valor;
  }
} else {
  console.log("No hay .env.local en esta carpeta.");
  console.log(`Estás parado en: ${process.cwd()}`);
  console.log("Si esta no es la carpeta del proyecto, ahí está el problema.\n");
}

// 2. Lo que ve el sitio: el cargador de Next, en modo desarrollo.
for (const k of CLAVES) delete process.env[k];
loadEnvConfig(process.cwd(), true);

console.log(`Carpeta: ${process.cwd()}\n`);

// Qué archivos de entorno hay, porque Next los lee todos y en orden
const CANDIDATOS = [".env.development.local", ".env.local", ".env.development", ".env"];
console.log("Archivos de entorno presentes (Next los lee en este orden, gana el primero):");
let otros = 0;
for (const f of CANDIDATOS) {
  const hay = fs.existsSync(path.join(process.cwd(), f));
  if (hay && f !== ".env.local") otros++;
  console.log(`  ${hay ? "·" : " "} ${f.padEnd(26)} ${hay ? "SÍ" : "no"}`);
}
console.log("");

console.log("Variable                      el diagnóstico ve     el SITIO ve");
let difieren = 0;
for (const k of CLAVES) {
  const a = crudo[k];
  const b = process.env[k];
  const igual = a === b || (a === undefined && b === undefined);
  if (!igual) difieren++;
  console.log(`  ${igual ? " " : "✗"} ${k.padEnd(26)} ${huella(a).padEnd(21)} ${huella(b)}`);
}
console.log("");

// Líneas repetidas: la causa más común de que los dos caminos difieran
if (fs.existsSync(archivo)) {
  const cuenta = {};
  for (const linea of fs.readFileSync(archivo, "utf8").split(/\r?\n/)) {
    const m = linea.trim().match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=/);
    if (m) cuenta[m[1]] = (cuenta[m[1]] || 0) + 1;
  }
  const repetidas = Object.entries(cuenta).filter(([, n]) => n > 1);
  if (repetidas.length) {
    console.log("⚠ Variables escritas más de una vez en .env.local:");
    for (const [k, n] of repetidas) console.log(`    ${k} aparece ${n} veces`);
    console.log("  Borra las líneas viejas y deja solo una de cada una.\n");
  }
  const conDolar = Object.entries(crudo).filter(([, v]) => v.includes("$"));
  if (conDolar.length) {
    console.log("⚠ Valores que llevan un \"$\" (Next intenta expandirlos y los cambia):");
    for (const [k] of conDolar) console.log(`    ${k}`);
    console.log("  Enciérralos en comillas simples en el archivo.\n");
  }
}

if (difieren) {
  console.log("AHÍ ESTÁ: el sitio y el diagnóstico NO están usando los mismos valores.");
  console.log("Las marcadas con ✗ son las que difieren.");
} else if (otros) {
  console.log("Los valores coinciden, pero hay otros archivos de entorno presentes.");
  console.log("Renómbralos y vuelve a probar.");
} else {
  console.log("El sitio y el diagnóstico ven exactamente lo mismo.");
  console.log("Entonces el entorno no es el problema. Mándame esta salida.");
}
