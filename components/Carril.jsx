"use client";
import { Children, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

// Pista horizontal: en celular se desliza con el dedo, en laptop también con
// las flechas. No se mueve sola; avanza solo cuando alguien la mueve.
//
// Da la vuelta sin que se note. Antes, al llegar al final, la flecha de
// avanzar regresaba la pista entera hasta el principio: se veía como si
// todo se rebobinara. Ahora la primera tarjeta entra por la derecha, igual
// que cualquier otra, y la vuelta es invisible.
//
// Cómo: no se clona nada. Cuando se llega al tope, la lista se "gira" —la
// primera tarjeta se pasa al final— y en el mismo fotograma se corre el
// scroll lo mismo que se movió el contenido. Visualmente no cambia nada,
// pero ahora sí hay una tarjeta más a la derecha, y hacia ella se anima.
//
// Sin clones no hay tarjetas repetidas: ni para el lector de pantalla, ni
// en el recorrido del tabulador, ni al hacer clic.
export default function Carril({
  cabecera,
  // Texto que va entre el encabezado y la pista —la descripción de la
  // familia, por ejemplo—. Así las flechas comparten renglón con el título
  // en vez de abrirse una banda propia encima de las tarjetas.
  bajoCabecera,
  etiqueta,
  anterior,
  siguiente,
  anchos = "",
  // Aire entre la línea que cierra el encabezado y lo que viene.
  //
  // Depende de qué lleve el carril. Las fichas de cerveza son celdas de una
  // retícula: sus líneas verticales continúan la horizontal de arriba y
  // forman una tabla, así que van pegadas a propósito. Las tarjetas con
  // foto y las fotos sueltas son piezas con su propio marco, y pegadas al
  // ras se leen como si se hubieran caído encima de la línea.
  //
  // Es el mismo hueco que el sitio deja entre cualquier línea y su texto
  // (--espacio-linea), no una medida nueva.
  aire = false,
  children,
}) {
  const pista = useRef(null);
  const [cabenTodos, setCabenTodos] = useState(false);

  // Cuántas tarjetas se han pasado del principio al final
  const [giro, setGiro] = useState(0);
  // Lo que falta por hacer en cuanto el navegador dibuje el nuevo orden
  const pendiente = useRef(null);

  const tarjetas = Children.toArray(children);
  const cuantas = tarjetas.length;
  const enOrden = giro === 0 ? tarjetas : [...tarjetas.slice(giro), ...tarjetas.slice(0, giro)];

  // Si todo cabe en pantalla no hay nada que desplazar: las flechas estorban
  // y se esconden. Se vuelve a mirar al cambiar el tamaño de la ventana.
  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    const medir = () => setCabenTodos(el.scrollWidth <= el.clientWidth + 4);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    for (const hijo of el.children) observador.observe(hijo);
    return () => observador.disconnect();
  }, [children]);

  // Lo que avanza cada flechazo: la distancia de una tarjeta a la
  // siguiente, no el ancho de la tarjeta. No es lo mismo cuando la pista
  // lleva separación entre piezas —las tarjetas con foto sí la llevan—, y
  // midiendo solo el ancho se quedaba corto un poquito en cada paso y la
  // pista se iba desalineando.
  const pasoDe = (el) => {
    const [primera, segunda] = el.children;
    if (primera && segunda) {
      return segunda.getBoundingClientRect().left - primera.getBoundingClientRect().left;
    }
    return primera ? primera.getBoundingClientRect().width : el.clientWidth * 0.8;
  };

  // Ya con el orden nuevo dibujado: primero se coloca el scroll donde estaba
  // visualmente (sin animación, por eso "instant"), y hasta el fotograma
  // siguiente se anima el paso. Si se hicieran juntos, el navegador junta
  // los dos movimientos en uno y se vería el salto.
  useLayoutEffect(() => {
    const trabajo = pendiente.current;
    const el = pista.current;
    if (!trabajo || !el) return;
    pendiente.current = null;

    el.scrollTo({ left: trabajo.desde, behavior: "instant" });
    requestAnimationFrame(() => {
      el.scrollBy({ left: trabajo.direccion * trabajo.paso, behavior: "smooth" });
    });
  }, [giro]);

  const mover = useCallback(
    (direccion) => {
      const el = pista.current;
      if (!el) return;

      const paso = pasoDe(el);
      const fin = el.scrollWidth - el.clientWidth;
      // Un margen de 4 px: el navegador redondea y "el final" rara vez
      // coincide al píxel exacto.
      const margen = 4;
      const alFinal = el.scrollLeft >= fin - margen;
      const alPrincipio = el.scrollLeft <= margen;

      // Camino normal: queda pista por delante, se avanza y ya
      if (!((direccion > 0 && alFinal) || (direccion < 0 && alPrincipio))) {
        el.scrollBy({ left: direccion * paso, behavior: "smooth" });
        return;
      }

      // Hay que dar la vuelta. Con una sola tarjeta no hay a dónde.
      if (cuantas < 2) return;

      pendiente.current = {
        direccion,
        paso,
        // Avanzando, el contenido se recorre una tarjeta a la izquierda, así
        // que el scroll tiene que bajar lo mismo para que se vea igual.
        // Retrocediendo es al revés.
        desde: direccion > 0 ? Math.max(0, fin - paso) : paso,
      };
      setGiro((g) => (g + (direccion > 0 ? 1 : cuantas - 1)) % cuantas);
    },
    [cuantas],
  );

  const flecha = "boton boton-icono size-11 px-0";

  // Las flechas guardan su lugar aunque no se vean.
  //
  // Si cuando caben todas se quitaran del árbol, el renglón del título
  // encogería 27 px al hidratar —de lo que mide un botón a lo que mide su
  // texto—, porque "caben todas" solo se sabe ya en el navegador. En una
  // página con ocho carruseles eso son 234 px menos, y un enlace del menú a
  // una sección de abajo caía detrás de la barra: el navegador salta a la
  // altura buena y, un parpadeo después, la página se encoge bajo él.
  //
  // Reservando el hueco, la página mide lo mismo antes y después.
  const flechas = (
    <div
      className={`flex shrink-0 gap-2 ${cabenTodos ? "invisible" : ""}`}
      {...(cabenTodos && { "aria-hidden": "true", inert: true })}
    >
      <button type="button" aria-label={anterior} onClick={() => mover(-1)} className={flecha} tabIndex={cabenTodos ? -1 : undefined}>←</button>
      <button type="button" aria-label={siguiente} onClick={() => mover(1)} className={flecha} tabIndex={cabenTodos ? -1 : undefined}>→</button>
    </div>
  );

  return (
    <div>
      <div className="contenedor">
        <div className="cabecera">
          <div className="flex flex-1 flex-wrap items-center justify-between gap-x-8 gap-y-3">{cabecera}</div>
          {/* Sin texto debajo, las flechas se quedan en el renglón del
              título. Con texto, bajan al pie de él: ahí quedan pegadas a
              las tarjetas que mueven, y da igual si la descripción crece. */}
          {!bajoCabecera && flechas}
        </div>

        {bajoCabecera && (
          // Retícula propia para la descripción: el texto en las primeras
          // columnas y las flechas al final, alineadas con su última línea.
          //
          // "banda" le pone la línea fina de abajo, la que separa este
          // bloque de las tarjetas y llega de riel a riel como todas las
          // del sitio. Sin ella, las líneas verticales entre tarjetas
          // arrancaban pegadas al último renglón del texto.
          <div className="banda bajo-cabecera grid gap-5 md:grid-cols-12 md:items-end">
            <div className="md:col-span-8 lg:col-span-7">{bajoCabecera}</div>
            <div className="flex justify-end md:col-span-4 lg:col-span-5">{flechas}</div>
          </div>
        )}
      </div>
      <div
        ref={pista}
        role="region"
        aria-label={etiqueta}
        tabIndex={0}
        className={`flex snap-x snap-mandatory overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          aire ? "mt-[var(--espacio-linea)]" : ""
        } ${anchos}`}
      >
        {enOrden}
      </div>
    </div>
  );
}
