"use client";
import { useEffect, useRef, useState } from "react";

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
  // Se aparta cuando debajo de él hay algo que se puede picar.
  const [estorbando, setEstorbando] = useState(false);
  const yo = useRef(null);

  useEffect(() => {
    let pedido = 0;

    const mirar = () => {
      setVisible(window.scrollY > window.innerHeight * 1.5);

      // Flota encima de la página, así que tarde o temprano cae sobre un
      // botón. Pasa sobre todo en celular, donde las acciones ocupan todo
      // el ancho: el flotante aterriza en su esquina derecha, tapa parte
      // de lo que hay que picar y, al ser los dos píldoras oscuras, se
      // ven como un solo botón mal hecho.
      //
      // Se mira qué hay justo debajo y, si es un control, se quita de en
      // medio. Dura lo que dura el desplazamiento y nadie lo nota.
      const el = yo.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const debajo = document
        .elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        .filter((n) => n !== el && !el.contains(n));
      setEstorbando(debajo.some((n) => n.closest?.("a, button, [role='button']")));
    };

    // Una sola comprobación por cuadro: elementsFromPoint obliga al
    // navegador a recalcular, y en cada píxel de scroll sería un derroche.
    const alDesplazar = () => {
      if (pedido) return;
      pedido = requestAnimationFrame(() => {
        pedido = 0;
        mirar();
      });
    };

    mirar();
    window.addEventListener("scroll", alDesplazar, { passive: true });
    window.addEventListener("resize", alDesplazar);
    return () => {
      if (pedido) cancelAnimationFrame(pedido);
      window.removeEventListener("scroll", alDesplazar);
      window.removeEventListener("resize", alDesplazar);
    };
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
      inert={!visible || estorbando}
      ref={yo}
      // El anillo del color del papel lo despega de lo que tenga detrás:
      // aunque pase sobre una foto oscura o sobre otro botón, se sigue
      // leyendo como algo que flota y no como parte de la página.
      className={`boton boton-icono fixed bottom-5 right-5 z-40 size-11 px-0 shadow-[0_8px_24px_rgb(26_26_24/0.18)] ring-2 ring-crema transition-[opacity,transform] duration-300 ease-out print:hidden md:bottom-8 md:right-8 ${
        visible && !estorbando
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <span aria-hidden="true">↑</span>
    </button>
  );
}
