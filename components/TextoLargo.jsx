"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Un texto que se recorta y se abre con "Ver más".
//
// Para los pies de las tarjetas con foto: en una fila de tres, un pie de
// ocho renglones estira la tarjeta y, como todas se emparejan al alto de la
// más alta, estira la fila entera. Recortado, la fila se queda compacta y
// quien quiera leerlo lo abre.
//
// El botón solo aparece si de verdad sobra texto, y eso no se puede saber
// desde el servidor: depende de cuánto mida la tarjeta, que cambia con el
// ancho de la ventana. Así que se mide ya dibujado, y se vuelve a medir
// cuando la tarjeta cambia de tamaño.
//
// Si el navegador no ejecuta nada —o mientras llega el JavaScript— el texto
// sale recortado pero COMPLETO en el HTML: los buscadores y los lectores de
// pantalla lo leen entero, solo está visualmente acortado.
export default function TextoLargo({ children, renglones = 4, verMas, verMenos, className = "" }) {
  const parrafo = useRef(null);
  const [sobra, setSobra] = useState(false);
  const [abierto, setAbierto] = useState(false);

  const medir = useCallback(() => {
    const el = parrafo.current;
    if (!el) return;
    // Con el texto ya abierto no hay nada que medir: el botón se queda.
    if (abierto) return;
    setSobra(el.scrollHeight > el.clientHeight + 1);
  }, [abierto]);

  useEffect(() => {
    medir();
    const el = parrafo.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ojo = new ResizeObserver(medir);
    ojo.observe(el);
    return () => ojo.disconnect();
  }, [medir]);

  return (
    <>
      <p
        ref={parrafo}
        className={`whitespace-pre-line ${className}`}
        style={
          abierto
            ? undefined
            : {
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: renglones,
                overflow: "hidden",
              }
        }
      >
        {children}
      </p>

      {sobra && (
        <button
          type="button"
          onClick={(e) => {
            // Este botón a veces vive dentro del enlace de una tarjeta. Sin
            // esto, picarlo abría la página de la tarjeta en vez de desplegar
            // el texto. preventDefault corta la navegación del enlace de
            // arriba y stopPropagation evita que nadie más lo escuche.
            e.preventDefault();
            e.stopPropagation();
            setAbierto((x) => !x);
          }}
          aria-expanded={abierto}
          className="subraya etiqueta toque relative z-20 mt-2 self-start text-tenue"
        >
          {abierto ? verMenos : verMas}
        </button>
      )}
    </>
  );
}
