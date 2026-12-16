import { proporcionDe } from "@/lib/formato";
import { storyblokEditable } from "@storyblok/react/rsc";
import { foto, srcSet, srcSetMovil, estiloFoto } from "@/lib/utilidades";
import Acciones from "./Acciones";

// Una tarjeta de lugar: logo al centro de la foto y los botones abajo.
//
// La foto va casi limpia: solo lleva un degradado suave arriba y abajo, lo
// mínimo para que el logo y los botones se lean. Todo está a la vista desde
// el principio —el logo, los horarios, los botones— y al pasar el cursor lo
// único que pasa es que la foto baja un poco de opacidad.
//
// Antes el logo se achicaba y los horarios aparecían al pasar el cursor.
// Se quitó: el movimiento distraía y, en un mosaico de cuatro, cada tarjeta
// se encogía por su cuenta.
export default function MosaicTile({ blok }) {
  const logo = blok.logo?.filename;
  const info = [blok.city, blok.hours, blok.text].filter(Boolean);

  return (
    <article {...storyblokEditable(blok)} className="celda-tarjeta h-full">
      {/* "foto-lugar" deja que la sección decida la proporción: en la
          cuadrícula de dos columnas las fotos van más anchas. */}
      <div className={`foto-lugar pieza group/mosaico relative ${proporcionDe(blok.ratio, "aspect-[4/5]")} bg-carbon text-crema`}>
        {blok.image?.filename && (
          <picture className="contents">
            {blok.image_mobile?.filename && (
              <source media="(max-width: 767px)" srcSet={srcSetMovil(blok.image_mobile)} sizes="100vw" />
            )}
            <img
              src={foto(blok.image, 900)}
              srcSet={srcSet(blok.image, [480, 900, 1300])}
              sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 80vw"
              alt=""
              style={estiloFoto(blok.image, blok.image_mobile)}
              loading="lazy"
              className="[object-position:var(--pos-movil)] md:[object-position:var(--pos)] absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ease-out raton:group-hover/mosaico:opacity-80"
            />
          </picture>
        )}

        {/* Degradado fijo: deja la foto a la vista y solo asienta el texto */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-carbon/40 via-carbon/10 to-carbon/55"
        />

        <div className="sobre-foto relative flex h-full flex-col p-4 text-center">
          <div className="flex flex-1 flex-col items-center justify-center">
            {logo ? (
              <>
                {/* Mismo alto para todos, pase lo que pase con el dibujo de
                    cada logo: así las cuatro tarjetas del mosaico se ven
                    parejas. El ancho se ajusta solo y nunca pasa del 72%.
                    La medida sale de --logo-pieza, el tamaño que el sitio
                    le da a un logo que manda sobre una foto.

                    El filtro los vuelve blancos de verdad. Los archivos son
                    color crema (#faf9f6) y sobre una foto se leían como
                    hueso sucio; brightness(0) los aplana a negro
                    conservando la transparencia e invert(1) los pasa a
                    blanco puro. */}
                <img
                  src={logo}
                  alt=""
                  className="h-[var(--logo-pieza)] w-auto max-w-[72%] object-contain [filter:brightness(0)_invert(1)]"
                />
                <h3 className="sr-only">{blok.name}</h3>
              </>
            ) : (
              blok.name && <h3 className="titulo-2">{blok.name}</h3>
            )}

            {info.length > 0 && (
              <div className="w-full">
                <div>
                  <div className="mx-auto max-w-[32ch] pt-3">
                    {blok.city && <p className="etiqueta opacity-90">{blok.city}</p>}
                    {blok.hours && (
                      <p className="mt-2 whitespace-pre-line text-[0.9375rem] leading-snug">{blok.hours}</p>
                    )}
                    {blok.text && <p className="mt-2 text-[0.9375rem] leading-snug">{blok.text}</p>}
                  </div>
                </div>
              </div>
            )}
          </div>

          <Acciones blok={blok} className="w-full" alineacion="sm:justify-center" />
        </div>
      </div>
    </article>
  );
}
