import Link from "next/link";
import { storyblokEditable } from "@storyblok/react/rsc";
import { cargarCervezas } from "@/lib/cervezas";
import { anclaFamilia, colorFamilia, nombreFamilia } from "@/lib/familias";
import { enlace, estiloFoto, foto, srcSet, srcSetMovil } from "@/lib/utilidades";
import CervezasFamilia from "./CervezasFamilia";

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
      className="seccion pt-0! pb-0!"
    >
      {/* La pleca: la barra de color que encabeza la familia */}
      <div aria-hidden="true" className="pleca" />

      <div className="contenedor pt-5 md:pt-8">
        <div className="cabecera">
          <h2 className="titulo-2">{titulo}</h2>
          {blok.link_label && almacen && (
            <Link href={almacen} className="boton-secundario">
              {blok.link_label}
            </Link>
          )}
        </div>

        {/* Arriba, la familia: foto a un lado y su texto al otro. */}
        {(conFoto || blok.text) && (
          <div className={`bajo-cabecera grid gap-6 md:gap-10 ${conFoto && blok.text ? "md:grid-cols-2" : ""}`}>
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
                    className="[object-position:var(--pos-movil)] md:[object-position:var(--pos)] pieza aspect-[4/3] w-full object-cover"
                  />
                </picture>
              </div>
            )}
            {blok.text && (
              <div className="md:self-center">
                <p className="max-w-[56ch]">{blok.text}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Abajo y a todo lo ancho, las cervezas: dos fichas a la vez y las
          flechas para ver el resto, igual que la cartelera. Van fuera del
          contenedor para que la pista llegue de riel a riel. */}
      <div className="mt-10 md:mt-12">
        <CervezasFamilia
          cervezas={cervezas}
          textos={textosCliente}
          almacen={almacen}
          titulo={cuantas(cervezas.length)}
        />
      </div>
    </section>
  );
}
