import { storyblokEditable, StoryblokServerComponent } from "@storyblok/react/rsc";
import { encuadre, enlace, foto, srcSet } from "@/lib/utilidades";
import Acciones from "./Acciones";
import Carril from "./Carril";
import Flyers from "./Flyers";

import { alineacionDe } from "@/lib/formato";
import { eventosDeCarpeta, eventosDeCartelera } from "@/lib/eventos";
import { enlaceDeLugar } from "@/lib/venues";
const MESES = {
  es: ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"],
  en: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"],
};

const textos = {
  es: {
    anterior: "Anterior",
    siguiente: "Siguiente",
    eventos: "Eventos",
    vacia: "Estamos armando la próxima cartelera. Vuelve en unos días.",
    verMas: "Ver más",
    cerrar: "Cerrar",
    detalle: "Detalle del evento",
    cuando: "Cuándo",
    hora: "Hora",
    lugar: "Lugar",
    deQueVa: "De qué va",
    comprar: "Comprar boletos",
  },
  en: {
    anterior: "Previous",
    siguiente: "Next",
    eventos: "Events",
    vacia: "We're putting the next listings together. Check back in a few days.",
    verMas: "See more",
    cerrar: "Close",
    detalle: "Event details",
    cuando: "When",
    hora: "Time",
    lugar: "Where",
    deQueVa: "About",
    comprar: "Buy tickets",
  },
};

// Cartelera de eventos. Dos formas, se elige en Storyblok:
// - cuadrícula (por defecto): dos columnas de fichas, para la agenda.
// - carrusel: se desliza, para los flyers de eventos especiales.
export default async function Cartelera({ blok }) {
  // El menú puede llevar directo a esta sección: /pagina#ancla.
  // Si está vacía, no se pone id y no pasa nada.
  const ancla = blok.anchor?.trim() || undefined;
  const t = textos[blok._idioma] || textos.es;
  const propios = blok.items?.filter(Boolean) || [];

  // Con "fuente" en Cartelera, este bloque no usa sus propios eventos: lee
  // los de la página Cartelera, ya ordenados y sin los que ya pasaron. Si
  // esa página no contesta o está vacía, se queda con los suyos, para que
  // la portada nunca se vea rota por depender de otra página.
  const limite = Number(blok.limite) || 0;
  const traidos =
    blok.fuente === "carpeta"
      ? await eventosDeCarpeta(blok._idioma, { limite })
      : blok.fuente === "cartelera"
        ? await eventosDeCartelera(blok._idioma, { limite })
        : null;

  const crudos = traidos?.length ? traidos : propios;

  // El lugar de cada evento se resuelve aquí, del lado del servidor,
  // porque la ventana emergente es de cliente y no puede ir a Storyblok a
  // preguntar. El que no corresponda a un venue se queda sin enlace.
  const eventos = await Promise.all(
    crudos.map(async (ev) => ({
      ...ev,
      placeHref: await enlaceDeLugar(ev.place, blok._idioma),
    })),
  );

  const fichas = eventos.map((item) => <StoryblokServerComponent blok={item} key={item._uid} />);

  const cabecera = (
    <>
      {blok.title && <h2 className="titulo-2">{blok.title}</h2>}
      {blok.intro && <p className={`texto-apoyo max-w-[52ch] text-tenue ${alineacionDe(blok.align)}`}>{blok.intro}</p>}
    </>
  );

  // Semana sin eventos.
  //
  // Antes la sección entera desaparecía, y una página de Cartelera con un
  // hueco donde debían ir los conciertos parece rota, no vacía. Se queda el
  // título y una línea que dice qué pasa. Si el bloque ni siquiera tiene
  // título no hay nada que enseñar, y entonces sí se quita.
  if (!eventos.length) {
    if (!blok.title) return null;
    return (
      <section {...storyblokEditable(blok)} id={ancla} className="seccion">
        <div className="contenedor">
          <div className="cabecera">{cabecera}</div>
          <p className="bajo-cabecera max-w-[48ch] text-tenue">{t.vacia}</p>
          <Acciones blok={blok} className="mt-8" />
        </div>
      </section>
    );
  }

  // Por defecto: dos columnas que se recorren con las flechas, para que la
  // cartelera no alargue la página. La cuadrícula completa queda disponible
  // en Storyblok para una página dedicada a la agenda.
  // Si no hay botones debajo, la pista cierra contra la línea de la
  // siguiente sección: así el divisor entre fichas llega de borde a borde
  // en vez de morirse en el aire.
  const hayAcciones = Boolean((blok.button_label && blok.button_link) || (blok.link_label && blok.link));

  // Cuántas caben por renglón, según cuántas haya. Con cuatro o más se
  // usan cuartos y lo que sobra se recorre; con menos, se reparten el
  // ancho completo para que la fila cierre sin huecos.
  // Cuántos caben por renglón. Con cuatro o más se usan cuartos y lo que
  // sobra se recorre.
  //
  // Con menos NO se reparten el ancho completo: dos carteles a media
  // página son dos fotos de novecientos píxeles, enormes y fuera de
  // escala con el resto del sitio. Se quedan del tamaño de siempre y a su
  // derecha queda aire, sin la línea que cierra, que era lo que hacía
  // parecer que faltaba algo por cargar.
  // Los carteles miden siempre lo mismo: un cuarto del ancho en laptop,
  // que es la proporción del diseño. Antes se repartían el renglón entre
  // los que hubiera, y con dos eventos salían dos fotos de novecientos
  // píxeles, enormes y fuera de escala con el resto del sitio.
  //
  // Si no llenan la fila queda aire a la derecha, y está bien: lo que se
  // veía roto no era el hueco, era la línea que lo cerraba como si fuera
  // una celda vacía esperando contenido. Esa solo se pinta con la fila
  // completa.
  const reparto = "md:[&>*]:w-1/3 lg:[&>*]:w-1/4";

  // Flyers: el cartel manda y el detalle se abre encima.
  //
  // Los datos se preparan aquí, en el servidor, y la pieza de abajo solo
  // pinta: así las fotos salen ya con sus medidas y el navegador no tiene
  // que resolver nada antes de enseñar la primera.
  if (blok.display === "flyers") {
    const paraFlyers = eventos.map((ev, i) => {
      const trozos = typeof ev.date === "string" ? ev.date.slice(0, 10).split("-") : null;
      const href = enlace(ev.link, blok._idioma);
      return {
        // La posición va pegada al identificador como red: si dos fichas
        // llegaran con el mismo —pasó al traerlas de la carpeta—, React
        // pinta una dos veces y se come la otra. Con la posición dentro,
        // cada clave es distinta pase lo que pase.
        key: `${ev._uid || "ev"}-${i}`,
        dia: trozos?.[2],
        mes: trozos ? MESES[blok._idioma]?.[Number(trozos[1]) - 1] : null,
        cuando: trozos ? `${trozos[2]} ${MESES[blok._idioma]?.[Number(trozos[1]) - 1] || ""}`.trim() : null,
        diaSemana: ev.day?.trim() || null,
        title: ev.title,
        place: ev.place,
        // El enlace al venue, resuelto arriba. Sin esta línea se perdía al
        // armar el objeto que recibe la ventana.
        placeHref: ev.placeHref,
        time: ev.time,
        text: ev.text,
        href,
        fuera: Boolean(href?.startsWith("http")),
        linkLabel: ev.link_label,
        foto: ev.image?.filename
          ? {
              src: foto(ev.image, 900),
              srcSet: srcSet(ev.image, [400, 800, 1200]),
              alt: ev.image.alt || ev.title || "",
              estilo: { objectPosition: encuadre(ev.image) },
            }
          : null,
      };
    });

    return (
      <section {...storyblokEditable(blok)} id={ancla} className={`seccion ${hayAcciones ? "" : "pb-0!"}`}>
        <Flyers
          eventos={paraFlyers}
          t={t}
          cabecera={cabecera}
          etiqueta={blok.title || t.eventos}
          ratio={blok.ratio}
        />
        {hayAcciones && (
          <div className="contenedor">
            <Acciones blok={blok} className="mt-8" />
          </div>
        )}
      </section>
    );
  }

  if (blok.display !== "cuadricula") {
    return (
      <section {...storyblokEditable(blok)} id={ancla} className={`seccion ${hayAcciones ? "" : "pb-0!"}`}>
        <Carril
          cabecera={cabecera}
          etiqueta={blok.title || t.eventos}
          anterior={t.anterior}
          siguiente={t.siguiente}
          // Dos eventos a la vista en todos los tamaños, también en celular:
          // mismo diseño que en laptop, solo que más chico.
          //
          // Las fichas se reparten el renglón entre las que haya. Con tres
          // en una retícula de cuatro quedaba una celda vacía a la derecha,
          // con su borde, como si faltara algo por cargar.
          anchos={`[&>*]:w-1/2 [&>*]:shrink-0 [&>*]:snap-start ${reparto} [&>*+*]:border-l ${
            eventos.length >= 4 ? "[&>*:last-child]:border-r" : ""
          }`}
        >
          {fichas}
        </Carril>
        {hayAcciones && (
          <div className="contenedor">
            {/* La línea que cierra la banda de fichas.
                Sin botones debajo, los divisores verticales entre eventos
                terminaban contra la línea de la siguiente sección. Con
                botones, se morían en el aire a media página. Esta línea les
                pone piso, y el botón queda debajo de ella. */}
            <div aria-hidden="true" className="a-rieles border-t border-linea" />
            <Acciones blok={blok} className="mt-8" />
          </div>
        )}
      </section>
    );
  }

  return (
    <section {...storyblokEditable(blok)} id={ancla} className="seccion">
      <div className="contenedor">
        {(blok.title || blok.intro) && <div className="cabecera">{cabecera}</div>}
        {/* Dos columnas: en celular una debajo de otra, de tableta en
            adelante dos y dos. Las líneas separan filas y columnas. */}
        <div role="list" className="bajo-cabecera a-rieles grid [&>*+*]:border-t sm:grid-cols-2 sm:[&>*+*]:border-t-0 sm:[&>*:nth-child(n+3)]:border-t sm:[&>*:nth-child(even)]:border-l">
          {fichas}
        </div>
        <Acciones blok={blok} className="mt-8" />
      </div>
    </section>
  );
}
