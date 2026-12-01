import Link from "next/link";
import { storyblokEditable } from "@storyblok/react/rsc";
import { cargarCervezas } from "@/lib/cervezas";
import { anclaFamilia, colorFamilia, nombreFamilia } from "@/lib/familias";
import { enlace, estiloFoto, foto, srcSet, srcSetMovil } from "@/lib/utilidades";
import AcordeonCervezas from "./AcordeonCervezas";

const textos = {
  es: {
    alc: "alc. vol.", amargor: "Amargor", color: "Color", estilo: "Estilo",
    maridaje: "Marida con", vistaRapida: "Vista rápida", comprar: "Comprar en Almacén",
    cerrar: "Cerrar", ficha: "Ver ficha completa", cuantas: (n) => `${n} cerveza${n === 1 ? "" : "s"}`,
  },
  en: {
    alc: "ABV", amargor: "Bitterness", color: "Colour", estilo: "Style",
    maridaje: "Pairs with", vistaRapida: "Quick view", comprar: "Buy at Almacén",
    cerrar: "Close", ficha: "Full details", cuantas: (n) => `${n} beer${n === 1 ? "" : "s"}`,
  },
};

// Una familia de cervezas: pleca de color, foto a un lado y, al otro, el
// texto de la familia con sus cervezas en acordeón.
//
// Las cervezas no se escriben aquí: se toman solas de la carpeta Cervezas
// según el campo "línea" de cada una. Marketing da de alta la cerveza una
// vez y aparece en su familia.
export default async function FamiliaCervezas({ blok }) {
  const lang = blok._idioma || "es";
  const t = textos[lang] || textos.es;
  const familia = blok.family || "linea";
  const color = colorFamilia(familia);
  const titulo = nombreFamilia(familia, lang, blok.name);
  const ancla = anclaFamilia(blok);

  const lista = await cargarCervezas(lang, familia);
  const cervezas = lista.map(({ slug, content: c }) => ({
    slug,
    nombre: c.name,
    estilo: c.style,
    abv: c.abv,
    ibu: c.ibu,
    descripcion: c.description,
    maridaje: c.pairing,
    foto: c.image?.filename ? foto(c.image, 900) : null,
    familia: titulo,
    href: `/${lang}/cervezas/${slug}`,
  }));

  const almacen = enlace(blok.link, lang);
  const conFoto = Boolean(blok.image?.filename);

  // "cuantas" es una función y se queda aquí: al componente de cliente solo
  // le pueden llegar textos, no funciones.
  const { cuantas, ...textosCliente } = t;

  return (
    <section
      {...storyblokEditable(blok)}
      id={ancla || undefined}
      style={{ "--familia": color }}
      className="seccion pt-0!"
    >
      {/* La pleca: la barra de color que encabeza la familia */}
      <div aria-hidden="true" className="pleca" />

      <div className="contenedor pt-5 md:pt-8">
        <div className="cabecera">
          <div>
            <p className="etiqueta flex items-center gap-2 text-tenue">
              <span aria-hidden="true" className="punto-familia" />
              {cuantas(cervezas.length)}
            </p>
            <h2 className="titulo-2 mt-2">{titulo}</h2>
          </div>
          {blok.link_label && almacen && (
            <Link href={almacen} className="boton-secundario">
              {blok.link_label}
            </Link>
          )}
        </div>

        {/* Dos columnas: la foto de la familia y, al lado, su texto con las
            cervezas. En celular, la foto arriba y el resto debajo. */}
        <div className={`bajo-cabecera grid gap-6 md:gap-10 ${conFoto ? "md:grid-cols-2" : ""}`}>
          {conFoto && (
            <div>
              <picture className="contents">
                {blok.image_mobile?.filename && (
                  <source media="(max-width: 767px)" srcSet={srcSetMovil(blok.image_mobile)} sizes="100vw" />
                )}
                <img
                  src={foto(blok.image, 1100)}
                  srcSet={srcSet(blok.image, [600, 1000, 1400])}
                  sizes="(min-width: 768px) 46vw, 92vw"
                  alt={blok.image.alt || ""}
                  style={estiloFoto(blok.image, blok.image_mobile)}
                  loading="lazy"
                  className="[object-position:var(--pos-movil)] md:[object-position:var(--pos)] pieza aspect-[4/3] w-full object-cover md:sticky md:top-24"
                />
              </picture>
            </div>
          )}

          <div>
            {blok.text && <p className="max-w-[56ch]">{blok.text}</p>}
            <div className={blok.text ? "mt-6" : ""}>
              <AcordeonCervezas cervezas={cervezas} textos={textosCliente} almacen={almacen} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
