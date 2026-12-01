"use client";
import { useEffect, useRef, useState } from "react";

// Pista horizontal: en celular se desliza con el dedo, en laptop también con
// las flechas. No se mueve sola; avanza solo cuando alguien la mueve.
//
// Las flechas dan la vuelta: al llegar al último, la de avanzar regresa al
// primero, y en el primero la de retroceder lleva al último. Así nunca se
// quedan "muertas" al llegar al tope.
export default function Carril({ cabecera, etiqueta, anterior, siguiente, anchos = "", children }) {
  const pista = useRef(null);
  const [cabenTodos, setCabenTodos] = useState(false);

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

  const mover = (direccion) => {
    const el = pista.current;
    if (!el) return;

    const primera = el.firstElementChild;
    const paso = primera ? primera.getBoundingClientRect().width : el.clientWidth * 0.8;
    const fin = el.scrollWidth - el.clientWidth;
    // Un margen de 4 px: el navegador redondea y "el final" rara vez
    // coincide al píxel exacto.
    const margen = 4;

    if (direccion > 0 && el.scrollLeft >= fin - margen) {
      el.scrollTo({ left: 0, behavior: "smooth" }); // del último al primero
      return;
    }
    if (direccion < 0 && el.scrollLeft <= margen) {
      el.scrollTo({ left: fin, behavior: "smooth" }); // del primero al último
      return;
    }
    el.scrollBy({ left: direccion * paso, behavior: "smooth" });
  };

  const flecha = "boton boton-icono size-11 px-0";

  return (
    <div>
      <div className="contenedor">
        <div className="cabecera">
          <div className="flex flex-1 flex-wrap items-center justify-between gap-x-8 gap-y-3">{cabecera}</div>
          {!cabenTodos && (
            <div className="flex shrink-0 gap-2">
              <button type="button" aria-label={anterior} onClick={() => mover(-1)} className={flecha}>←</button>
              <button type="button" aria-label={siguiente} onClick={() => mover(1)} className={flecha}>→</button>
            </div>
          )}
        </div>
      </div>
      <div
        ref={pista}
        role="region"
        aria-label={etiqueta}
        tabIndex={0}
        className={`flex snap-x snap-mandatory overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${anchos}`}
      >
        {children}
      </div>
    </div>
  );
}
