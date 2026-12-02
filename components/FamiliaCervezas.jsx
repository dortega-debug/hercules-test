import Link from "next/link";
import { storyblokEditable } from "@storyblok/react/rsc";
import { cargarCervezas } from "@/lib/cervezas";
import { anclaFamilia, colorFamilia, nombreFamilia } from "@/lib/familias";
import { enlace, foto } from "@/lib/utilidades";
import CervezasFamilia from "./CervezasFamilia";

const textos = {
  es: {
    estilo: "Estilo", descripcion: "Descripción", vistaRapida: "Vista rápida",
    comprar: "Comprar", cerrar: "Cerrar", verMas: "Ver más",
    anterior: "Anterior", siguiente: "Siguiente",
  },
  en: {
    estilo: "Style", descripcion: "Description", vistaRapida: "Quick view",
    comprar: "Buy", cerrar: "Close", verMas: "See more",
    anterior: "Previous", siguiente: "Next",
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
  const color = colorFamilia(familia);
  const titulo = nombreFamilia(familia, lang, blok.name);
  const ancla = anclaFamilia(blok);

  const lista = await cargarCervezas(lang, familia);
  const cervezas = lista.map(({ slug, content: c }) => ({
    slug,
    nombre: c.name,
    estilo: c.style,
    abv: c.abv,
    descripcion: c.description,
    foto: c.image?.filename ? foto(c.image, 900) : null,
    familia: titulo,
  }));

  const almacen = enlace(blok.link, lang);

  // El encabezado y la descripción se le pasan al carrusel para que las
  // flechas caigan en el mismo renglón que el título, bajo la misma línea.
  // Antes abrían una banda propia encima de las tarjetas, con un contador
  // de cervezas al lado que no le servía a nadie.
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
  const descripcion = blok.text ? (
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
        <CervezasFamilia
          cervezas={cervezas}
          textos={t}
          almacen={almacen}
          cabecera={cabecera}
          bajoCabecera={descripcion}
        />
      </div>
    </section>
  );
}
