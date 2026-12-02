import { storyblokEditable, StoryblokServerComponent } from "@storyblok/react/rsc";
import { foto, srcSet, srcSetMovil, estiloFoto } from "@/lib/utilidades";
import Acciones from "./Acciones";

// Un venue dentro de la página de Venues. Cada uno es una sección con su
// propia ancla ("ancla" en Storyblok), para que el menú pueda llevar
// directo a él: /venues#lagerbar.
//
// Foto de un lado y contenido del otro; "invertir" cambia el lado para que
// la página no quede toda igual. En celular siempre va la foto arriba.
//
// Todo campo es opcional: si no hay foto, el texto ocupa el ancho; si no
// hay datos ni botones, la sección se acomoda sola sin huecos.
export default function VenueSection({ blok }) {
  const ancla = blok.anchor?.trim() || undefined;
  const conFoto = Boolean(blok.image?.filename);
  const filas = blok.rows?.filter(Boolean) || [];
  const invertir = blok.invert === true || blok.invert === "true";

  return (
    <section
      {...storyblokEditable(blok)}
      id={ancla}
      // El hueco bajo el menú fijo ya lo pone "scroll-padding-top" en el
      // html; no hace falta margen aquí, y si se pusiera se sumarían.
      className="seccion"
    >
      <div className="contenedor">
        {blok.name && (
          <div className="cabecera">
            <h2 className="titulo-2">{blok.name}</h2>
            {blok.tagline && <p className="texto-apoyo max-w-[46ch] text-tenue">{blok.tagline}</p>}
          </div>
        )}

        <div
          className={`bajo-cabecera grid items-start gap-6 md:gap-10 ${
            conFoto ? "md:grid-cols-2" : ""
          }`}
        >
          {conFoto && (
            <div className={invertir ? "md:order-2" : ""}>
              <picture className="contents">
                {blok.image_mobile?.filename && (
                  <source media="(max-width: 767px)" srcSet={srcSetMovil(blok.image_mobile)} sizes="100vw" />
                )}
                <img
                  src={foto(blok.image, 1200)}
                  srcSet={srcSet(blok.image, [600, 1000, 1400])}
                  sizes="(min-width: 768px) 46vw, 92vw"
                  alt={blok.image.alt || ""}
                  style={estiloFoto(blok.image, blok.image_mobile)}
                  loading="lazy"
                  className="[object-position:var(--pos-movil)] md:[object-position:var(--pos)] pieza aspect-[4/3] w-full object-cover"
                />
              </picture>
            </div>
          )}

          <div className={invertir ? "md:order-1" : ""}>
            {blok.logo?.filename && (
              <img src={blok.logo.filename} alt="" className="mb-4 h-auto w-auto max-h-16 max-w-[12rem]" />
            )}
            {blok.text && <p className="max-w-[56ch] whitespace-pre-line">{blok.text}</p>}

            {filas.length > 0 && (
              <dl className="mt-6">
                {filas.map((fila) => (
                  <StoryblokServerComponent blok={fila} key={fila._uid} />
                ))}
              </dl>
            )}

            <Acciones blok={blok} className="mt-6" />
          </div>
        </div>
      </div>
    </section>
  );
}
