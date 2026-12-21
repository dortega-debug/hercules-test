import { NextResponse } from "next/server";

const idiomas = ["es", "en"];

// Los que están encendidos. Si alguien llega a /en con el inglés apagado
// —un enlace viejo, un resultado de Google, alguien que lo escribió— se le
// manda a la misma página en español en vez de enseñarle algo a medio
// traducir. Es una redirección temporal (307): el día que se encienda el
// inglés, esa dirección vuelve a ser la buena y nadie se quedó con la
// permanente guardada en el navegador.
const activos = (() => {
  const puestos = (process.env.SITIO_IDIOMAS || "")
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter((x) => idiomas.includes(x));
  return puestos.length ? puestos : idiomas;
})();

// Cada página vive bajo /es o /en. Si alguien entra sin idioma
// (por ejemplo a "/" o "/hotel"), lo mandamos al que corresponde:
// el último que eligió, o el de su navegador.
export function proxy(request) {
  const { pathname } = request.nextUrl;
  const actual = idiomas.find((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));

  if (actual && !activos.includes(actual)) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(`/${actual}`, `/${activos[0]}`) || `/${activos[0]}`;
    return NextResponse.redirect(url, 307);
  }

  if (actual) {
    const respuesta = NextResponse.next();
    if (request.cookies.get("idioma")?.value !== actual) {
      respuesta.cookies.set("idioma", actual, { path: "/", maxAge: 60 * 60 * 24 * 365 });
    }
    return respuesta;
  }

  const guardado = request.cookies.get("idioma")?.value;
  const navegador = request.headers.get("accept-language")?.toLowerCase().startsWith("en") ? "en" : "es";
  const preferido = activos.includes(guardado) ? guardado : navegador;
  const lang = activos.includes(preferido) ? preferido : activos[0];

  const url = request.nextUrl.clone();
  url.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Todo menos:
  //   _next    — los archivos internos de Next.js
  //   api      — las rutas de servidor (el boletín, el aviso de Storyblok).
  //              Sin esta exclusión se les pegaba el idioma por delante
  //              (/api/newsletter se iba a /es/api/newsletter) y dejaban de
  //              funcionar: el formulario no mandaba nada y el webhook de
  //              Storyblok nunca refrescaba el sitio.
  //   los archivos con extensión (fotos, logo, robots.txt, sitemap.xml...)
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
