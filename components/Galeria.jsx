import { storyblokEditable } from "@storyblok/react/rsc";
import { foto, srcSet, estiloFoto } from "@/lib/utilidades";
import FotosEnMarco from "./FotosEnMarco";

const textos = {
  es: { foto: "Foto", fotos: "Fotos" },
  en: { foto: "Photo", fotos: "Photos" },
};

// Galería: las fotos se funden una en otra, igual que en la portada, pero
// dentro de su marco en vez de a pantalla completa.
//
// Es el mismo motor que la portada (HeroFotos), no una copia: mismo fundido
// de 1.2 s, mismos puntos, misma pausa cuando alguien tiene el cursor
// encima o el dedo sobre la foto, y el mismo deslizar con el dedo. Lo único
// distinto es la espera: 3 s aquí contra 3.5 en la portada, porque la foto
// es más chica y se lee más rápido.
//
// Va después del título, como todo en el sitio: encabezado con su línea y
// debajo el contenido.
export default function Galeria({ blok }) {
  const lang = blok._idioma || "es";
  const t = textos[lang] || textos.es;
  const ancla = blok.anchor?.trim() || undefined;

  const fotos = (blok.images || [])
    .filter((f) => f?.filename)
    .map((f) => ({
      src: foto(f, 1600),
      srcSet: srcSet(f, [800, 1200, 1600, 2000]),
      alt: f.alt || "",
      estilo: estiloFoto(f),
    }));

  if (!fotos.length) return null;

  // La proporción la elige marketing. 16:9 por defecto, que es la que mejor
  // le queda a una foto de ambiente sin comerse media pantalla.
  const proporcion =
    { "4:3": "aspect-[4/3]", "3:2": "aspect-[3/2]", "21:9": "aspect-[21/9]" }[
      blok.ratio
    ] || "aspect-[16/9]";

  return (
    <section {...storyblokEditable(blok)} id={ancla} className="seccion">
      <div className="contenedor">
        {(blok.title || blok.intro) && (
          <div className="cabecera">
            {blok.title && <h2 className="titulo-2">{blok.title}</h2>}
            {blok.intro && (
              <p className="texto-apoyo max-w-[52ch] text-tenue">
                {blok.intro}
              </p>
            )}
          </div>
        )}

        <div className="bajo-cabecera">
          <FotosEnMarco
            fotos={fotos}
            t={t}
            proporcion={proporcion}
            sizes="(min-width: 1440px) 1360px, (min-width: 768px) 92vw, 100vw"
          />
        </div>
      </div>
    </section>
  );
}
