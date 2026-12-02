// La dirección pública del sitio.
//
// Hace falta para tres cosas que necesitan la dirección completa, no la
// relativa: la tarjeta que se ve al compartir el link en WhatsApp, el
// canonical que le dice a Google cuál es la dirección buena, y el sitemap.
//
// Se toma, en este orden:
//   1. NEXT_PUBLIC_SITE_URL — el dominio de verdad, cuando ya lo tengan
//      (p. ej. https://cerveceriahercules.com). Es el que gana.
//   2. La dirección de producción que Vercel pone sola.
//   3. La del despliegue de vista previa.
//   4. localhost, para cuando se trabaja en la computadora.
export function sitio() {
  const puesta = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (puesta) return puesta.replace(/\/$/, "");

  const produccion = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (produccion) return `https://${produccion}`;

  const vistaPrevia = process.env.VERCEL_URL;
  if (vistaPrevia) return `https://${vistaPrevia}`;

  return `http://localhost:${process.env.PORT || 3000}`;
}
