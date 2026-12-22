import Link from "next/link";
import { storyblokEditable } from "@storyblok/react/rsc";
import NewsletterForm from "./NewsletterForm";
import { fondos } from "./Cta";
import { boletinActivo } from "@/lib/boletin";
import { cargarConfig } from "@/lib/contenido";
import { textos } from "@/lib/i18n";

// El bloque del boletín.
//
// El formulario solo sale si hay a dónde mandar los correos (ver
// lib/boletin.js). Si Hércules todavía no ha elegido servicio, en su lugar
// se enseña el correo de la cervecería, que sí funciona: más vale un enlace
// de verdad que una cajita que finge.
export default async function Newsletter({ blok }) {
  const lang = blok._idioma || "es";
  const t = textos[lang] || textos.es;
  const estilo = fondos[blok.background] || fondos["arena-textura"];
  const oscuro = estilo.seccion.includes("text-crema");

  const activo = boletinActivo();
  // El aviso de privacidad y el correo salen del pie de página, así que si
  // marketing los cambia en Storyblok, cambian aquí también.
  const config = await cargarConfig(lang);

  return (
    <section
      {...storyblokEditable(blok)}
      className={`${estilo.seccion} ${estilo.boton} border-t border-linea py-8 md:py-10`}
    >
      <div className="contenedor grid gap-6 md:grid-cols-12 md:items-end md:gap-8">
        <div className="md:col-span-6">
          <h2 className="titulo-3">{blok.title}</h2>
          {blok.text && <p className="mt-2 max-w-[46ch] text-sm opacity-80">{blok.text}</p>}
        </div>

        <div className="md:col-span-5 md:col-start-8">
          {activo ? (
            <>
              <NewsletterForm
                boton={blok.button_label || t.suscribirme}
                placeholder={blok.placeholder || "tu@correo.com"}
                gracias={blok.success_message || t.boletinGracias}
                oscuro={oscuro}
                textos={{
                  enviando: t.enviando,
                  errorCorreo: t.boletinCorreoMal,
                  errorEnvio: t.boletinFallo,
                }}
              />
              {/* En México hay que decir para qué se usa el correo y a dónde
                  está el aviso de privacidad. Sale del pie de página, así que
                  si marketing lo cambia, cambia aquí también. */}
              <p className="mt-3 text-xs opacity-70 [hyphens:none]">
                {t.boletinAviso} <AvisoEnlace lang={lang} config={config} t={t} />
              </p>
            </>
          ) : (
            <CorreoDirecto config={config} lang={lang} t={t} />
          )}
        </div>
      </div>
    </section>
  );
}

function AvisoEnlace({ lang, config, t }) {
  const ruta = config?.aviso?.url || config?.aviso?.cached_url;
  if (!ruta) return <span>{t.aviso}</span>;
  const limpia = ruta.startsWith("/") ? ruta : `/${ruta}`;
  return (
    <Link href={`/${lang}${limpia}`} className="underline underline-offset-2">
      {t.aviso}
    </Link>
  );
}

// Respaldo mientras no haya servicio de boletín conectado.
//
// Antes, si además faltaba el correo en Storyblok, esto devolvía null y la
// mitad derecha del bloque quedaba vacía: el título a la izquierda y un
// hueco al lado. Ahora siempre hay a dónde mandar a la gente — el correo
// si está capturado, y si no, la página de contacto.
function CorreoDirecto({ config, lang, t }) {
  const correo = config?.correo;
  const contacto = config?.contacto?.url || config?.contacto?.cached_url || "/contacto";
  const href = correo
    ? `mailto:${correo}?subject=${encodeURIComponent(t.boletinAsunto)}`
    : `/${lang}${contacto.startsWith("/") ? contacto : `/${contacto}`}`;

  return (
    <div>
      <p className="text-sm opacity-80">{t.boletinSinServicio}</p>
      {/* El botón dice lo mismo tanto si el boletín está conectado como si
          no: lo que la persona quiere es suscribirse, y le da igual si por
          detrás eso es un formulario o un correo. Antes decía "Contacto",
          que sonaba a otra cosa, o el correo entero, que como etiqueta de
          botón se lee fatal. */}
      <a href={href} className="boton mt-3 [hyphens:none]">
        {t.suscribirme}
      </a>
    </div>
  );
}
