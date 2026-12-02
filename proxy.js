import { NextResponse } from "next/server";

const idiomas = ["es", "en"];

// Cada página vive bajo /es o /en. Si alguien entra sin idioma
// (por ejemplo a "/" o "/hotel"), lo mandamos al que corresponde:
// el último que eligió, o el de su navegador.
export function proxy(request) {
  const { pathname } = request.nextUrl;
  const actual = idiomas.find((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));

  if (actual) {
    const respuesta = NextResponse.next();
    if (request.cookies.get("idioma")?.value !== actual) {
      respuesta.cookies.set("idioma", actual, { path: "/", maxAge: 60 * 60 * 24 * 365 });
    }
    return respuesta;
  }

  const guardado = request.cookies.get("idioma")?.value;
  const navegador = request.headers.get("accept-language")?.toLowerCase().startsWith("en") ? "en" : "es";
  const lang = idiomas.includes(guardado) ? guardado : navegador;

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
