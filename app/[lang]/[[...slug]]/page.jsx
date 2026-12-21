import { StoryblokServerComponent, StoryblokStory } from "@storyblok/react/rsc";
import { storyblokConectado } from "@/lib/storyblok";
import { enBorrador } from "@/lib/storyblok-datos";
import { cargarHistoria } from "@/lib/contenido";
import { prepararEnlaces } from "@/lib/utilidades";
import { notFound } from "next/navigation";
import { esIdioma, idiomas, idiomasActivos, textos } from "@/lib/i18n";
import EnConstruccion from "@/components/EnConstruccion";

// Red de seguridad: si el webhook de Storyblok no avisara que algo cambió,
// la página se refresca sola cada hora. El guardado de verdad está en
// lib/storyblok-datos.mjs.
export const revalidate = 3600;

function slugDe(params) {
  const partes = params?.slug;
  return partes?.length ? partes.join("/") : "home";
}

// En el sitio público, una ruta que no existe es un 404 de verdad. El aviso
// con instrucciones para crear la página se queda donde sirve: mientras se
// programa y en la vista previa del Editor Visual.
const noExiste = () => !enBorrador() && process.env.NODE_ENV === "production";

// En el Editor Visual, Storyblok indica el idioma con ?_storyblok_lang=en.
//
// Solo se leen los parámetros de la URL en modo borrador, que es el único
// momento en que el Editor Visual existe. Es a propósito: en cuanto una
// página lee la URL completa, Next deja de poder guardarla y la vuelve a
// armar en cada visita. Así el sitio público se guarda y el editor sigue
// viéndose al momento.
async function idiomaDe(lang, searchParams) {
  if (!enBorrador()) return lang;
  const delEditor = (await searchParams)?._storyblok_lang;
  return esIdioma(delEditor) ? delEditor : lang;
}

export async function generateMetadata({ params, searchParams }) {
  const p = await params;
  if (!esIdioma(p.lang)) return {};
  const lang = await idiomaDe(p.lang, searchParams);
  const slug = slugDe(p);
  const story = await cargarHistoria(slug, lang);

  // El 404 se decide aquí, antes que en la página, y es a propósito.
  //
  // Next manda el encabezado de la respuesta en cuanto termina esta función;
  // a partir de ahí el código HTTP ya está dicho y no se puede cambiar. Si
  // el notFound() se dejara solo en la página, el visitante vería la página
  // de "no existe" pero el servidor habría contestado 200, y Google
  // guardaría la dirección inventada como si fuera buena.
  if (!story && noExiste()) notFound();

  const c = story?.content;
  const ruta = slug === "home" ? "" : `/${slug}`;
  const titulo = c?.seo_title || (c?.name ? `${c.name} | Compañía Cervecera Hércules` : undefined);
  const descripcion = c?.seo_description || c?.description || undefined;

  return {
    title: titulo,
    description: descripcion,
    // Le dice a Google cuál es la dirección buena de esta página y que
    // existe la misma en el otro idioma
    alternates: {
      canonical: `/${lang}${ruta}`,
      // Solo se anuncian los idiomas encendidos: si el inglés está apagado,
      // decirle a Google que existe una versión en /en que redirige a /es
      // es mandarlo a dar una vuelta para nada.
      languages: Object.fromEntries(idiomasActivos.map((l) => [l, `/${l}${ruta}`])),
    },
    openGraph: {
      title: titulo,
      description: descripcion,
      url: `/${lang}${ruta}`,
      type: "website",
    },
  };
}

export default async function Pagina({ params, searchParams }) {
  const p = await params;
  if (!esIdioma(p.lang)) notFound(); // p. ej. /favicon.ico
  const lang = await idiomaDe(p.lang, searchParams);
  const slug = slugDe(p);

  if (slug === "configuracion") {
    const t = textos[lang];
    return <EnConstruccion titulo={t.configTitulo} texto={t.configTexto} lang={lang} t={t} />;
  }

  const story = await cargarHistoria(slug, lang);

  if (!story) {
    // Red de seguridad: el 404 ya se decidió en generateMetadata, que corre
    // antes. Esto solo cubre el caso de que Storyblok conteste bien ahí y
    // falle aquí.
    if (noExiste()) notFound();

    const t = textos[lang];
    return (
      <EnConstruccion
        titulo={t.construccionTitulo}
        texto={t.construccionTexto.replace("{slug}", slug)}
        lang={lang}
        t={t}
      />
    );
  }

  const lista = { ...story, content: prepararEnlaces(story.content, lang) };
  if (!storyblokConectado) return <StoryblokServerComponent blok={lista.content} />;
  return <StoryblokStory story={lista} />;
}
