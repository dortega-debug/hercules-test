/** @type {import('next').NextConfig} */

// Encabezados de seguridad.
//
// Son instrucciones que el servidor le da al navegador sobre lo que se
// permite hacer con el sitio. No se ven, pero sin ellos cualquiera puede,
// por ejemplo, montar la página de Hércules dentro de otra y hacerla pasar
// por suya.
const seguridad = [
  // Quién puede meter el sitio dentro de un iframe.
  //
  // Ojo: aquí NO va X-Frame-Options: DENY, por más que sea lo que casi
  // todos los tutoriales dicen. El Editor Visual de Storyblok carga el
  // sitio dentro de un iframe para que marketing vea lo que edita: con DENY
  // se les rompe el editor. Esta regla deja pasar a Storyblok y a nadie más.
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'self' https://app.storyblok.com https://*.storyblok.com",
  },

  // Obliga a usar https, incluso si alguien teclea http
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },

  // El navegador respeta el tipo de archivo que declara el servidor y no
  // intenta adivinarlo, que es por donde se cuelan algunos ataques
  { key: "X-Content-Type-Options", value: "nosniff" },

  // Al salir del sitio se manda el dominio, no la dirección completa
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },

  // El sitio no usa cámara, micrófono ni ubicación: se apagan de entrada
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

const nextConfig = {
  async headers() {
    return [{ source: "/:ruta*", headers: seguridad }];
  },

  // Ya no hay redirecciones internas: Hotel y Tienda salen del sitio y el
  // menú lleva directo a sus direcciones, así que no hace falta una página
  // intermedia. Si algún día hace falta redirigir algo, aquí va.
};

export default nextConfig;
