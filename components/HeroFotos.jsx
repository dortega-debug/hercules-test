"use client";
import { useEffect, useRef, useState } from "react";

// Fotos que se van fundiendo una en otra. Con una sola, queda fija; con
// varias, cambian solas: 3.5 s en la portada, 3 s en las galerías de las
// páginas internas, que son más chicas y se recorren más rápido.
//
// Lo usa la portada a pantalla completa y también la galería de Cervecería
// y Venues dentro de su marco. Es el mismo motor en los dos casos —misma
// duración, mismo fundido, mismos puntos— y eso es a propósito: si algún
// día cambia el ritmo, cambia en todo el sitio de una sola vez. Lo único
// que cambia entre uno y otro es dónde caen los puntos y qué tan grande se
// le pide la foto al servidor.
//
// No hay botón de pausa: la portada se detiene sola mientras alguien está
// interactuando con ella (el cursor encima, el dedo sobre la foto o el
// teclado en los puntos) y vuelve a andar al soltarla. Los puntos sirven
// para saltar a una foto.
export default function HeroFotos({
  fotos,
  t,
  sizes = "100vw",
  marco = false,
  espera = 3500,
  // Milisegundos de retraso antes del primer cambio. Sirve cuando hay dos
  // galerías a la vista —los venues en columnas—: sin esto cambian las dos
  // en el mismo instante y se leen como una sola pieza en vez de como dos
  // lugares distintos. Después del primer cambio el ritmo es el de siempre.
  desfase = 0,
  // El bloque de texto de la portada. Va aquí dentro, y no en Hero, porque
  // el pie cambia con la foto y para eso tiene que saber cuál se está
  // viendo. El h1 sigue saliendo en el HTML inicial —los componentes de
  // cliente también se pintan en el servidor— así que Google lo lee igual.
  texto = null,
}) {
  const [actual, setActual] = useState(0);
  const [enUso, setEnUso] = useState(false);
  const [arrancado, setArrancado] = useState(desfase === 0);
  const varias = fotos.length > 1;
  const ancla = useRef(null);

  useEffect(() => {
    if (arrancado) return;
    const id = setTimeout(() => setArrancado(true), desfase);
    return () => clearTimeout(id);
  }, [arrancado, desfase]);

  // Cambio automático. Se reinicia cada vez que cambia la foto, así que
  // después de deslizar o de tocar un punto vuelve a esperar completo.
  useEffect(() => {
    if (!varias || enUso || !arrancado) return;
    const id = setTimeout(() => setActual((x) => (x + 1) % fotos.length), espera);
    return () => clearTimeout(id);
  }, [actual, varias, enUso, arrancado, fotos.length, espera]);

  // Se detiene mientras la portada está "en uso": cursor encima, dedo sobre
  // la foto o foco del teclado dentro. Al salir, sigue sola.
  useEffect(() => {
    const zona = ancla.current?.parentElement;
    if (!zona || !varias) return;
    const entra = () => setEnUso(true);
    const sale = () => setEnUso(false);
    const eventos = [
      ["pointerenter", entra],
      ["pointerleave", sale],
      ["focusin", entra],
      ["focusout", sale],
      ["touchstart", entra],
      ["touchend", sale],
      ["touchcancel", sale],
    ];
    for (const [nombre, fn] of eventos) zona.addEventListener(nombre, fn, { passive: true });
    return () => {
      for (const [nombre, fn] of eventos) zona.removeEventListener(nombre, fn);
    };
  }, [varias]);

  // Deslizar con el dedo sobre la portada: a la izquierda la siguiente foto,
  // a la derecha la anterior. El scroll vertical de la página sigue normal.
  useEffect(() => {
    const zona = ancla.current?.parentElement;
    if (!zona || !varias) return;
    let x0 = null;
    let y0 = null;
    const alTocar = (e) => {
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
    };
    const alSoltar = (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      const dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        setActual((a) => (a + (dx < 0 ? 1 : -1) + fotos.length) % fotos.length);
      }
    };
    zona.addEventListener("touchstart", alTocar, { passive: true });
    zona.addEventListener("touchend", alSoltar, { passive: true });
    return () => {
      zona.removeEventListener("touchstart", alTocar);
      zona.removeEventListener("touchend", alSoltar);
    };
  }, [varias, fotos.length]);

  // El titular y el pie de la foto que se está viendo. La que no traiga
  // los suyos cae en los generales del bloque, que es como se veía antes.
  const titulo = (texto && (fotos[actual]?.titulo || texto.titulo)) || "";
  const leyenda = (texto && (fotos[actual]?.leyenda || texto.porDefecto)) || "";

  return (
    <>
      <span ref={ancla} hidden />
      {fotos.map((f, k) => (
        <picture key={f.src} className="contents">
          {f.srcSetMovil && <source media="(max-width: 767px)" srcSet={f.srcSetMovil} sizes={sizes} />}
          <img
            src={f.src}
            srcSet={f.srcSet}
            sizes={sizes}
            alt={k === actual ? f.alt : ""}
            aria-hidden={k !== actual}
            fetchPriority={k === 0 ? "high" : "low"}
            loading="eager"
            style={f.estilo}
            className={`absolute inset-0 h-full w-full object-cover [object-position:var(--pos-movil)] transition-opacity duration-[1200ms] ease-in-out md:[object-position:var(--pos)] ${
              k === actual ? "opacity-100" : "opacity-0"
            }`}
          />
        </picture>
      ))}

      {texto && (
        // pointer-events-none para que el dedo siga pasando a la foto de
        // abajo: si no, el texto se come el deslizamiento.
        <div className="contenedor pointer-events-none relative z-10 flex h-full flex-col justify-end pb-16 md:pb-20">
          {/* La "key" hace que React cambie el elemento al cambiar de
              foto, y con eso la animación de entrada se vuelve a lanzar.
              El titular de la primera foto sale ya en el HTML inicial, así
              que los buscadores lo leen igual. */}
          <h1 key={titulo} className="titulo-1 entra-suave max-w-[16ch]">
            {titulo}
          </h1>
          {leyenda && (
            // La "key" hace que React cambie el párrafo al cambiar de foto,
            // y con eso la animación de entrada se vuelve a disparar.
            <p key={leyenda} className="entra-suave mt-3 max-w-[46ch] text-lg font-light">
              {leyenda}
            </p>
          )}
        </div>
      )}

      {varias && (
        <div className={`absolute inset-x-0 z-10 ${marco ? "bottom-3 md:bottom-4" : "bottom-5 md:bottom-8"}`}>
          {/* Puntos: discretos, sin barra de progreso ni botón de pausa */}
          <div
            className={`flex items-center justify-end gap-2 ${marco ? "px-3 md:px-4" : "contenedor"}`}
          >
            {fotos.map((f, k) => (
              <button
                key={f.src}
                type="button"
                aria-label={`${t.foto} ${k + 1}`}
                aria-current={k === actual ? "true" : undefined}
                onClick={() => setActual(k)}
                className="group/punto flex size-6 items-center justify-center"
              >
                <span
                  className={`block size-2 rounded-full bg-crema transition-opacity duration-500 ${
                    k === actual ? "opacity-100" : "opacity-40 group-hover/punto:opacity-75"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
