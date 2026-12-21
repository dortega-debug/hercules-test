import { listarRutas } from "@/lib/contenido";
import { idiomasActivos as idiomas } from "@/lib/i18n";
import { sitio } from "@/lib/sitio";

// El mapa del sitio para Google, en las dos versiones de cada página.
//
// No está escrito a mano: sale de las historias que hay en Storyblok. Si
// marketing publica una página nueva, aparece aquí sola, sin tocar código.
export default async function sitemap() {
  const base = sitio();
  const rutas = await listarRutas();

  // "home" es la raíz: /es, no /es/home
  const aRuta = (slug, lang) => `${base}/${lang}${slug === "home" ? "" : `/${slug}`}`;

  return rutas.flatMap((slug) =>
    idiomas.map((lang) => ({
      url: aRuta(slug, lang),
      lastModified: new Date(),
      // La portada vale más que una página de términos y condiciones
      priority: slug === "home" ? 1 : 0.7,
      changeFrequency: slug === "cartelera" ? "weekly" : "monthly",
      // Le dice a Google que esta misma página existe en el otro idioma
      alternates: {
        languages: Object.fromEntries(idiomas.map((l) => [l, aRuta(slug, l)])),
      },
    })),
  );
}
