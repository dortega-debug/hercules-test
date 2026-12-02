import { sitio } from "@/lib/sitio";

// El archivo que le dice a Google qué puede leer. Antes no existía: Google
// entraba a ciegas y sin saber dónde está el sitemap.
//
// Mientras no haya dominio de verdad, el sitio pide que NO lo indexen. Eso
// es a propósito: si Google guarda "hercules-test.vercel.app" y mañana se
// estrena el dominio bueno, las dos direcciones compiten entre ellas y la
// de prueba sale en las búsquedas.
//
// Para abrirlo a Google el día del estreno basta con poner la variable
// NEXT_PUBLIC_SITE_URL en Vercel con el dominio real. Nada más.
export default function robots() {
  const base = sitio();
  const conDominioPropio = Boolean(process.env.NEXT_PUBLIC_SITE_URL?.trim());

  if (!conDominioPropio) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/es/configuracion", "/en/configuracion"] }],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
