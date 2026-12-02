"use client";
import { useEffect, useState } from "react";

// Botón para volver arriba.
//
// Venues tiene ocho secciones y Cervecería cinco familias: en celular eso
// son varias pantallas de recorrido, y el menú se queda hasta arriba. Sin
// esto, la única salida es raspar el dedo hacia atrás media página.
//
// Solo se asoma cuando ya hay camino andado —pasada una pantalla y media—
// y desaparece al volver al principio, para no estorbar en páginas cortas.
export default function VolverArriba({ texto }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const mirar = () => setVisible(window.scrollY > window.innerHeight * 1.5);
    mirar();
    window.addEventListener("scroll", mirar, { passive: true });
    return () => window.removeEventListener("scroll", mirar);
  }, []);

  const subir = () => {
    // Si el visitante pidió menos movimiento en su sistema, se sube de
    // golpe en vez de animar media página
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" });
  };

  return (
    <button
      type="button"
      onClick={subir}
      aria-label={texto}
      title={texto}
      // Cuando no toca, se esconde sin sacarlo del recorrido del tabulador
      // de golpe: baja y se apaga, y con inert deja de ser alcanzable.
      inert={!visible}
      className={`boton boton-icono fixed bottom-5 right-5 z-40 size-11 px-0 shadow-[0_8px_24px_rgb(26_26_24/0.18)] transition-[opacity,transform] duration-300 ease-out print:hidden md:bottom-8 md:right-8 ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <span aria-hidden="true">↑</span>
    </button>
  );
}
