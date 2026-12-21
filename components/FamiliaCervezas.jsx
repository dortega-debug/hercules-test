import Link from "next/link";
import { storyblokEditable } from "@storyblok/react/rsc";
import { cargarCervezas } from "@/lib/cervezas";
import { anclaFamilia, colorDeFamilia, nombreFamilia } from "@/lib/familias";
import { enlace, estiloFoto, foto, srcSet } from "@/lib/utilidades";
import { StoryblokServerComponent } from "@storyblok/react/rsc";
import Carril from "./Carril";
import CervezasFamilia from "./CervezasFamilia";

import { proporcionDe } from "@/lib/formato";
const textos = {
  es: {
    estilo: "Estilo",
    descripcion: "Descripción",
    vistaRapida: "Vista rápida",
    foto: "Foto",
    comprar: "Comprar",
    cerrar: "Cerrar",
    verMas: "Ver más",
    anterior: "Anterior",
    siguiente: "Siguiente",
  },
  en: {
    estilo: "Style",
    descripcion: "Description",
    vistaRapida: "Quick view",
    foto: "Photo",
    comprar: "Buy",
    cerrar: "Close",
    verMas: "See more",
    anterior: "Previous",
    siguiente: "Next",
  },
};

// Una familia de cervezas: pleca de color, el nombre de la familia con su
// texto, y las cervezas en un carrusel.
//
// De cada cerveza se enseña lo justo para elegir: la lata, el nombre, el
// estilo y los grados. La descripción completa vive en la vista rápida.
// Nada más — si algún día hace falta otro dato, se agrega al bloque
// "cerveza" en Storyblok y se añade aquí.
//
// Las cervezas no se escriben aquí: se toman solas de la carpeta Cervezas
// según el campo "línea" de cada una. Marketing da de alta la cerveza una
// vez y aparece en su familia.
export default async function FamiliaCervezas({ blok }) {
  const lang = blok._idioma || "es";
  const t = textos[lang] || textos.es;
  const familia = blok.family || "linea";
  const color = colorDeFamilia(blok);
  const titulo = nombreFamilia(familia, lang, blok.name);
  const ancla = anclaFamilia(blok);

  const lista = await cargarCervezas(lang, familia);
  const cervezas = lista.map(({ slug, content: c }) => ({
    slug,
    nombre: c.name,
    // La proporción que marketing eligió en la cerveza, para la galería
    // de su ventana. Sin esto no llegaba y la ventana no la obedecía.
    ratio: c.ratio,
    estilo: c.style,
    abv: c.abv,
    descripcion: c.description,
    // La lata recortada: es la que se ve en la tarjeta
    foto: c.image?.filename ? foto(c.image, 900) : null,
    // Las fotos de la ventana. Si marketing no cargó ninguna, se usa la
    // misma lata, así que la ventana nunca sale vacía.
    fotos: (c.images?.filter((f) => f?.filename).length
      ? c.images.filter((f) => f?.filename)
      : [c.image]
    )
      .filter((f) => f?.filename)
      .map((f) => ({
        src: foto(f, 1200),
        srcSet: srcSet(f, [600, 1000, 1400]),
        alt: f.alt || c.name || "",
        estilo: estiloFoto(f),
      })),
    // Ale, lager, salvaje… Mientras no suban los suyos, el logo de la casa.
    icono: c.icon?.filename || "/logo.svg",
    familia: titulo,
  }));

  const almacen = enlace(blok.link, lang);

  // El encabezado y la descripción se le pasan al carrusel para que las
  // flechas caigan en el mismo renglón que el título, bajo la misma línea.
  // Antes abrían una banda propia encima de las tarjetas, con un contador
  // de cervezas al lado que no le servía a nadie.
  // La franja de arriba.
  //
  // Cada familia elige en Storyblok con qué se presenta: tarjetas con foto
  // e información al pie, un carrete de fotos de sesión, o nada. Es lo que
  // hace que no todas las familias se vean iguales.
  //
  // Cuando hay franja son dos carruseles, uno sobre otro, y cada uno lleva
  // sus propias flechas: el encabezado de la familia pasa a ser el del de
  // arriba, y el de las cervezas se queda con un renglón discreto. Sin
  // franja, todo sigue exactamente como estaba.
  const modo = blok.top || "";
  const tarjetas =
    modo === "tarjetas" ? (blok.cards || []).filter(Boolean) : [];
  const fotos =
    modo === "fotos" ? (blok.images || []).filter((f) => f?.filename) : [];
  const conFranja = tarjetas.length > 0 || fotos.length > 0;

  const cabecera = (
    <>
      <h2 className="titulo-2">{titulo}</h2>
      {blok.link_label && almacen && (
        <Link href={almacen} className="boton-secundario">
          {blok.link_label}
        </Link>
      )}
    </>
  );

  // El margen de arriba lo pone la retícula del carrusel, no el párrafo
  // Se mira con trim: un campo que marketing dejó con un espacio o un salto
  // de línea no es texto, pero sí es "verdadero" para JavaScript. Sin esto,
  // Carril creía que había descripción, bajaba las flechas a su propio
  // renglón y abría una banda vacía entre el título y las tarjetas.
  const descripcion = blok.text?.trim() ? (
    <p className="max-w-[68ch] whitespace-pre-line">{blok.text}</p>
  ) : null;

  return (
    <section
      {...storyblokEditable(blok)}
      id={ancla || undefined}
      style={{ "--familia": color }}
      className="seccion pt-0! pb-0!"
    >
      {/* La pleca: la barra de color que encabeza la familia */}
      <div aria-hidden="true" className="pleca" />

      <div className="pt-5 md:pt-8">
        {conFranja && (
          <Carril
            cabecera={cabecera}
            bajoCabecera={descripcion}
            etiqueta={titulo}
            anterior={t.anterior}
            siguiente={t.siguiente}
            aire
            anchos={
              tarjetas.length
                ? "gap-4 px-5 scroll-pl-5 [&>*]:w-[78%] [&>*]:shrink-0 [&>*]:snap-start sm:gap-5 sm:px-8 sm:scroll-pl-8 sm:[&>*]:w-[46%] lg:px-12 lg:scroll-pl-12 lg:[&>*]:w-[31%]"
                : "gap-4 px-5 scroll-pl-5 [&>*]:w-[82%] [&>*]:shrink-0 [&>*]:snap-start sm:gap-5 sm:px-8 sm:scroll-pl-8 sm:[&>*]:w-[52%] lg:px-12 lg:scroll-pl-12 lg:[&>*]:w-[38%]"
            }
          >
            {tarjetas.length
              ? tarjetas.map((item) => (
                  <StoryblokServerComponent blok={item} key={item._uid} />
                ))
              : fotos.map((f) => (
                  <figure
                    key={f.filename}
                    className="pieza overflow-hidden bg-arena"
                  >
                    <img
                      src={foto(f, 1200)}
                      srcSet={srcSet(f, [600, 1000, 1400])}
                      sizes="(min-width: 1024px) 38vw, (min-width: 640px) 52vw, 82vw"
                      alt={f.alt || ""}
                      style={estiloFoto(f)}
                      loading="lazy"
                      className={`w-full object-cover ${proporcionDe(blok.ratio, "aspect-[4/3]")}`}
                    />
                  </figure>
                ))}
          </Carril>
        )}

        <div className={conFranja ? "mt-12 md:mt-16" : ""}>
          <CervezasFamilia
            cervezas={cervezas}
            textos={t}
            almacen={almacen}
            // Con franja de fotos arriba, el carrusel de cervezas va sin
            // encabezado: solo sus flechas. Antes llevaba un "Las
            // cervezas" que no decía nada —ya se ve que son cervezas— y
            // repetía el nombre de la familia que está dos renglones
            // arriba. Sin franja, el encabezado de la familia es el de
            // este carrusel y sí hace falta.
            cabecera={conFranja ? null : cabecera}
            bajoCabecera={conFranja ? null : descripcion}
          />
        </div>
      </div>
    </section>
  );
}
