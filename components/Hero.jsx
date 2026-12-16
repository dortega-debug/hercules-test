import { storyblokEditable } from "@storyblok/react/rsc";
import { foto, srcSet, encuadre, srcSetMovil, estiloFoto } from "@/lib/utilidades";
import HerculesScroll from "./HerculesScroll";
import HeroFotos from "./HeroFotos";
import FotosEnMarco from "./FotosEnMarco";

const textos = {
  es: { foto: "Foto" },
  en: { foto: "Photo" },
};

// Dos tamaños:
//  - "completa" (Home): foto a pantalla completa (o carrusel de fotos) con el
//    logo y el título encima
//  - "media" (páginas interiores): título y después la foto 4:3
export default function Hero({ blok }) {
  if (blok.size !== "completa") return <HeroMedia blok={blok} />;

  // Carrusel (images) o una sola foto (image). Las versiones para celular
  // (images_mobile / image_mobile) son opcionales y van en el mismo orden.
  const conCarrusel = blok.images?.filter((f) => f?.filename).length > 0;
  const lista = conCarrusel ? blok.images.filter((f) => f?.filename) : [blok.image].filter((f) => f?.filename);
  const moviles = conCarrusel ? (blok.images_mobile || []).filter((f) => f?.filename) : [blok.image_mobile];
  const fotos = lista.map((f, k) => {
    const movil = moviles[k]?.filename ? moviles[k] : null;
    return {
      src: foto(f, 2200),
      srcSet: srcSet(f),
      srcSetMovil: movil ? srcSetMovil(movil) : null,
      alt: f.alt || "",
      // El pie que se enseña mientras esta foto está a la vista.
      //
      // Se acepta cualquiera de los dos campos que Storyblok ofrece por
      // foto, porque no están en el mismo sitio y marketing encuentra uno
      // u otro: "Title" vive en el panel de la foto, y la "descripción"
      // está a la mano, debajo de cada miniatura. Manda el título si hay
      // los dos.
      leyenda: f.title || f.alt || "",
      estilo: estiloFoto(f, movil),
    };
  });

  return (
    // Ocupa la pantalla menos la altura del menú fijo: 4rem en celular y
    // 4.5rem de laptop en adelante, que es cuando la barra crece para que
    // quepa el logo más grande.
    <section {...storyblokEditable(blok)} className="relative h-[calc(100svh-4rem)] min-h-[520px] touch-pan-y overflow-hidden bg-carbon text-crema md:h-[calc(100svh-4.5rem)]">
      <HeroFotos
        fotos={fotos}
        t={textos[blok._idioma] || textos.es}
        texto={{ titulo: blok.title, porDefecto: blok.subtitle }}
      />
      {/* Sombra solo detrás del título, lo justo para que se lea. La foto
          queda limpia en sus dos tercios de arriba. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-carbon/70 via-carbon/25 to-transparent" />
    </section>
  );
}

function HeroMedia({ blok }) {
  const conHercules = blok.hercules;
  const galeria = (blok.images || []).filter((f) => f?.filename);
  const unaFoto = galeria[0] || blok.image;
  return (
    <section {...storyblokEditable(blok)} className="seccion">
      <div className="contenedor">
        <div className="relative">
          {conHercules && <HerculesScroll />}
          {/* Misma línea que el resto del sitio: separa el título de lo que
              viene abajo, sea la foto o el siguiente bloque. */}
          <div className="cabecera-bloque">
            <div className={conHercules ? "pr-24 sm:pr-36 md:pr-44 lg:pr-56" : ""}>
              <h1 className="titulo-1 max-w-[16ch]">{blok.title}</h1>
              {blok.subtitle && <p className="texto-lead mt-4 max-w-[36ch]">{blok.subtitle}</p>}
            </div>
          </div>
          {/* Con varias fotos en "Fotos", la portada se funde sola cada 3 s
              y se puede deslizar, como las galerías del resto del sitio. Con
              una sola —o solo la "Foto" de siempre— se queda fija, que es
              como estaba: el campo viejo sigue sirviendo igual. */}
          {galeria.length > 1 ? (
            <div className="bajo-cabecera a-rieles">
              <FotosEnMarco
                fotos={galeria.map((f) => ({
                  src: foto(f, 2200),
                  srcSet: srcSet(f),
                  alt: f.alt || "",
                  estilo: estiloFoto(f),
                }))}
                t={textos[blok._idioma] || textos.es}
                proporcion="aspect-[4/3] md:aspect-[16/9]"
                sizes="(min-width: 1440px) 1312px, 100vw"
              />
            </div>
          ) : (
            unaFoto?.filename && (
              <div className="bajo-cabecera a-rieles celda-tarjeta">
                <picture className="contents">
                  {blok.image_mobile?.filename && (
                    <source media="(max-width: 767px)" srcSet={srcSetMovil(blok.image_mobile)} sizes="100vw" />
                  )}
                  <img
                    src={foto(unaFoto, 2200)}
                    srcSet={srcSet(unaFoto)}
                    sizes="(min-width: 1440px) 1312px, 100vw"
                    alt={unaFoto.alt || ""}
                    style={estiloFoto(unaFoto, blok.image_mobile)}
                    fetchPriority="high"
                    className="[object-position:var(--pos-movil)] md:[object-position:var(--pos)] pieza aspect-[4/3] w-full object-cover md:aspect-[16/9]"
                  />
                </picture>
              </div>
            )
          )}
        </div>
      </div>
    </section>
  );
}
