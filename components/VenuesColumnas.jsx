import { storyblokEditable } from "@storyblok/react/rsc";
import VenueSection from "./VenueSection";

// Dos o tres venues uno al lado del otro.
//
// Para qué sirve: no todos los lugares dan para media página cada uno. Los
// espacios chicos —una barra, un salón— se cuentan en dos líneas, y puestos
// a lo ancho dejaban más aire que contenido. Emparejados se leen mejor y, de
// paso, la página cambia de ritmo otra vez.
//
// Cada venue de adentro es el MISMO bloque de siempre, con su ancla, su
// color, su logo y sus datos. Lo único que cambia es que va angosto y con
// todo apilado: banner, foto y cuadro, uno bajo otro.
//
// En celular siempre es una sola columna, así que da igual cuántas se hayan
// pedido: se leen una tras otra, cada una completa.
//
// El aire entre columnas y el relleno de la sección los pone este bloque, no
// los venues: así las dos columnas arrancan y terminan parejas aunque un
// nombre ocupe dos renglones y el otro uno.
export default function VenuesColumnas({ blok }) {
  const lang = blok._idioma || "es";
  const venues = (blok.items || []).filter((v) => v?.component === "venue_section");
  if (!venues.length) return null;

  const columnas = blok.columns === "3" ? 3 : 2;

  return (
    <section {...storyblokEditable(blok)} id={blok.anchor?.trim() || undefined} className="seccion">
      <div className="contenedor">
        {blok.title && (
          <div className="cabecera">
            <h2 className="titulo-2">{blok.title}</h2>
            {blok.intro && (
              <p className="texto-apoyo max-w-[46ch] text-tenue">{blok.intro}</p>
            )}
          </div>
        )}

        {/* Siete renglones: banner, bajada, foto, logo, texto, datos y
            botones. Cada venue los abarca todos, así que las piezas de una
            columna caen a la misma altura que las de la de al lado.

            Sin separación entre renglones a propósito: el aire lo ponen los
            márgenes de cada pieza, que son los mismos en todas las columnas.
            De tableta para abajo esto no corre y cada venue se apila como
            cualquier bloque. */}
        <div
          className={`${blok.title ? "bajo-cabecera" : ""} grid gap-10 md:grid-rows-[auto_auto_auto_auto_auto_auto_auto] md:gap-x-8 md:gap-y-0 lg:gap-x-10 ${
            columnas === 3 ? "md:grid-cols-3" : "md:grid-cols-2"
          }`}
        >
          {venues.map((v, i) => (
            // El idioma se hereda a mano: este bloque los dibuja él mismo,
            // sin pasar por el resolvedor de Storyblok, que es quien suele
            // repartirlo.
            <VenueSection key={v._uid} blok={{ ...v, _idioma: lang }} columna desfase={i * 700} />
          ))}
        </div>
      </div>
    </section>
  );
}
