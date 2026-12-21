import { cache } from "react";
import { storyblokConectado } from "./storyblok";
import { pedir } from "./storyblok-datos";
import { idiomaBase, traducirLocal } from "./i18n";
import { cervezaLocal } from "./cervezas";

import home from "@/storyblok/paginas/home.json";
import cerveceria from "@/storyblok/paginas/cerveceria.json";
import venues from "@/storyblok/paginas/venues.json";
import historia from "@/storyblok/paginas/historia.json";
import cartelera from "@/storyblok/paginas/cartelera.json";
import contacto from "@/storyblok/paginas/contacto.json";
import faq from "@/storyblok/paginas/preguntas-frecuentes.json";
import facturacion from "@/storyblok/paginas/facturacion.json";
import terminos from "@/storyblok/paginas/terminos-y-condiciones.json";
import privacidad from "@/storyblok/paginas/politica-de-privacidad.json";
import configuracion from "@/storyblok/paginas/configuracion.json";

// Contenido del modo demo (sin token de Storyblok)
// Solo hay cuatro páginas de contenido —Cervecería, Venues, Cartelera e
// Historia— más la portada y las del pie de página. Hotel y Tienda salen
// del sitio: el menú lleva directo a sus propias páginas. Los venues y los
// tours son secciones dentro de /venues y /cerveceria, no páginas aparte.
const locales = {
  home, cerveceria, venues, historia, cartelera, contacto,
  "preguntas-frecuentes": faq,
  facturacion,
  "terminos-y-condiciones": terminos,
  "politica-de-privacidad": privacidad,
  configuracion,
};

// "cache" de React junta las llamadas repetidas dentro de una misma página:
// el título (generateMetadata) y el contenido piden la misma historia, y así
// se pide una sola vez en vez de dos.
export const cargarHistoria = cache(async function cargarHistoria(slug, lang) {
  if (!storyblokConectado) {
    if (slug.startsWith("cervezas/")) return cervezaLocal(slug.replace("cervezas/", ""), lang);
    const contenido = locales[slug];
    return contenido ? { name: slug, full_slug: slug, content: traducirLocal(contenido, lang) } : null;
  }

  // Si Storyblok falla, "pedir" ya reintentó y ya dejó dicho en el registro
  // del servidor qué pasó. Aquí solo queda devolver null, y la página
  // decide si eso es un 404 o la pantalla de error.
  const { datos } = await pedir(
    `cdn/stories/${slug}`,
    { language: lang !== idiomaBase ? lang : null },
    [`storyblok:${slug}`],
  );
  return datos?.story || null;
});

// Todas las rutas del sitio, para el sitemap. Si Storyblok no contesta, se
// usan las del modo demo: más vale un sitemap de respaldo que ninguno.
export const listarRutas = cache(async function listarRutas() {
  const propias = Object.keys(locales).filter((s) => s !== "configuracion");
  if (!storyblokConectado) return propias;

  const { datos } = await pedir("cdn/links", { per_page: 1000 }, ["storyblok:links"]);
  const enlaces = datos?.links ? Object.values(datos.links) : null;
  if (!enlaces?.length) return propias;

  return enlaces
    .filter((l) => l && !l.is_folder && l.published !== false)
    .map((l) => (l.slug === "home" ? "home" : l.slug))
    .filter((s) => s && s !== "configuracion");
});

// Menú, pie de página y redes (historia "configuracion" en Storyblok)
export async function cargarConfig(lang) {
  const story = await cargarHistoria("configuracion", lang).catch(() => null);
  // Si la configuración de Storyblok viniera rota o vacía, se usa la local:
  // más vale un menú de respaldo que un sitio caído.
  const remota = story?.content;
  const c = remota && typeof remota === "object" ? remota : traducirLocal(configuracion, lang);
  // Un enlace de menú puede traer subsecciones, que son otros enlaces de
  // menú anidados. Solo se baja un nivel: más que eso no se puede navegar.
  //
  // Esta función corre en el layout, o sea en TODAS las páginas: si aquí
  // truena, se cae el sitio entero. Por eso no da nada por hecho sobre lo
  // que venga de Storyblok (puede llegar null, un texto, o nada).
  const aRutas = (links, nivel = 0) => {
    if (!Array.isArray(links)) return [];
    return links
      .filter((l) => l && typeof l === "object" && l.label)
      .map((l) => ({
        nombre: l.label,
        link: l.link ?? null,
        hijos: nivel === 0 ? aRutas(l.children, 1) : [],
      }));
  };
  return {
    menu: aRutas(c.menu),
    secundario: aRutas(c.secondary_menu),
    direccion: c.address || "",
    horario: c.hours || "",
    mapa: c.maps_link || null,
    telefono: c.phone || "",
    whatsapp: c.whatsapp || "",
    correo: c.email || "",
    instagram: c.instagram || "",
    facebook: c.facebook || "",
    tiktok: c.tiktok || "",
    aviso: c.privacy_link || null,
    terminos: c.terms_link || null,
    faq: c.faq_link || null,
    contacto: c.contact_link || null,
    facturacion: c.billing_link || null,
    instagramRatio: c.instagram_ratio || "",
  };
}
