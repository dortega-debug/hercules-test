import { alineacionDe } from "@/lib/formato";
import {
  storyblokEditable,
  StoryblokServerComponent,
} from "@storyblok/react/rsc";
import Acciones from "./Acciones";
import Carril from "./Carril";

const textos = {
  es: { anterior: "Anterior", siguiente: "Siguiente", tarjetas: "Tarjetas" },
  en: { anterior: "Previous", siguiente: "Next", tarjetas: "Cards" },
};

// Un carrete de tarjetas con foto e información al pie.
//
// Sirve para dos cosas distintas con el mismo componente: contar algo
// alrededor de una familia de cerveza (el proceso, los ingredientes, la
// temporada) y presentar las otras bebidas fermentadas. Es el mismo
// carrusel de siempre, así que se recorre con las flechas y con el dedo
// igual que todo lo demás del sitio.
//
// Las tarjetas se miden entre ellas: todas quedan del alto de la más
// alta, así que la banda de abajo cae pareja aunque un texto sea más
// largo que otro.
export default function Tarjetas({ blok }) {
  const lang = blok._idioma || "es";
  const t = textos[lang] || textos.es;
  const ancla = blok.anchor?.trim() || undefined;
  const tarjetas = (blok.items || []).filter(Boolean);

  if (!tarjetas.length && !blok.title) return null;

  // Se mira con trim: un campo que marketing dejó con un espacio o un salto
  // de línea no es texto, pero sí es "verdadero" para JavaScript. Sin esto,
  // Carril creía que había descripción, bajaba las flechas a su propio
  // renglón y abría una banda vacía entre el título y las tarjetas.
  const textoDebajo = blok.text?.trim() ? (
    <p className="max-w-[68ch] whitespace-pre-line">{blok.text}</p>
  ) : null;

  const cabecera = (
    <>
      {blok.title && <h2 className="titulo-2">{blok.title}</h2>}
      {blok.intro && (
        <p className={`texto-apoyo max-w-[52ch] text-tenue ${alineacionDe(blok.align)}`}>{blok.intro}</p>
      )}
    </>
  );

  // Sin tarjetas todavía, se queda el encabezado: un hueco donde debía
  // haber contenido parece un sitio roto, un título solo no.
  if (!tarjetas.length) {
    return (
      <section {...storyblokEditable(blok)} id={ancla} className="seccion">
        <div className="contenedor">
          <div className="cabecera">{cabecera}</div>
          <Acciones blok={blok} className="mt-8" />
        </div>
      </section>
    );
  }

  return (
    <section {...storyblokEditable(blok)} id={ancla} className="seccion">
      <Carril
        cabecera={cabecera}
        bajoCabecera={textoDebajo}
        etiqueta={blok.title || t.tarjetas}
        anterior={t.anterior}
        siguiente={t.siguiente}
        // Una y pico en celular —que se asome la siguiente e invite a
        // recorrer—, dos en tableta y tres en laptop. La tarjeta es alta,
        // así que más de tres las deja demasiado angostas para la foto.
        // El scroll-pl acompaña al px: sin él, al saltar de tarjeta el
        // imán la pega a la orilla de la pantalla y se come el margen.
        aire
        anchos="gap-4 px-5 scroll-pl-5 [&>*]:w-[78%] [&>*]:shrink-0 [&>*]:snap-start sm:gap-5 sm:px-8 sm:scroll-pl-8 sm:[&>*]:w-[46%] lg:px-12 lg:scroll-pl-12 lg:[&>*]:w-[31%]"
      >
        {tarjetas.map((item) => (
          <StoryblokServerComponent blok={item} key={item._uid} />
        ))}
      </Carril>

      {(blok.button_label || blok.link_label) && (
        <div className="contenedor">
          <Acciones blok={blok} className="mt-10" />
        </div>
      )}
    </section>
  );
}
