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

  // El ancho de una tarjeta, que es lo que avanza cada flechazo
  const pasoDe = (el) => {
    const primera = el.firstElementChild;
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

  const flechas = cabenTodos ? null : (
    <div className="flex shrink-0 gap-2">
      <button type="button" aria-label={anterior} onClick={() => mover(-1)} className={flecha}>←</button>
      <button type="button" aria-label={siguiente} onClick={() => mover(1)} className={flecha}>→</button>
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
            {flechas && <div className="flex justify-end md:col-span-4 lg:col-span-5">{flechas}</div>}
          </div>
        )}
      </div>
      <div
        ref={pista}
        role="region"
        aria-label={etiqueta}
        tabIndex={0}
        className={`flex snap-x snap-mandatory overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${anchos}`}
      >
        {enOrden}
      </div>
    </div>
  );
}
