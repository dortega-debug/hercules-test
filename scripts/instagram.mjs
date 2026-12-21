// El permiso de Instagram, a mano pero sin sufrir.
//
// El permiso dura 60 días. Se puede renovar por otros 60 cuantas veces
// quieras, pero con una condición que es la que arruina a la gente:
//
//   SI SE VENCE, YA NO SE PUEDE RENOVAR.
//
// Un permiso vencido no se arregla renovándolo: hay que volver al panel de
// Meta y sacar uno nuevo desde cero. Por eso este script existe — para que
// renovar cueste un minuto y para avisar antes, no después.
//
//   npm run instagram              ver cuántos días quedan
//   npm run instagram -- --renovar renovar y escupir el permiso nuevo
//
// La fecha de vencimiento se guarda en .instagram.json, en esta carpeta.
// Ese archivo NO lleva el permiso dentro, solo la fecha, y no va a git.

import fs from "node:fs";
import { comprobarToken, tipoDeToken } from "../lib/instagram-api.mjs";
import path from "node:path";

const REGISTRO = path.join(process.cwd(), ".instagram.json");
const DIA = 86400000;

const token = (process.env.INSTAGRAM_TOKEN || "").trim();
const renovar = process.argv.includes("--renovar");

const leer = () => {
  try {
    return JSON.parse(fs.readFileSync(REGISTRO, "utf8"));
  } catch {
    return null;
  }
};

const dias = (iso) => Math.floor((new Date(iso) - Date.now()) / DIA);

if (!token) {
  console.log("Falta INSTAGRAM_TOKEN en .env.local.");
  console.log("");
  console.log("Se saca en developers.facebook.com, en tu app, menú Instagram.");
  console.log("Cuál de los dos aparece depende de cuándo se creó la app:");
  console.log("");
  console.log("  API setup with Unified login            apps de finales de oct/2026");
  console.log("                                          en adelante. Da un token EAA...");
  console.log("                                          que NO caduca. Pide que la cuenta");
  console.log("                                          esté en un portafolio de negocio.");
  console.log("");
  console.log("  API setup with Instagram business login apps anteriores. Da un token");
  console.log("                                          IGQ... que caduca a los 60 días.");
  console.log("");
  console.log("Los dos sirven: el sitio reconoce cuál es y le habla al servidor que toca.");
  process.exit(1);
}

// ─────────────────────────── Ver cómo va ───────────────────────────
if (!renovar) {
  const reg = leer();

  // ¿El permiso sigue sirviendo? Se le pregunta a Instagram, que es el único
  // que sabe de verdad.
  // Tres respuestas posibles, y la diferencia importa: que Instagram diga
  // que no es muy distinto de no poder preguntarle. Si se mezclaran, un
  // corte de internet de diez segundos mandaría a alguien a rehacer un
  // trámite de quince minutos por nada.
  let estado = "sin-respuesta";
  let usuario = null;
  let detalle = "";
  let caduca = true;
  try {
    // A qué host preguntarle lo decide el tipo de token, no una variable:
    // un EAA va a graph.facebook.com y un IGQ a graph.instagram.com.
    const r = await comprobarToken(token);
    caduca = r.caduca !== false;
    if (r.ok) {
      estado = "sirve";
      usuario = r.usuario;
    } else {
      estado = "rechazado";
      detalle = r.motivo
        ? r.motivo
        : `${r.tipo === "meta" ? "Meta" : "Instagram"} contestó ${r.estado}: ${JSON.stringify(r.datos).slice(0, 200)}`;
    }
  } catch (error) {
    detalle = error?.message || String(error);
  }

  console.log("");
  if (estado === "sin-respuesta") {
    console.log("Permiso de Instagram   ? no se pudo comprobar");
    console.log("");
    console.log(`No hubo manera de hablar con Instagram: ${detalle}`);
    console.log("Eso NO quiere decir que el permiso esté mal. Revisa tu conexión y");
    console.log("vuelve a correrlo; si de verdad estuviera vencido, Instagram lo diría.");
    const guardado = leer();
    if (guardado?.expira) console.log(`Según lo último que anoté, vence el ${guardado.expira.slice(0, 10)}.`);
    process.exit(2);
  }

  const clase = tipoDeToken(token) === "meta" ? "Unified login (no caduca)" : "Instagram login (60 días)";
  console.log(`Permiso de Instagram   ${estado === "sirve" ? `✓ sirve (@${usuario})` : "✗ NO SIRVE"}`);
  console.log(`Clase de token         ${clase}`);

  if (estado === "rechazado") {
    console.log("");
    console.log(detalle);

    // "Cannot parse access token" no es lo mismo que un permiso vencido.
    // Vencido significa que la cadena ES un token y ya no vale; esto otro
    // significa que ni siquiera parece un token. Casi siempre es que se
    // pegó otra cosa (el App Secret, el App ID) o que se cortó al copiar.
    // Mandar a alguien a rehacer el trámite de Meta cuando lo único que
    // sobra es un par de comillas es media hora tirada, así que aquí se
    // revisa la cadena antes de mandar a nadie a ningún lado.
    const noSeEntiende = /cannot parse|malformed/i.test(detalle);
    if (noSeEntiende) {
      const crudo = process.env.INSTAGRAM_TOKEN || "";
      const sospechas = [];
      if (/["']/.test(crudo)) sospechas.push("trae comillas: en .env.local van sin ellas");
      if (/\s/.test(crudo.trim())) sospechas.push("trae un espacio o un salto de línea en medio: se cortó al pegarlo");
      if (/^[0-9]+$/.test(token)) sospechas.push("son puros dígitos: eso es el App ID, no un permiso");
      if (/^[a-f0-9]{32}$/i.test(token)) sospechas.push("son 32 caracteres hexadecimales: eso es el App Secret, no un permiso");
      if (/^EAA/.test(token)) sospechas.push("empieza con EAA: viene de la vía de Facebook y este sitio usa la de Instagram");
      if (token.length < 50 && !sospechas.length) sospechas.push(`mide ${token.length} caracteres: un permiso de Instagram es mucho más largo`);

      console.log("");
      console.log("Instagram no dice que esté vencido: dice que no lo entiende.");
      console.log("O sea que lo que está en INSTAGRAM_TOKEN no parece un permiso.");
      console.log("");
      console.log(`  largo: ${token.length} caracteres`);
      console.log(`  empieza con: ${JSON.stringify(token.slice(0, 4))}`);
      if (sospechas.length) {
        console.log("");
        for (const x of sospechas) console.log(`  · ${x}`);
      }
      console.log("");
      console.log("Revisa primero que esté completo y sin comillas. Si de verdad es");
      console.log("otra cosa, el bueno se saca así:");
      console.log("  developers.facebook.com > tu app > Instagram >");
      console.log("  API setup with Instagram business login > Generate token");
      process.exit(1);
    }

    console.log("");
    if (caduca) {
      console.log("Si ya se venció, renovar no lo arregla: hay que sacar uno nuevo en");
      console.log("developers.facebook.com y pegarlo en Vercel y en .env.local.");
    } else {
      // Un token de usuario de sistema no caduca, así que mandar a nadie a
      // "sacar uno nuevo" sería mandarlo a repetir un trámite que no va a
      // cambiar nada. Lo que falla aquí son los permisos de la app.
      console.log("Este token no caduca, así que el problema no es la antigüedad:");
      console.log("son los permisos de la app en el panel de Meta. Hay que revisar");
      console.log("que la cuenta de Instagram esté asignada al portafolio de negocio");
      console.log("y que la app tenga concedido instagram_basic.");
    }
    process.exit(1);
  }

  if (!caduca) {
    console.log("");
    console.log("Este es un token de usuario de sistema: no caduca, así que no hay");
    console.log("nada que renovar ni fecha que vigilar. Se queda como está.");
    process.exit(0);
  }

  if (!reg?.expira) {
    console.log("Vence                  no lo sé todavía");
    console.log("");
    console.log("Corre esto una vez y a partir de ahí llevo la cuenta sola:");
    console.log("  npm run instagram -- --renovar");
    console.log("");
    console.log("(Instagram no deja renovar un permiso con menos de 24 h de vida.");
    console.log(" Si lo acabas de sacar, espera a mañana.)");
    process.exit(0);
  }

  const quedan = dias(reg.expira);
  console.log(`Vence                  ${reg.expira.slice(0, 10)}  (${quedan} días)`);
  console.log(`Renovado por última vez ${reg.renovado?.slice(0, 10) || "—"}`);
  console.log("");

  if (quedan <= 0) {
    console.log("✗ VENCIDO. Saca uno nuevo en developers.facebook.com.");
    process.exit(1);
  }
  if (quedan <= 15) {
    console.log("✗ RENUÉVALO YA:  npm run instagram -- --renovar");
    process.exit(1);
  }
  if (quedan <= 30) {
    console.log("Ya puedes renovarlo:  npm run instagram -- --renovar");
  } else {
    console.log("Nada que hacer todavía. Vuelve a correr esto cuando falten 30 días.");
  }
  process.exit(0);
}

// ─────────────────────────── Renovar ───────────────────────────
let res;
try {
  res = await fetch(
    "https://graph.instagram.com/refresh_access_token" +
      `?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`,
  );
} catch (error) {
  console.log("");
  console.log(`No hubo manera de hablar con Instagram: ${error?.message || error}`);
  console.log("El permiso no se tocó. Revisa tu conexión y vuelve a intentarlo.");
  process.exit(2);
}
const cuerpo = await res.text();

if (!res.ok) {
  console.log("");
  console.log(`Instagram dijo que no (${res.status}):`);
  console.log(`  ${cuerpo.slice(0, 300)}`);
  console.log("");
  console.log("Las dos razones de siempre:");
  console.log("  · El permiso tiene menos de 24 h de vida. Espera a mañana.");
  console.log("  · El permiso ya venció. Entonces no hay renovación posible:");
  console.log("    saca uno nuevo en developers.facebook.com.");
  process.exit(1);
}

const datos = JSON.parse(cuerpo);
const segundos = Number(datos.expires_in) || 60 * DIA / 1000;
const expira = new Date(Date.now() + segundos * 1000);

fs.writeFileSync(
  REGISTRO,
  JSON.stringify({ renovado: new Date().toISOString(), expira: expira.toISOString() }, null, 2) + "\n",
);

console.log("");
console.log("Permiso nuevo. Cópialo tal cual:");
console.log("");
console.log(datos.access_token);
console.log("");
console.log(`Vence el ${expira.toISOString().slice(0, 10)} — ${Math.floor(segundos / 86400)} días.`);
console.log("");
console.log("Pégalo en DOS lados, o se queda a medias:");
console.log("  1. Vercel > el proyecto > Settings > Environment Variables > INSTAGRAM_TOKEN");
console.log("     y vuelve a desplegar, que si no el sitio sigue con el viejo.");
console.log("  2. Tu .env.local, para que este script siga funcionando.");
console.log("");
console.log(`Ponte un recordatorio para el ${new Date(expira.getTime() - 20 * DIA).toISOString().slice(0, 10)}.`);
