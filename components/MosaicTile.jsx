import { storyblokEditable } from "@storyblok/react/rsc";
import { foto, srcSet, srcSetMovil, estiloFoto } from "@/lib/utilidades";
import Acciones from "./Acciones";

// Una tarjeta de lugar: logo al centro de la foto y los botones abajo.
//
// La foto va casi limpia: solo lleva un degradado suave arriba y abajo, lo
// mínimo para que el logo y los botones se lean. Al pasar el cursor, la foto
// se oscurece un poco y aparecen los horarios. En pantallas táctiles, donde
// no hay cursor, los horarios se ven siempre.
export default function MosaicTile({ blok }) {
  const logo = blok.logo?.filename;
  const info = [blok.city, blok.hours, blok.text].filter(Boolean);

  return (
    <article {...storyblokEditable(blok)} className="celda-tarjeta h-full">
      {/* "foto-lugar" deja que la sección decida la proporción: en la
          cuadrícula de dos columnas las fotos van más anchas. */}
      <div className="foto-lugar pieza group/mosaico relative aspect-[4/5] bg-carbon text-crema">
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
              className="[object-position:var(--pos-movil)] md:[object-position:var(--pos)] absolute inset-0 h-full w-full object-cover"
            />
          </picture>
        )}

        {/* Degradado fijo: deja la foto a la vista y solo asienta el texto */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-carbon/40 via-carbon/10 to-carbon/55"
        />
        {/* Velo que solo aparece con el cursor, junto con los horarios */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-carbon/0 transition-colors duration-300 raton:group-hover/mosaico:bg-carbon/45"
        />

        <div className="sobre-foto relative flex h-full flex-col p-4 text-center">
          <div className="flex flex-1 flex-col items-center justify-center">
            {logo ? (
              <>
                {/* Con horarios: el logo va grande mientras están escondidos
                    y se achica al pasar el cursor, para dejarles lugar. En
                    táctil, donde siempre se ven, va del tamaño chico. */}
                <img
                  src={logo}
                  alt=""
                  className={`h-auto w-auto transition-[max-height] duration-300 ease-out ${
                    info.length
                      ? "max-h-28 max-w-[76%] raton:max-h-36 raton:group-hover/mosaico:max-h-28"
                      : "max-h-36 max-w-[80%]"
                  }`}
                />
                <h3 className="sr-only">{blok.name}</h3>
              </>
            ) : (
              blok.name && <h3 className="titulo-2">{blok.name}</h3>
            )}

            {info.length > 0 && (
              <div className="grid w-full grid-rows-[1fr] transition-[grid-template-rows] duration-300 ease-out raton:grid-rows-[0fr] raton:group-hover/mosaico:grid-rows-[1fr] raton:group-focus-within/mosaico:grid-rows-[1fr]">
                <div className="overflow-hidden">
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
