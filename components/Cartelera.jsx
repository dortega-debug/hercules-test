import { storyblokEditable, StoryblokServerComponent } from "@storyblok/react/rsc";
import Acciones from "./Acciones";
import Carril from "./Carril";

const textos = {
  es: { anterior: "Anterior", siguiente: "Siguiente", eventos: "Eventos" },
  en: { anterior: "Previous", siguiente: "Next", eventos: "Events" },
};

// Cartelera de eventos. Dos formas, se elige en Storyblok:
// - cuadrícula (por defecto): dos columnas de fichas, para la agenda.
// - carrusel: se desliza, para los flyers de eventos especiales.
export default function Cartelera({ blok }) {
  const t = textos[blok._idioma] || textos.es;
  const eventos = blok.items?.filter(Boolean) || [];
  if (!eventos.length) return null;

  const fichas = eventos.map((item) => <StoryblokServerComponent blok={item} key={item._uid} />);

  const cabecera = (
    <>
      {blok.title && <h2 className="titulo-2">{blok.title}</h2>}
      {blok.intro && <p className="texto-apoyo max-w-[52ch] text-tenue">{blok.intro}</p>}
    </>
  );

  // Por defecto: dos columnas que se recorren con las flechas, para que la
  // cartelera no alargue la página. La cuadrícula completa queda disponible
  // en Storyblok para una página dedicada a la agenda.
  // Si no hay botones debajo, la pista cierra contra la línea de la
  // siguiente sección: así el divisor entre fichas llega de borde a borde
  // en vez de morirse en el aire.
  const hayAcciones = Boolean((blok.button_label && blok.button_link) || (blok.link_label && blok.link));

  if (blok.display !== "cuadricula") {
    return (
      <section {...storyblokEditable(blok)} className={`seccion ${hayAcciones ? "" : "pb-0!"}`}>
        <Carril
          cabecera={cabecera}
          etiqueta={blok.title || t.eventos}
          anterior={t.anterior}
          siguiente={t.siguiente}
          // Dos eventos a la vista en todos los tamaños, también en celular:
          // mismo diseño que en laptop, solo que más chico.
          anchos="[&>*]:w-1/2 [&>*]:shrink-0 [&>*]:snap-start [&>*+*]:border-l"
        >
          {fichas}
        </Carril>
        {hayAcciones && (
          <div className="contenedor">
            <Acciones blok={blok} className="mt-8" />
          </div>
        )}
      </section>
    );
  }

  return (
    <section {...storyblokEditable(blok)} className="seccion">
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
