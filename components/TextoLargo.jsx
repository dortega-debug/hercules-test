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
  // Alto del texto completo y alto recortado, en píxeles. Hacen falta para
  // que la apertura sea una transición y no un salto: el recorte por
  // renglones (line-clamp) no se puede animar, así que se anima el alto.
  const [altos, setAltos] = useState(null);

  const medir = useCallback(() => {
    const el = parrafo.current;
    if (!el) return;
    const renglon = parseFloat(getComputedStyle(el).lineHeight) || 0;
    const recortado = renglon * renglones;
    const completo = el.scrollHeight;
    setAltos({ recortado, completo });
    // Con el texto ya abierto no hay nada que decidir: el botón se queda.
    if (abierto) return;
    setSobra(completo > recortado + 1);
  }, [abierto, renglones]);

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
        className={`whitespace-pre-line ${className} ${
          altos ? "overflow-hidden transition-[max-height] duration-500 ease-out motion-reduce:transition-none" : ""
        }`}
        style={
          // Antes de medir, el recorte lo hace line-clamp: así el texto sale
          // ya acortado en el primer dibujo, sin un parpadeo en el que se
          // vea entero. Una vez medido se cambia a un alto en píxeles, que
          // sí se puede animar, y el degradado de abajo hace de puntos
          // suspensivos.
          altos
            ? { maxHeight: abierto ? altos.completo : altos.recortado }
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
          className="subraya-texto etiqueta toque relative z-20 mt-2 self-start text-tenue"
        >
          {abierto ? verMenos : verMas}
        </button>
      )}
    </>
  );
}
