import {
  storyblokEditable,
  StoryblokServerComponent,
} from "@storyblok/react/rsc";
import { foto, srcSet, srcSetMovil, estiloFoto } from "@/lib/utilidades";
import Acciones from "./Acciones";
import FotosEnMarco from "./FotosEnMarco";

const textos = { es: { foto: "Foto" }, en: { foto: "Photo" } };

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
  const lang = blok._idioma || "es";
  const t = textos[lang] || textos.es;
  const conLogo = Boolean(blok.logo?.filename);

  // Las fotos del venue.
  //
  // Si marketing cargó varias en "Fotos", se funden una en otra como en la
  // portada. Si solo está la "Foto" de siempre, se queda fija, igual que
  // antes: así el campo viejo sigue funcionando y nadie tiene que migrar
  // nada de golpe.
  const galeria = (blok.images || []).filter((f) => f?.filename);
  const conFoto = Boolean(galeria.length || blok.image?.filename);
  const variasFotos = galeria.length > 1;
  const paraMarco = galeria.map((f) => ({
    src: foto(f, 1200),
    srcSet: srcSet(f, [600, 1000, 1400]),
    alt: f.alt || "",
    estilo: estiloFoto(f),
  }));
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
        {(blok.name || conLogo) && (
          <div className="cabecera">
            {/* Si el venue tiene logo, el logo ES el título: el nombre
                escrito debajo lo repetiría. El nombre no se borra, se vuelve
                invisible —sigue ahí para Google y para quien navega con
                lector de pantalla—, así que marketing no tiene que vaciar
                ningún campo: basta con cargar el logo.

                El filtro lo pasa a negro conservando la transparencia. Los
                archivos de los venues son color crema, hechos para ir sobre
                una foto; aquí van sobre fondo claro y se veían fantasma. */}
            {conLogo ? (
              <h2>
                <img
                  src={blok.logo.filename}
                  alt={blok.name || ""}
                  className="h-[var(--logo-titulo)] w-auto max-w-[16rem] object-contain [filter:brightness(0)]"
                />
              </h2>
            ) : (
              <h2 className="titulo-2">{blok.name}</h2>
            )}
            {blok.tagline && (
              <p className="texto-apoyo max-w-[46ch] text-tenue">
                {blok.tagline}
              </p>
            )}
          </div>
        )}

        <div
          className={`bajo-cabecera grid items-start gap-6 md:gap-10 ${
            conFoto ? "md:grid-cols-2" : ""
          }`}
        >
          {conFoto && (
            <div className={invertir ? "md:order-2" : ""}>
              {variasFotos ? (
                <FotosEnMarco
                  fotos={paraMarco}
                  t={t}
                  proporcion="aspect-[4/3]"
                  sizes="(min-width: 768px) 46vw, 92vw"
                />
              ) : (
                <picture className="contents">
                  {blok.image_mobile?.filename && (
                    <source
                      media="(max-width: 767px)"
                      srcSet={srcSetMovil(blok.image_mobile)}
                      sizes="100vw"
                    />
                  )}
                  <img
                    src={foto(galeria[0] || blok.image, 1200)}
                    srcSet={srcSet(galeria[0] || blok.image, [600, 1000, 1400])}
                    sizes="(min-width: 768px) 46vw, 92vw"
                    alt={(galeria[0] || blok.image)?.alt || ""}
                    style={estiloFoto(
                      galeria[0] || blok.image,
                      blok.image_mobile,
                    )}
                    loading="lazy"
                    className="[object-position:var(--pos-movil)] md:[object-position:var(--pos)] pieza aspect-[4/3] w-full object-cover"
                  />
                </picture>
              )}
            </div>
          )}

          <div className={invertir ? "md:order-1" : ""}>
            {blok.text && (
              <p className="max-w-[56ch] whitespace-pre-line">{blok.text}</p>
            )}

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
