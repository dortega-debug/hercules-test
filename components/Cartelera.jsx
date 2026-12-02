import { storyblokEditable, StoryblokServerComponent } from "@storyblok/react/rsc";
import Acciones from "./Acciones";
import Carril from "./Carril";

const textos = {
  es: {
    anterior: "Anterior",
    siguiente: "Siguiente",
    eventos: "Eventos",
    vacia: "Estamos armando la próxima cartelera. Vuelve en unos días.",
  },
  en: {
    anterior: "Previous",
    siguiente: "Next",
    eventos: "Events",
    vacia: "We're putting the next listings together. Check back in a few days.",
  },
};

// Cartelera de eventos. Dos formas, se elige en Storyblok:
// - cuadrícula (por defecto): dos columnas de fichas, para la agenda.
// - carrusel: se desliza, para los flyers de eventos especiales.
export default function Cartelera({ blok }) {
  // El menú puede llevar directo a esta sección: /pagina#ancla.
  // Si está vacía, no se pone id y no pasa nada.
  const ancla = blok.anchor?.trim() || undefined;
  const t = textos[blok._idioma] || textos.es;
  const eventos = blok.items?.filter(Boolean) || [];

  const fichas = eventos.map((item) => <StoryblokServerComponent blok={item} key={item._uid} />);

  const cabecera = (
    <>
      {blok.title && <h2 className="titulo-2">{blok.title}</h2>}
      {blok.intro && <p className="texto-apoyo max-w-[52ch] text-tenue">{blok.intro}</p>}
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
          // La última ficha lleva línea a su derecha. Con tres eventos en
          // una retícula de cuatro, la banda se quedaba abierta del lado
          // derecho y el último evento parecía flotar.
          anchos="[&>*]:w-1/2 [&>*]:shrink-0 [&>*]:snap-start md:[&>*]:w-1/3 lg:[&>*]:w-1/4 [&>*+*]:border-l [&>*:last-child]:border-r"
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
