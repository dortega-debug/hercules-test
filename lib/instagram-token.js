// El token de Instagram y su renovación.
//
// El problema que resuelve esto: el permiso de Instagram dura 60 días. Se
// puede renovar por otros 60, pero la renovación devuelve un token NUEVO, y
// hay que guardarlo en algún lado. Las variables de entorno de Vercel no se
// pueden reescribir desde el propio sitio, así que el token vive aquí:
//
//   1. Vercel Blob, si está conectado. Es donde queda el token renovado.
//   2. La variable INSTAGRAM_TOKEN, como punto de partida y como respaldo.
//
// La primera vez solo existe (2): se pega a mano el token que da el panel de
// Meta. A partir de ahí la tarea diaria renueva y escribe en (1), y de ahí
// en adelante manda el de (1). Si Blob no está conectado, todo sigue
// funcionando con el token de la variable —solo que caduca a los 60 días y
// hay que cambiarlo a mano, que es justo lo que veníamos a evitar.
//
// Guardar el token en Storyblok habría evitado una pieza más, pero habría
// obligado a tener un token de escritura de Storyblok en producción, y ese
// abre TODO el contenido. Un almacén que solo guarda esto es menos riesgo.

import { tipoDeToken } from "./instagram-api";

const ARCHIVO = "instagram/token.json";

// Cuánto antes del vencimiento se renueva. Con 30 días de colchón y una
// tarea diaria, la renovación tiene unos treinta intentos antes de que el
// token muera. Importa porque las tareas de Vercel no se reintentan solas
// ni avisan cuando fallan: el colchón ES el reintento.
const DIAS_COLCHON = 30;

// Instagram no deja renovar un token recién nacido
const HORAS_MINIMAS = 24;

const dia = 24 * 60 * 60 * 1000;

async function blob() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  try {
    // El nombre va en una variable y con los comentarios de abajo a
    // propósito. "@vercel/blob" NO es una dependencia del proyecto: solo
    // hace falta si algún día se enciende la renovación automática del
    // token de Instagram, y mientras tanto no tiene por qué pesar en la
    // instalación de nadie.
    //
    // Si se escribiera el nombre tal cual, Turbopack intentaría resolverlo
    // al compilar y, al no encontrarlo, llenaría la terminal de avisos de
    // "Module not found" en cada recarga, aunque el try/catch de aquí ya
    // tenga previsto que no esté. Con el nombre en una variable solo se
    // busca en tiempo de ejecución, que es cuando de verdad importa.
    const paquete = "@vercel/blob";
    return await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ paquete);
  } catch {
    // No está instalado: se sigue con la variable de entorno, como siempre
    return null;
  }
}

// Lo que hay guardado, si hay algo.
async function guardado() {
  const api = await blob();
  if (!api) return null;
  try {
    const { blobs } = await api.list({ prefix: ARCHIVO, limit: 1 });
    if (!blobs.length) return null;
    // Sin caché: si se renovó hace un minuto, se quiere el nuevo
    const res = await fetch(blobs[0].url, { cache: "no-store" });
    if (!res.ok) return null;
    const datos = await res.json();
    return datos?.token ? datos : null;
  } catch (error) {
    console.error("[instagram] no se pudo leer el token guardado:", error?.message || error);
    return null;
  }
}

async function escribir(datos) {
  const api = await blob();
  if (!api) return false;
  await api.put(ARCHIVO, JSON.stringify(datos), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    // El token vive aquí dentro; que nadie lo cachee por el camino
    cacheControlMaxAge: 0,
  });
  return true;
}

// El token con el que hay que hablarle a Instagram ahora mismo.
export async function tokenDeInstagram() {
  const g = await guardado();
  if (g?.token) {
    // Un token guardado ya vencido no sirve de nada: mejor probar con el de
    // la variable, que a lo mejor alguien acaba de cambiar a mano
    if (!g.expira || new Date(g.expira) > new Date()) return g.token;
    console.error("[instagram] el token guardado ya venció; se intenta con INSTAGRAM_TOKEN");
  }
  return process.env.INSTAGRAM_TOKEN || null;
}

// Cuánto le queda, para poder decirlo en voz alta en vez de adivinar.
export async function estadoDelToken() {
  const g = await guardado();
  const hayBlob = Boolean(await blob());
  const token = g?.token || process.env.INSTAGRAM_TOKEN || null;
  if (!token) return { hay: false, hayBlob };

  const expira = g?.expira ? new Date(g.expira) : null;
  return {
    hay: true,
    hayBlob,
    origen: g?.token ? "renovado" : "variable de entorno",
    expira: expira ? expira.toISOString() : null,
    diasRestantes: expira ? Math.floor((expira - new Date()) / dia) : null,
    renovadoEl: g?.renovado || null,
  };
}

// Renueva si hace falta. Devuelve siempre un resumen legible: esta función
// la llama la tarea diaria, y como Vercel no avisa cuando una tarea falla,
// lo que devuelve es la única forma de enterarse.
export async function renovarToken({ forzar = false } = {}) {
  const api = await blob();
  if (!api) {
    return {
      ok: false,
      motivo: "sin-almacen",
      mensaje:
        "No hay dónde guardar el token renovado. Conecta un Blob store en Vercel " +
        "(Storage > Create > Blob); al hacerlo, BLOB_READ_WRITE_TOKEN se agrega solo al proyecto.",
    };
  }

  const g = await guardado();
  const token = g?.token || process.env.INSTAGRAM_TOKEN;
  if (!token) {
    return { ok: false, motivo: "sin-token", mensaje: "Falta INSTAGRAM_TOKEN para arrancar." };
  }

  // Un token de Unified login (EAA...) es de usuario de sistema y no
  // caduca: no hay nada que renovar, y el endpoint de renovación es de la
  // otra API y contestaría un error confuso. Se dice y se sale.
  if (tipoDeToken(token) === "meta") {
    return {
      ok: true,
      motivo: "no-caduca",
      mensaje: "Este token es de usuario de sistema (Unified login) y no caduca. No hay nada que renovar.",
    };
  }

  // ¿Todavía le queda cuerda?
  const expira = g?.expira ? new Date(g.expira) : null;
  const diasRestantes = expira ? Math.floor((expira - new Date()) / dia) : null;
  if (!forzar && diasRestantes !== null && diasRestantes > DIAS_COLCHON) {
    return { ok: true, motivo: "todavia-no", diasRestantes, mensaje: `Le quedan ${diasRestantes} días; se renueva faltando ${DIAS_COLCHON}.` };
  }

  // ¿Es demasiado joven para renovarse?
  const nacio = g?.renovado ? new Date(g.renovado) : null;
  if (!forzar && nacio && Date.now() - nacio < HORAS_MINIMAS * 60 * 60 * 1000) {
    return { ok: true, motivo: "muy-nuevo", mensaje: "Se renovó hace menos de 24 h; Instagram no deja. Mañana." };
  }

  const url =
    "https://graph.instagram.com/refresh_access_token" +
    `?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`;

  let res;
  try {
    res = await fetch(url, { cache: "no-store" });
  } catch (error) {
    return { ok: false, motivo: "red", mensaje: `No se pudo hablar con Instagram: ${error?.message || error}` };
  }

  const cuerpo = await res.text();
  if (!res.ok) {
    return {
      ok: false,
      motivo: "instagram-dijo-que-no",
      estado: res.status,
      mensaje: cuerpo.slice(0, 300),
      diasRestantes,
    };
  }

  let datos;
  try {
    datos = JSON.parse(cuerpo);
  } catch {
    return { ok: false, motivo: "respuesta-rara", mensaje: cuerpo.slice(0, 200) };
  }

  if (!datos.access_token) {
    return { ok: false, motivo: "sin-token-nuevo", mensaje: cuerpo.slice(0, 200) };
  }

  const segundos = Number(datos.expires_in) || 60 * 24 * 60 * 60;
  const nuevo = {
    token: datos.access_token,
    renovado: new Date().toISOString(),
    expira: new Date(Date.now() + segundos * 1000).toISOString(),
  };

  try {
    await escribir(nuevo);
  } catch (error) {
    return { ok: false, motivo: "no-se-pudo-guardar", mensaje: error?.message || String(error) };
  }

  return {
    ok: true,
    motivo: "renovado",
    expira: nuevo.expira,
    diasRestantes: Math.floor(segundos / 86400),
    mensaje: `Renovado. Vence el ${nuevo.expira.slice(0, 10)}.`,
  };
}
