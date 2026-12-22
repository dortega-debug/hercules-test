"use client";
import { useEffect, useRef, useState } from "react";

// Fotos que se van fundiendo una en otra. Con una sola, queda fija; con
// varias, cambian solas: 6.5 s en la portada, 3 s en las galerías de las
// páginas internas, que son más chicas y se recorren más rápido.
//
// La portada tardaba 3.5 s y al cliente le pareció que no daba tiempo de
// leer el titular antes de que cambiara la foto. Tiene razón: ahí cada
// imagen trae su propio título y su pie, así que hay que leer, no solo
// mirar.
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
  espera = 6500,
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
  textoPorFoto = false,
  // Si es true, estas fotos solo se turnan mientras alguien está mirando
  // ESTE carrusel: el cursor encima en escritorio, o la tarjeta ocupando la
  // pantalla en celular.
  //
  // Es para las rejillas de tarjetas con galería. Cuando todas se turnan a
  // la vez, tres o cuatro fotos cambiando a destiempo en la misma pantalla
  // compiten entre sí y la sección entera parece inquieta. Escalonarlas no
  // lo arregla: solo reparte el desorden.
  soloEnFoco = false,
}) {
  const [actual, setActual] = useState(0);
  const [enUso, setEnUso] = useState(false);
  // Solo para los carruseles que piden "únicamente el que está en foco".
  const [enFoco, setEnFoco] = useState(false);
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
  //
  // Con espera=0 no se mueve sola: las fotos solo cambian si alguien
  // desliza o toca un punto. Es lo que quieren en las galerías de venue,
  // donde hay quince fotos y la gente las está mirando con calma; que se
  // le vaya la que estaba viendo molesta más de lo que ayuda.
  useEffect(() => {
    // Con soloEnFoco, el cursor encima enciende en vez de apagar: es el
    // único que debe moverse. Sin él, manda la pausa de siempre.
    if (!varias || !arrancado || !espera) return;
    if (soloEnFoco ? !enFoco : enUso) return;
    const id = setTimeout(() => setActual((x) => (x + 1) % fotos.length), espera);
    return () => clearTimeout(id);
  }, [actual, varias, enUso, enFoco, soloEnFoco, arrancado, fotos.length, espera]);

  // En celular no hay cursor, así que "en foco" es otra cosa: la tarjeta
  // ocupando buena parte de la pantalla. Se mira con un observador en vez de
  // con eventos de puntero, y como las tarjetas van apiladas, en la práctica
  // solo una lo cumple a la vez. Que es justo lo que se busca: la que estás
  // viendo se mueve, las demás esperan su turno.
  useEffect(() => {
    if (!soloEnFoco || !varias) return;
    const zona = ancla.current?.parentElement;
    if (!zona || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(hover: hover)").matches) return;

    const observador = new IntersectionObserver(
      ([entrada]) => setEnFoco(entrada.isIntersecting),
      { threshold: 0.6 },
    );
    observador.observe(zona);
    return () => observador.disconnect();
  }, [soloEnFoco, varias]);

  // Se detiene mientras la portada está "en uso": cursor encima, dedo sobre
  // la foto o foco del teclado dentro. Al salir, sigue sola.
  useEffect(() => {
    const zona = ancla.current?.parentElement;
    if (!zona || !varias) return;
    const entra = () => { setEnUso(true); setEnFoco(true); };
    const sale = () => { setEnUso(false); setEnFoco(false); };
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
  // ¿Alguien escribió texto foto por foto? Si sí, manda eso y SOLO eso: una
  // foto sin título propio sale pelona, sin heredar el de la página.
  //
  // Antes heredaba, y por eso no había manera de tener la primera foto con
  // titular y las demás limpias: al dejarlas vacías reaparecía el texto
  // general. Ahora vacío quiere decir vacío.
  //
  // El texto general sigue sirviendo para el caso de siempre: una portada
  // sin diapositivas, donde las fotos solo se turnan de fondo.
  const hayTextoPorFoto = textoPorFoto;
  const deLaFoto = (campo, general) =>
    (texto && (hayTextoPorFoto ? fotos[actual]?.[campo] : general)) || "";

  const titulo = deLaFoto("titulo", texto?.titulo);
  const leyenda = deLaFoto("leyenda", texto?.porDefecto);

  // El texto se desvanece en vez de desaparecer de golpe.
  //
  // Con unas fotos con titular y otras sin él, quitar el elemento en cuanto
  // la foto cambia hace que el texto se corte en seco mientras la imagen
  // todavía se está fundiendo. Dos ritmos distintos a la vez, y se nota.
  //
  // Aquí se guarda el último texto que hubo y se sigue enseñando mientras
  // se apaga. Así el texto se va al mismo ritmo que entra, y lo que se
  // desvanece es lo que se estaba leyendo, no un hueco.
  const [visto, setVisto] = useState({ titulo, leyenda });
  const hayTexto = Boolean(titulo || leyenda);

  useEffect(() => {
    if (hayTexto) setVisto({ titulo, leyenda });
  }, [titulo, leyenda, hayTexto]);

  // Si ninguna foto tiene pie y el bloque tampoco, no se reserva espacio
  // para él: no tiene sentido dejar un hueco por algo que nunca se enseña.
  const hayLeyendas = Boolean(texto) && (hayTextoPorFoto ? fotos.some((f) => f.leyenda) : Boolean(texto?.porDefecto));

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
            // Dejar el dedo encima ya pausaba el carrusel, pero el
            // navegador del celular lee ese mismo gesto como "quiero
            // guardar esta imagen" y abre su menú encima. La pausa estaba
            // ocurriendo; quedaba tapada, y desde fuera parecía que el
            // gesto hacía lo que no debía.
            //
            // Va en estilo en línea y no en una clase a propósito: desde
            // la hoja de estilos, el minificador borra
            // -webkit-touch-callout por considerarlo de más, y es
            // justamente la propiedad que apaga ese menú en iPhone. Se
            // comprobó: en el CSS compilado solo sobrevivía user-select.
            //
            // En escritorio no cambia nada: clic derecho y guardar imagen
            // siguen funcionando igual.
            style={{
              ...f.estilo,
              WebkitTouchCallout: "none",
              WebkitUserSelect: "none",
              userSelect: "none",
            }}
            draggable={false}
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
          {/* Título y pie se apilan en una sola casilla con todos sus
              hermanos invisibles detrás. Así el bloque mide siempre lo que
              mide el texto MÁS LARGO de todas las fotos, y al cambiar de
              una a otra nada se mueve: antes, una foto con título de dos
              renglones y la siguiente de tres empujaban todo hacia arriba
              en mitad del fundido, y el salto se notaba más que el cambio
              de imagen.

              Los invisibles solo ocupan sitio: van con aria-hidden para
              que un lector de pantalla no los lea, y el h1 de verdad es
              uno solo. La "key" relanza la animación al cambiar. */}
          <div className="grid">
            {fotos.map((f, i) => (
              <div
                key={`alto-titulo-${i}`}
                aria-hidden="true"
                // leading-none iguala el interlineado del <h1>: la regla
                // suelta de globals.css le pone 1 y gana sobre el 0.95 de
                // .titulo-1. Sin esto el relleno mide 76 px por renglón y
                // el título 80, y con cuatro renglones son 16 px de
                // diferencia: justo el salto que se veía.
                className="titulo-1 invisible col-start-1 row-start-1 max-w-[16ch] leading-none"
              >
                {hayTextoPorFoto ? f.titulo || "" : texto.titulo}
              </div>
            ))}
            <h1
              key={visto.titulo}
              aria-hidden={!hayTexto}
              className={`titulo-1 entra-suave col-start-1 row-start-1 max-w-[16ch] motion-safe:transition-opacity motion-safe:duration-[1200ms] ${
                hayTexto ? "opacity-100" : "opacity-0"
              }`}
            >
              {visto.titulo}
            </h1>
          </div>

          {hayLeyendas && (
            <div className="mt-3 grid">
              {fotos.map((f, i) => (
                <p
                  key={`alto-pie-${i}`}
                  aria-hidden="true"
                  className="invisible col-start-1 row-start-1 max-w-[46ch] text-lg font-light"
                >
                  {hayTextoPorFoto ? f.leyenda || "" : texto.porDefecto}
                </p>
              ))}
              {visto.leyenda && (
                <p
                  key={visto.leyenda}
                  aria-hidden={!hayTexto}
                  className={`entra-suave col-start-1 row-start-1 max-w-[46ch] text-lg font-light motion-safe:transition-opacity motion-safe:duration-[1200ms] ${
                    hayTexto ? "opacity-100" : "opacity-0"
                  }`}
                >
                  {visto.leyenda}
                </p>
              )}
            </div>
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
