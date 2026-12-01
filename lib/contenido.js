import { getStoryblokApi, storyblokConectado } from "./storyblok";
import { idiomaBase, traducirLocal } from "./i18n";
import { cervezaLocal } from "./cervezas";

import home from "@/storyblok/paginas/home.json";
import cerveceria from "@/storyblok/paginas/cerveceria.json";
import jardin from "@/storyblok/paginas/jardin.json";
import hotel from "@/storyblok/paginas/hotel.json";
import almacen from "@/storyblok/paginas/almacen.json";
import tours from "@/storyblok/paginas/tours.json";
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
const locales = {
  home, cerveceria, jardin, hotel, almacen, tours, venues, historia, cartelera, contacto,
  "preguntas-frecuentes": faq,
  facturacion,
  "terminos-y-condiciones": terminos,
  "politica-de-privacidad": privacidad,
  configuracion,
};

export async function cargarHistoria(slug, lang) {
  if (!storyblokConectado) {
    if (slug.startsWith("cervezas/")) return cervezaLocal(slug.replace("cervezas/", ""), lang);
    const contenido = locales[slug];
    return contenido ? { name: slug, full_slug: slug, content: traducirLocal(contenido, lang) } : null;
  }
  try {
    const { data } = await getStoryblokApi().get(`cdn/stories/${slug}`, {
      version: process.env.STORYBLOK_VERSION || "draft",
      ...(lang !== idiomaBase && { language: lang }),
    });
    return data.story;
  } catch (error) {
    if (error?.status === 404) return null;
    throw error;
  }
}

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
  };
}
