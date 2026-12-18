"use client";

import { useEffect, useRef } from "react";

// La ventana que se abre encima de la página: la vista rápida de una cerveza,
// la ficha completa de un evento, lo que venga.
//
// Está aquí y no copiada en cada sitio porque son muchos detalles pequeños
// que no se ven hasta que faltan:
//
//   · Es un <dialog> de verdad, así que el navegador se encarga del foco
//     atrapado dentro, de la tecla Escape y de dejar inerte lo de atrás.
//   · La página de atrás se queda quieta mientras está abierta. Sin esto, en
//     el teléfono se desliza el fondo y al cerrar apareces en otro lado.
//   · Se cierra al picar el velo —pero solo el velo: un clic que empieza
//     dentro y termina fuera (al seleccionar texto, al arrastrar) no cuenta,
//     que si no se cierra sola a media lectura.
//   · El contenido solo se monta cuando está abierta, para que ni las fotos
//     ni los carruseles de adentro carguen hasta que hagan falta.
//   · Al cerrarla, el foco no se queda marcado si se abrió con el dedo.
//
// Con una sola pieza, arreglar cualquiera de esas cosas las arregla en todas.
export default function Ventana({ abierta, cerrar, etiqueta, textoCerrar, children }) {
  const dialogo = useRef(null);
  const empezoDentro = useRef(false);

  // Con qué se está manejando la página ahora mismo: teclado o dedo.
  //
  // Hace falta para el foco al cerrar. El navegador, por buenas razones,
  // devuelve el foco a lo que abrió la ventana; si eso fue una tarjeta
  // entera, Chrome en Android le dibuja el contorno de foco y queda un
  // recuadro negro alrededor de media sección hasta que tocas otra cosa.
  // Parece que algo se seleccionó solo.
  //
  // No se puede quitar el contorno y ya: para quien navega con teclado ese
  // recuadro es lo único que le dice dónde quedó parado tras cerrar. Así
  // que se mira cómo llegó: con teclado se respeta, con el dedo se suelta.
  const conTeclado = useRef(false);

  useEffect(() => {
    const teclado = () => (conTeclado.current = true);
    const puntero = () => (conTeclado.current = false);
    window.addEventListener("keydown", teclado, true);
    window.addEventListener("pointerdown", puntero, true);
    return () => {
      window.removeEventListener("keydown", teclado, true);
      window.removeEventListener("pointerdown", puntero, true);
    };
  }, []);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierta && !d.open) d.showModal();
    if (!abierta && d.open) d.close();
  }, [abierta]);

  useEffect(() => {
    if (!abierta) return;
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previo;
    };
  }, [abierta]);

  return (
    <dialog
      ref={dialogo}
      onClose={() => {
        cerrar();
        if (conTeclado.current) return;
        // Después del cuadro siguiente: el navegador devuelve el foco al
        // cerrar, así que antes de eso no habría nada que soltar.
        requestAnimationFrame(() => {
          const enfocado = document.activeElement;
          if (enfocado && enfocado !== document.body) enfocado.blur();
        });
      }}
      onPointerDown={(e) => {
        empezoDentro.current = e.target !== dialogo.current;
      }}
      onClick={(e) => {
        if (e.target === dialogo.current && !empezoDentro.current) cerrar();
        empezoDentro.current = false;
      }}
      aria-label={etiqueta}
      className="ventana"
    >
      {abierta && (
        <div className="ventana-marco">
          <button type="button" onClick={cerrar} aria-label={textoCerrar} className="ventana-cerrar">
            <span aria-hidden="true">✕</span>
          </button>
          {children}
        </div>
      )}
    </dialog>
  );
}
