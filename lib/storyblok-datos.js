// Las peticiones a Storyblok.
//
// Antes cada visita pedía el contenido de nuevo, sin guardar nada: con
// tráfico real eso significa miles de llamadas a la API y, cuando Storyblok
// empieza a limitarlas (error 429), el sitio se cae. Ya nos pasó.
//
// Ahora:
//   - Contenido PUBLICADO: se guarda una hora y se sirve desde el CDN de
//     Vercel. El webhook de Storyblok lo refresca al instante al publicar,
//     así que marketing no tiene que esperar la hora.
//   - BORRADOR: nunca se guarda. Es lo que ve el Editor Visual y tiene que
//     estar fresco siempre.

// Cada región de Storyblok tiene su propio dominio
const REGIONES = { eu: "api", us: "api-us", ca: "api-ca", ap: "api-ap" };

// La etiqueta con la que el webhook puede refrescar todo de un golpe
export const ETIQUETA = "storyblok";

// Cuánto se guarda el contenido publicado si nadie avisa que cambió. Es la
// red de seguridad: si el webhook falla, el sitio se actualiza solo en una
// hora en vez de quedarse pegado para siempre.
const SEGUNDOS = 3600;

export const version = () => process.env.STORYBLOK_VERSION || "published";
export const enBorrador = () => version() === "draft";

function direccion(ruta, parametros) {
  const region = REGIONES[process.env.STORYBLOK_REGION || "eu"] || "api";
  const url = new URL(`https://${region}.storyblok.com/v2/${ruta}`);
  url.searchParams.set("token", process.env.STORYBLOK_PREVIEW_TOKEN || "");
  url.searchParams.set("version", version());
  for (const [clave, valor] of Object.entries(parametros || {})) {
    if (valor !== undefined && valor !== null && valor !== "") url.searchParams.set(clave, valor);
  }
  return url;
}

// Pide algo a Storyblok y devuelve { datos, estado }.
//
// Un tropiezo no debe tumbar la página: se reintenta una vez (los 429 y los
// 5xx suelen pasarse solos) y, si sigue fallando, se devuelve el estado para
// que quien llamó decida qué hacer.
export async function pedir(ruta, parametros, etiquetas = []) {
  const url = direccion(ruta, parametros);

  const guardado = enBorrador()
    ? { cache: "no-store" }
    : { next: { revalidate: SEGUNDOS, tags: [ETIQUETA, ...etiquetas] } };

  for (let intento = 0; intento < 2; intento++) {
    let respuesta;
    try {
      respuesta = await fetch(url, { ...guardado, headers: { Accept: "application/json" } });
    } catch (error) {
      if (intento === 0) {
        await new Promise((r) => setTimeout(r, 600));
        continue;
      }
      console.error(`[storyblok] sin respuesta al pedir "${ruta}": ${error?.message || error}`);
      return { datos: null, estado: 0 };
    }

    if (respuesta.ok) return { datos: await respuesta.json(), estado: 200 };
    if (respuesta.status === 404) return { datos: null, estado: 404 };

    const reintentable = respuesta.status === 429 || respuesta.status >= 500;
    if (intento === 0 && reintentable) {
      await new Promise((r) => setTimeout(r, 600));
      continue;
    }

    console.error(
      `[storyblok] no se pudo pedir "${ruta}" (${respuesta.status}). ` +
        (respuesta.status === 401 || respuesta.status === 403
          ? "El token no tiene acceso: revisa STORYBLOK_PREVIEW_TOKEN, la región y el plan del espacio."
          : respuesta.status === 429
            ? "Storyblok está limitando las peticiones."
            : ""),
    );
    return { datos: null, estado: respuesta.status };
  }
  return { datos: null, estado: 0 };
}
