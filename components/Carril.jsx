"use client";
import { Children, cloneElement, useEffect, useMemo, useRef } from "react";

// Pista horizontal con scroll: en celular se desliza con el dedo, en laptop
// también con las flechas.
//
// Con "bucle" el carrusel no se detiene ni rebobina: la lista se dibuja dos
// veces y la pista avanza sola, poquito a poquito, cada cuadro de animación.
// Al llegar a la mitad (donde empieza la copia) se devuelve esa mitad de
// golpe, sin animación. Como lo que se ve en ese instante es idéntico, el
// salto es invisible y parece que gira sin fin.
//
// Se detiene mientras alguien lo está usando (cursor encima, dedo sobre la
// pista o teclado dentro) y sigue al soltarlo. Si el sistema pide menos
// movimiento, no avanza solo.
export default function Carril({
  cabecera,
  etiqueta,
  anterior,
  siguiente,
  auto = false,
  bucle = false,
  anchos = "",
  children,
}) {
  const pista = useRef(null);
  const quieto = useRef(false);

  // Para el bucle se dibuja la lista dos veces. La copia es decorativa: se
  // esconde de los lectores de pantalla para no leer todo dos veces.
  const hijos = useMemo(() => {
    const originales = Children.toArray(children);
    if (!bucle || originales.length === 0) return originales;
    const copia = originales.map((hijo, i) =>
      cloneElement(hijo, { key: `copia-${i}`, "aria-hidden": "true", tabIndex: -1 }),
    );
    return [...originales, ...copia];
  }, [children, bucle]);

  const paso = (el) => {
    const primera = el.firstElementChild;
    return primera ? primera.getBoundingClientRect().width : el.clientWidth * 0.8;
  };

  const mover = (direccion) => {
    const el = pista.current;
    if (el) el.scrollBy({ left: direccion * paso(el), behavior: "smooth" });
  };

  // Pausa mientras se está usando el carrusel
  useEffect(() => {
    const el = pista.current;
    if (!auto || !el) return;
    const pausar = () => { quieto.current = true; };
    const seguir = () => { quieto.current = false; };
    const eventos = [
      ["pointerenter", pausar],
      ["pointerdown", pausar],
      ["focusin", pausar],
      ["pointerleave", seguir],
      ["pointerup", seguir],
      ["focusout", seguir],
      ["touchend", seguir],
    ];
    for (const [nombre, fn] of eventos) el.addEventListener(nombre, fn);
    return () => {
      for (const [nombre, fn] of eventos) el.removeEventListener(nombre, fn);
    };
  }, [auto]);

  // Avance continuo (bucle) o por pasos (sin bucle)
  useEffect(() => {
    const el = pista.current;
    if (!auto || !el) return;
    const menosMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (menosMovimiento.matches) return;

    if (!bucle) {
      const id = setInterval(() => {
        if (quieto.current || document.hidden) return;
        const fin = el.scrollWidth - el.clientWidth - 8;
        if (el.scrollLeft >= fin) el.scrollTo({ left: 0, behavior: "smooth" });
        else el.scrollBy({ left: paso(el), behavior: "smooth" });
      }, 5000);
      return () => clearInterval(id);
    }

    // Bucle continuo: ~22 px por segundo, suficiente para que se note que
    // se mueve sin que estorbe para leer.
    //
    // La posición se lleva aparte, con decimales: el navegador redondea
    // scrollLeft a números enteros, así que si se leyera de vuelta cada
    // cuadro el avance (menos de 1 px) se perdería y el carrusel nunca
    // arrancaría.
    const velocidad = 22;
    let posicion = el.scrollLeft;
    let anterior = null;
    let cuadro = 0;

    const avanzar = (ahora) => {
      cuadro = requestAnimationFrame(avanzar);
      if (anterior === null) anterior = ahora;
      const segundos = Math.min((ahora - anterior) / 1000, 0.1);
      anterior = ahora;
      if (quieto.current || document.hidden) return;
      const mitad = el.scrollWidth / 2;
      if (mitad < 1) return;
      posicion += velocidad * segundos;
      if (posicion >= mitad) posicion -= mitad;
      el.scrollLeft = posicion;
    };
    cuadro = requestAnimationFrame(avanzar);

    // Si el visitante arrastra, se toma esa posición como la buena y, si se
    // pasó de la copia, se reacomoda sin que se note.
    const alDesplazar = () => {
      if (!quieto.current) return;
      const mitad = el.scrollWidth / 2;
      if (mitad < 1) return;
      if (el.scrollLeft >= mitad) el.scrollLeft -= mitad;
      else if (el.scrollLeft < 0) el.scrollLeft += mitad;
      posicion = el.scrollLeft;
    };
    el.addEventListener("scroll", alDesplazar, { passive: true });

    return () => {
      cancelAnimationFrame(cuadro);
      el.removeEventListener("scroll", alDesplazar);
    };
  }, [auto, bucle, hijos.length]);

  const flecha = "boton boton-icono size-11 px-0";

  return (
    <div>
      <div className="contenedor">
        <div className="cabecera">
          <div className="flex flex-1 flex-wrap items-center justify-between gap-x-8 gap-y-3">{cabecera}</div>
          <div className="flex shrink-0 gap-2">
            <button type="button" aria-label={anterior} onClick={() => mover(-1)} className={flecha}>←</button>
            <button type="button" aria-label={siguiente} onClick={() => mover(1)} className={flecha}>→</button>
          </div>
        </div>
      </div>
      <div
        ref={pista}
        role="region"
        aria-label={etiqueta}
        tabIndex={0}
        // Con bucle no se usa el "snap": frenaría el avance continuo.
        className={`flex overflow-x-auto ${bucle ? "" : "snap-x snap-mandatory"} ${anchos}`}
      >
        {hijos}
      </div>
    </div>
  );
}
