"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { idiomas } from "@/lib/i18n";

// Misma página en el otro idioma: /es/hotel -> /en/hotel
function rutaEn(ruta, lang) {
  return `/${lang}${ruta.replace(/^\/(es|en)(?=\/|$)/, "")}`;
}

// Con un solo idioma encendido no hay nada que elegir: el selector se va
// entero en vez de quedarse un "ES" suelto que no hace nada al picarlo.
function SelectorIdioma({ ruta, lang, t, activos = idiomas }) {
  if (activos.length < 2) return null;
  return (
    <ul aria-label={t.idioma} className="etiqueta flex gap-3">
      {activos.map((l) => (
        <li key={l}>
          <Link
            href={rutaEn(ruta, l)}
            hrefLang={l}
            aria-current={l === lang ? "true" : undefined}
            className="text-tenue hover:text-carbon aria-[current=true]:text-carbon aria-[current=true]:underline aria-[current=true]:underline-offset-4"
          >
            {l}
          </Link>
        </li>
      ))}
    </ul>
  );
}

// Las tres rayitas del menú; al abrir se convierten en una X
function Rayitas({ abierto }) {
  const linea = "absolute left-0 h-[1.5px] w-full bg-current transition-all duration-300";
  // Tres rayas. Al abrir, la de en medio se desvanece y las otras dos se
  // cruzan para formar la X.
  return (
    <span aria-hidden="true" className="pointer-events-none relative block h-[15px] w-6">
      <span className={`${linea} top-0 ${abierto ? "translate-y-[7px] rotate-45" : ""}`} />
      <span className={`${linea} top-[7px] ${abierto ? "scale-x-0 opacity-0" : ""}`} />
      <span className={`${linea} top-[14px] ${abierto ? "-translate-y-[7px] -rotate-45" : ""}`} />
    </span>
  );
}

// Signo + que gira hasta volverse − cuando la subsección está abierta
function Mas({ abierto }) {
  return (
    <span aria-hidden="true" className="relative block size-3.5 shrink-0">
      <span className="absolute left-0 top-1/2 h-[1.5px] w-full -translate-y-1/2 bg-current" />
      <span
        className={`absolute left-1/2 top-0 h-full w-[1.5px] -translate-x-1/2 bg-current transition-transform duration-300 ${
          abierto ? "scale-y-0" : ""
        }`}
      />
    </span>
  );
}

// ¿Esta entrada del menú corresponde a la página en la que estamos?
//
// Dos reglas, y las dos salieron de problemas reales:
//
//   1. La portada (/es, /en) nunca marca una entrada. Si por error alguien
//      deja en Storyblok un enlace apuntando al inicio —pasó con Cartelera—
//      esa entrada salía subrayada en la portada como si estuvieras ahí.
//      Para volver al inicio está el logo; ninguna entrada del menú es
//      "Inicio", así que no se pierde nada.
//
//   2. Una subpágina marca a su sección: estando en /es/cartelera/algo,
//      Cartelera sigue subrayada.
function esLaPagina(destino, ruta) {
  if (!destino || idiomas.some((l) => destino === `/${l}`)) return false;
  return ruta === destino || ruta.startsWith(`${destino}/`);
}

// Hotel y Tienda viven fuera del sitio. Se abren en una pestaña aparte para
// que quien estaba viendo Hércules no pierda su lugar al volver.
const fuera = (ruta) =>
  ruta?.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {};

// Una entrada del menú de laptop. Si trae subsecciones, se despliegan al
// pasar el cursor y también al llegar con el tabulador: el panel existe
// siempre en la página y solo se esconde con opacidad, así el teclado puede
// entrar en él.
function EntradaEscritorio({ item, ruta }) {
  const activo = esLaPagina(item.ruta, ruta) || item.hijos.some((h) => esLaPagina(h.ruta, ruta));
  const clase = "underline-offset-4 hover:underline aria-[current=page]:underline";

  if (!item.hijos.length) {
    return (
      <li>
        <Link href={item.ruta || "#"} {...fuera(item.ruta)} aria-current={activo ? "page" : undefined} className={clase}>
          {item.nombre}
        </Link>
      </li>
    );
  }

  // El panel se abre al pasar el cursor o al llegar con el tabulador, y eso
  // basta... hasta que alguien hace clic en una subsección. Ahí el enlace se
  // queda con el foco, "focus-within" sigue siendo verdadero y el panel se
  // queda colgado sobre la página nueva. Este cerrojo lo baja al hacer clic
  // y se levanta solo en cuanto el cursor sale de la entrada.
  const [cerrado, setCerrado] = useState(false);
  const abrir = () => setCerrado(false);

  return (
    <li className="group/sub relative" onMouseLeave={abrir} onMouseEnter={abrir}>
      {item.ruta ? (
        <Link
          href={item.ruta}
          {...fuera(item.ruta)}
          onClick={(e) => {
            setCerrado(true);
            e.currentTarget.blur();
          }}
          aria-current={activo ? "page" : undefined}
          className={clase}
        >
          {item.nombre}
        </Link>
      ) : (
        <span className={activo ? "underline underline-offset-4" : ""}>{item.nombre}</span>
      )}

      {/* Panel: se asoma debajo, pegado a la izquierda de su entrada */}
      <div
        className={`absolute left-0 top-full z-50 pt-4 transition-opacity duration-200 ${
          cerrado
            ? "pointer-events-none invisible opacity-0"
            : "invisible opacity-0 group-hover/sub:visible group-hover/sub:opacity-100 group-focus-within/sub:visible group-focus-within/sub:opacity-100"
        }`}
      >
        <ul className="min-w-56 border border-linea bg-crema py-2 shadow-[0_12px_32px_rgb(26_26_24/0.12)]">
          {item.hijos.map((h, i) => (
            <li key={`${h.nombre}-${h.ruta}-${i}`} className="[&+li>p]:mt-2 [&+li>p]:border-t [&+li>p]:border-linea">
              {/* Una subsección sin enlace no es un enlace roto: es un
                  encabezado que agrupa a las de abajo, como "Querétaro" y
                  "CDMX" en Venues. Se dibuja como etiqueta, no se puede
                  tocar y el tabulador la salta. */}
              {h.ruta ? (
                <Link
                  href={h.ruta}
                  {...fuera(h.ruta)}
                  onClick={(e) => {
                    setCerrado(true);
                    e.currentTarget.blur();
                  }}
                  aria-current={esLaPagina(h.ruta, ruta) ? "page" : undefined}
                  className="subraya block px-4 py-2"
                >
                  {h.nombre}
                </Link>
              ) : (
                <p className="etiqueta px-4 pb-1 pt-3 text-tenue">{h.nombre}</p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

// Una entrada del menú de celular. Con subsecciones se vuelve acordeón: el
// nombre sigue llevando a su página y el signo + abre la lista de abajo.
function EntradaCelular({ item, ruta, cerrar }) {
  const [abierto, setAbierto] = useState(false);
  const id = `sub-${item.nombre.replace(/\s+/g, "-").toLowerCase()}`;

  // El mismo hueco lateral que usa el contenido del sitio: las líneas van de
  // riel a riel y el texto queda alineado con el resto de la página.
  const margen = "px-5 md:px-8";

  if (!item.hijos.length) {
    return (
      <li className="border-b border-linea last:border-b-0">
        <Link href={item.ruta || "#"} {...fuera(item.ruta)} onClick={cerrar} className={`titulo-3 block py-4 ${margen}`}>
          {item.nombre}
        </Link>
      </li>
    );
  }

  return (
    <li className="border-b border-linea last:border-b-0">
      <div className={`flex items-center justify-between gap-4 ${margen}`}>
        {item.ruta ? (
          <Link href={item.ruta} {...fuera(item.ruta)} onClick={cerrar} className="titulo-3 flex-1 py-4">
            {item.nombre}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setAbierto(!abierto)}
            className="titulo-3 flex-1 cursor-pointer py-4 text-left"
          >
            {item.nombre}
          </button>
        )}
        <button
          type="button"
          onClick={() => setAbierto(!abierto)}
          aria-expanded={abierto}
          aria-controls={id}
          aria-label={item.nombre}
          className="-mr-2 flex size-11 cursor-pointer items-center justify-center"
        >
          <Mas abierto={abierto} />
        </button>
      </div>

      <div
        id={id}
        inert={!abierto}
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${
          abierto ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          {/* Misma tipografía que el desplegable de laptop: mayúsculas
              chicas con interletrado, no texto corrido. */}
          <ul className={`pb-4 ${margen}`}>
            {item.hijos.map((h, i) => (
              <li key={`${h.nombre}-${h.ruta}-${i}`} className="[&+li>p]:mt-3 [&+li>p]:border-t [&+li>p]:border-linea">
                {/* Los enlaces con ancla (/venues#lagerbar) no cambian de
                    página, así que el panel se cierra a mano al tocarlos.
                    Una subsección sin enlace es un encabezado que agrupa a
                    las de abajo: se dibuja, pero no se toca. */}
                {h.ruta ? (
                  <Link
                    href={h.ruta}
                    {...fuera(h.ruta)}
                    onClick={cerrar}
                    className="subraya etiqueta block py-3 pl-4 text-tenue"
                  >
                    {h.nombre}
                  </Link>
                ) : (
                  <p className="etiqueta py-3 pl-4 font-bold">{h.nombre}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </li>
  );
}

// Menú fijo arriba, con el logo al centro.
// Celular: ES/EN a la izquierda, logo al centro, menú hamburguesa a la derecha.
// Laptop: enlaces a la izquierda, logo al centro, ES/EN a la derecha.
export default function Nav({ lang, menu, t, activos }) {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  const barra = useRef(null);
  const entradas = menu.map((m) => ({ ...m, hijos: m.hijos || [] }));

  useEffect(() => setAbierto(false), [ruta]);
  useEffect(() => {
    if (!abierto) return;
    const conTecla = (e) => e.key === "Escape" && setAbierto(false);
    const ancho = window.matchMedia("(min-width: 80rem)");
    const conAncho = () => ancho.matches && setAbierto(false);

    // Picar fuera cierra el menú, que es lo que uno espera de cualquier
    // desplegable. Antes solo se cerraba con la equis o eligiendo una
    // sección, y quedaba tapando la página mientras intentabas leerla.
    //
    // Se mira si el toque cayó dentro de la barra, no dentro del panel:
    // el botón de la hamburguesa también vive ahí y él ya abre y cierra
    // por su cuenta. Si contara como "fuera", al picarlo se cerraría aquí
    // y se volvería a abrir allá, o al revés, según cuál corriera primero.
    //
    // Va en pointerdown y no en click: así cierra en cuanto el dedo toca,
    // sin esperar a que lo levante.
    const conToque = (e) => {
      if (!barra.current?.contains(e.target)) setAbierto(false);
    };

    window.addEventListener("keydown", conTecla);
    ancho.addEventListener("change", conAncho);
    document.addEventListener("pointerdown", conToque, true);
    return () => {
      window.removeEventListener("keydown", conTecla);
      ancho.removeEventListener("change", conAncho);
      document.removeEventListener("pointerdown", conToque, true);
    };
  }, [abierto]);

  return (
    <header ref={barra} className="linea-pasante sticky top-0 z-40 bg-crema text-carbon">
      {/* El logo va centrado de forma absoluta, no como columna: así el menú
          puede ocupar el ancho que necesite sin empujarlo ni partirse en
          sílabas cuando hay muchas secciones. */}
      {/* La barra crece de 64 a 72 px en laptop para que el logo quepa más
          grande sin quedar apretado contra las orillas. 72 px es la medida
          habitual de una barra fija: suficiente presencia sin comerse la
          pantalla al hacer scroll. */}
      <div className="contenedor relative flex h-16 items-center justify-between gap-4 md:h-[4.5rem]">
        <div>
          <nav aria-label="Principal" className="hidden xl:block">
            {/* Sin guiones ni saltos: cada sección va en una sola línea.
                Con el logo al centro, el menú solo dispone de la mitad
                izquierda: hoy son 6 secciones y sobran 67 px a 1280. Si se
                agregan más, hay que acortar nombres o moverlas al submenú.
                No se puede recortar aquí: eso taparía los desplegables. */}
            <ul className="etiqueta flex gap-5 whitespace-nowrap [hyphens:none] 2xl:gap-7">
              {entradas.map((m, i) => (
                <EntradaEscritorio key={`${m.nombre}-${m.ruta}-${i}`} item={m} ruta={ruta} />
              ))}
            </ul>
          </nav>
          <div className="xl:hidden">
            <SelectorIdioma ruta={ruta} lang={lang} t={t} activos={activos} />
          </div>
        </div>

        {/* Si ya estás en la portada, el logo sube al principio de la página */}
        <Link
          href={`/${lang}`}
          aria-label={t.inicio}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          onClick={() => {
            if (ruta === `/${lang}`) window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          {/* De 40/44 px a 44/52. Un logo de barra fija se ve bien entre el
              60 y el 70% del alto de la barra: a 52 sobre 72 queda en 72%,
              que es el tope de lo recomendable. Más grande que esto empieza
              a empujar el menú y a competir con él. */}
          <span className="logo w-11 md:w-[3.25rem]" />
        </Link>

        <div>
          <div className="hidden xl:block">
            <SelectorIdioma ruta={ruta} lang={lang} t={t} activos={activos} />
          </div>
          <button
            type="button"
            className="-mr-2 flex h-11 w-11 cursor-pointer touch-manipulation items-center justify-center [-webkit-tap-highlight-color:transparent] xl:hidden"
            aria-label={abierto ? t.cerrar : t.menu}
            aria-expanded={abierto}
            aria-controls="menu-movil"
            onClick={() => setAbierto(!abierto)}
          >
            <Rayitas abierto={abierto} />
          </button>
        </div>
      </div>

      {/* Panel del celular: lista con una línea entre cada opción */}
      <div
        id="menu-movil"
        inert={!abierto}
        className={`grid border-linea transition-[grid-template-rows] duration-300 ease-out xl:hidden ${
          abierto ? "grid-rows-[1fr] border-t" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          {/* El hueco lateral lo pone cada fila, no el contenedor: así las
              líneas que las separan llegan de riel a riel. */}
          <nav aria-label="Principal" className="max-h-[calc(100svh-5rem)] overflow-y-auto">
            <ul>
              {entradas.map((m, i) => (
                <EntradaCelular
                  key={`${m.nombre}-${m.ruta}-${i}`}
                  item={m}
                  ruta={ruta}
                  cerrar={() => setAbierto(false)}
                />
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
}
