import Link from "next/link";
import { storyblokEditable } from "@storyblok/react/rsc";
import { enlace, foto, srcSet, estiloFoto } from "@/lib/utilidades";
import { proporcionDe } from "@/lib/formato";
import TextoLargo from "./TextoLargo";

// Tarjeta de foto con la información al pie.
//
// Es la del boceto: la foto manda y debajo, en una banda, va lo que hay
// que decir. A diferencia de las fichas de evento o de cerveza, esta no
// vive en una celda de la retícula: es una pieza suelta, con su esquina
// redondeada y su borde, que se recorre de lado. Ese cambio de ritmo es
// justo para lo que sirve — rompe la cuadrícula sin romper el estilo.
//
// Todo campo es opcional. Sin texto queda una foto con título; sin foto,
// una tarjeta de puro texto. En los dos casos se acomoda sola.
const textos = {
  es: { verMas: "Ver más", verMenos: "Ver menos" },
  en: { verMas: "See more", verMenos: "See less" },
};

export default function TarjetaFoto({ blok }) {
  const t = textos[blok._idioma] || textos.es;
  const lang = blok._idioma || "es";
  const href = enlace(blok.link, lang);
  const fuera = href?.startsWith("http");
  const conFoto = Boolean(blok.image?.filename);

  const cuerpo = (
    <>
      {conFoto && (
        // La foto no llega a la orilla: deja el mismo aire que cualquier
        // otra foto dentro de una tarjeta en el sitio (--espacio-tarjeta) y
        // lleva su propio marco. Así se lee como una pieza puesta dentro de
        // la tarjeta, no como una tarjeta que es una foto.
        <div className="p-[var(--espacio-tarjeta)] pb-0">
          <div className={`pieza w-full bg-arena ${proporcionDe(blok.ratio, "aspect-[4/3]")}`}>
            <img
              src={foto(blok.image, 900)}
              srcSet={srcSet(blok.image, [400, 700, 1000])}
              sizes="(min-width: 1024px) 28vw, (min-width: 640px) 43vw, 72vw"
              alt={blok.image.alt || ""}
              style={estiloFoto(blok.image)}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 ease-out raton:group-hover/tarjeta:scale-[1.04]"
            />
          </div>
        </div>
      )}

      {/* El pie: lo que la foto no alcanza a decir. Mismo aire que la foto,
          así que el texto arranca justo bajo la orilla izquierda del marco */}
      <div className="flex flex-1 flex-col p-[var(--espacio-tarjeta)]">
        {blok.label && <p className="etiqueta text-tenue">{blok.label}</p>}
        {blok.title && (
          <h3 className={`titulo-3 ${blok.label ? "mt-1.5" : ""}`}>
            {blok.title}
          </h3>
        )}
        {blok.text && (
          // Recortado a cuatro renglones, con "Ver más" si sobra. Un pie
          // largo estiraba la tarjeta y, como todas se emparejan al alto de
          // la más alta, estiraba la fila entera.
          <div className="mt-2 flex flex-col">
            <TextoLargo
              renglones={4}
              verMas={t.verMas}
              verMenos={t.verMenos}
              className="texto-apoyo text-tenue"
            >
              {blok.text}
            </TextoLargo>
          </div>
        )}
        {href && blok.link_label && (
          <span className="mt-auto pt-[var(--espacio-tarjeta)]">
            <span className="boton">{blok.link_label}</span>
          </span>
        )}
      </div>
    </>
  );

  // La pieza entera: borde fino y esquina redondeada, como las fotos del
  // sitio. Dentro va otro marco igual, el de la foto.
  //
  // Sin "h-full" a propósito: la tarjeta se estira sola hasta el alto de la
  // más alta del carrete, que es como se parejan entre ellas. Un alto del
  // 100% no sirve aquí —el carrete no tiene alto fijo del que sacar ese
  // porcentaje— y lo que hacía era justo lo contrario: dejar que cada
  // tarjeta midiera lo que midiera su texto.
  const marco =
    "pieza flex flex-col overflow-hidden border border-linea bg-crema transition-colors duration-300";

  if (!href) {
    return (
      <article {...storyblokEditable(blok)} className={marco}>
        {cuerpo}
      </article>
    );
  }

  return (
    // El artículo se estira en el carrete y el enlace se estira dentro de
    // él, así que lo que se puede picar es toda la tarjeta, no solo su texto
    <article {...storyblokEditable(blok)} className="flex">
      <Link
        href={href}
        {...(fuera ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className={`group/tarjeta w-full ${marco} raton:hover:border-carbon/30`}
      >
        {cuerpo}
      </Link>
    </article>
  );
}
