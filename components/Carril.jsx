"use client";
import { Children, cloneElement, isValidElement, useCallback, useEffect, useRef, useState } from "react";

// Pista horizontal: en celular se desliza con el dedo, en laptop también con
// las flechas. No se mueve sola; avanza solo cuando alguien la mueve.
//
// Da la vuelta sin que se note: al llegar al último, el primero entra por la
// derecha como una tarjeta más. No se ve el viaje de regreso.
//
// CÓMO, Y POR QUÉ ASÍ
//
// Detrás de las tarjetas reales se pone una copia completa de la lista. La
// pista mide entonces el doble, y a la derecha del último elemento siempre
// hay más contenido: por eso avanzar al final no topa con pared, simplemente
// sigue. Cuando el scroll ya pasó de largo la primera vuelta, se le resta de
// golpe la longitud de una vuelta. Como lo que se ve en una posición y en la
// otra es idéntico, el salto es invisible.
//
// El intento anterior no clonaba nada: movía la primera tarjeta al final en
// el DOM, recolocaba el scroll y animaba un paso, tres cosas que tenían que
// pasar en tres fotogramas seguidos y en orden. En un teléfono eso compite
// con el scroll por inercia, con el imán del snap y con React moviendo nodos
// al mismo tiempo, y cuando se desincronizaba la pista se quedaba en blanco.
// Ese era el bug.
//
// Esto no se puede desincronizar: el DOM no cambia nunca, y el reacomodo es
// una resta sobre una posición donde el contenido ya se ve igual. Si llega un
// fotograma tarde, no se nota, porque no hay nada que corregir a la vista.
//
// Las copias llevan aria-hidden e inert: el lector de pantalla no las anuncia,
// el tabulador no entra en ellas y sus botones no se pueden picar. Para quien
// navega con teclado o lee con voz, la lista sigue teniendo las tarjetas que
// dice tener.
//
// Solo se clona cuando hace falta. Si todas las tarjetas caben en pantalla no
// hay nada que recorrer, así que no se duplica nada.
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

  const tarjetas = Children.toArray(children);
  const cuantas = tarjetas.length;

  // Hay vuelta que dar solo si no caben todas y hay más de una.
  const conBucle = !cabenTodos && cuantas > 1;

  // Si todo cabe en pantalla no hay nada que desplazar: las flechas estorban
  // y se esconden. Se vuelve a mirar al cambiar el tamaño de la ventana.
  //
  // Se mide SOLO el tramo de las tarjetas reales, de la primera a la última.
  // Usar scrollWidth aquí sería un círculo: al clonar, la pista mide el doble,
  // "no caben" se volvería verdad siempre y las copias no se quitarían nunca.
  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    const medir = () => {
      const primera = el.children[0];
      const ultima = el.children[cuantas - 1];
      if (!primera || !ultima) return;
      const ancho = ultima.getBoundingClientRect().right - primera.getBoundingClientRect().left;
      setCabenTodos(ancho <= el.clientWidth + 4);
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    for (const hijo of el.children) observador.observe(hijo);
    return () => observador.disconnect();
  }, [children, cuantas]);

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

  // Cuánto mide una vuelta: de la primera tarjeta real a la primera copia.
  // Medido así incluye la separación entre piezas sin tener que saber cuánta
  // es. Devuelve 0 si no hay copias.
  const vueltaDe = (el) => {
    const primera = el.children[0];
    const copia = el.children[cuantas];
    if (!primera || !copia) return 0;
    return copia.getBoundingClientRect().left - primera.getBoundingClientRect().left;
  };

  // Posición equivalente dentro de la primera vuelta.
  const dentroDeLaPrimera = (x, vuelta) => {
    if (!(vuelta > 0)) return x;
    let v = x;
    while (v >= vuelta) v -= vuelta;
    while (v < 0) v += vuelta;
    return v;
  };

  // Al deslizar con el dedo nadie llama a mover(), así que el reacomodo se
  // hace cuando el scroll se detiene. Se usa el evento "scrollend", que avisa
  // exactamente en ese momento; donde no exista, un temporizador.
  //
  // El temporizador solo como respaldo porque se puede dejar sin comer: cada
  // movimiento lo reinicia, así que durante un arrastre largo o una ráfaga de
  // clics no llega a dispararse nunca.
  useEffect(() => {
    const el = pista.current;
    if (!el || !conBucle) return;
    const acomodar = () => {
      const vuelta = vueltaDe(el);
      if (vuelta > 0 && el.scrollLeft >= vuelta) el.scrollLeft = el.scrollLeft - vuelta;
    };
    if ("onscrollend" in el) {
      el.addEventListener("scrollend", acomodar);
      return () => el.removeEventListener("scrollend", acomodar);
    }
    let reloj;
    const alMover = () => {
      clearTimeout(reloj);
      reloj = setTimeout(acomodar, 140);
    };
    el.addEventListener("scroll", alMover, { passive: true });
    return () => {
      clearTimeout(reloj);
      el.removeEventListener("scroll", alMover);
    };
    // vueltaDe solo depende de cuantas
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conBucle, cuantas]);

  const mover = useCallback(
    (direccion) => {
      const el = pista.current;
      if (!el) return;

      const paso = pasoDe(el);
      const vuelta = conBucle ? vueltaDe(el) : 0;

      if (!(vuelta > 0)) {
        el.scrollBy({ left: direccion * paso, behavior: "smooth" });
        return;
      }

      // ESTE ERA EL BUG, y vale la pena dejarlo escrito.
      //
      // Antes se hacía en dos tiempos: un salto instantáneo para volver a la
      // primera vuelta y, acto seguido, un scrollBy suave. Con los clics
      // espaciados funcionaba. Con clics seguidos no: el scrollBy anterior
      // seguía animándose, y una animación en curso pisa el salto un instante
      // después de hacerlo. El resultado es que la posición nunca volvía al
      // principio y trepaba clic a clic hasta el final del carril, donde ya no
      // hay a dónde avanzar. Desde fuera: los botones dejan de responder justo
      // después de dar la vuelta. Medido: con seis tarjetas y clics cada 60 ms
      // llegaba al 94% del tope; con dos o tres, al 100%.
      //
      // Ahora es en un solo tiempo:
      //
      //  - De dónde se parte se calcula UNA vez y no se vuelve a leer. Leer
      //    scrollLeft a media animación da un valor que cambia bajo los pies.
      //  - El salto se hace asignando scrollLeft, no con scrollTo. La
      //    asignación corta en seco la animación en curso; scrollTo convive
      //    con ella, que es justo lo que no se quería.
      //  - El destino es absoluto, calculado desde ese punto de partida, no
      //    relativo a donde el navegador crea que está.
      let desde = dentroDeLaPrimera(el.scrollLeft, vuelta);

      // Hacia atrás desde el principio no hay nada a la izquierda: se parte
      // del mismo punto de la segunda vuelta, que se ve idéntico.
      if (direccion < 0 && desde < paso) desde += vuelta;

      if (Math.abs(desde - el.scrollLeft) > 1) el.scrollLeft = desde;

      el.scrollTo({ left: desde + direccion * paso, behavior: "smooth" });
    },
    // pasoDe y vueltaDe solo dependen de cuantas
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [conBucle, cuantas],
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

  // Las copias que hacen posible la vuelta. Invisibles para el lector de
  // pantalla y fuera del alcance del tabulador y del ratón.
  const copias = conBucle
    ? tarjetas.map((t, i) =>
        isValidElement(t)
          ? cloneElement(t, { key: `copia-${i}`, "aria-hidden": true, inert: true })
          : t,
      )
    : [];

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
        {tarjetas}
        {copias}
      </div>
    </div>
  );
}
