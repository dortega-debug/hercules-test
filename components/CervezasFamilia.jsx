"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Carril from "./Carril";

// Las cervezas de una familia, en fichas de dos columnas que se recorren con
// las flechas — las mismas que la cartelera, para que el sitio se comporte
// igual en todas sus secciones.
//
// La ficha enseña lo que sirve para elegir: la lata, el nombre, el estilo y
// los grados. Lo demás vive en la vista rápida, que se abre encima sin
// sacar a nadie de la página.
export default function CervezasFamilia({ cervezas, textos, almacen, titulo }) {
  const t = {
    vistaRapida: "Vista rápida",
    comprar: "Comprar en Almacén",
    cerrar: "Cerrar",
    ficha: "Ver ficha completa",
    alc: "alc. vol.",
    amargor: "Amargor",
    estilo: "Estilo",
    maridaje: "Marida con",
    anterior: "Anterior",
    siguiente: "Siguiente",
    ...textos,
  };

  const [ventana, setVentana] = useState(null);
  const dialogo = useRef(null);
  const cerrar = useCallback(() => setVentana(null), []);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (ventana && !d.open) d.showModal();
    if (!ventana && d.open) d.close();
  }, [ventana]);

  // Con la ventana abierta, la página de atrás no se mueve
  useEffect(() => {
    if (!ventana) return;
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previo;
    };
  }, [ventana]);

  if (!cervezas?.length) return null;

  // Qué datos se enseñan en la vista rápida y en qué orden. Para cambiarlo
  // se agrega o se quita una línea: lo que no tenga valor no se dibuja.
  const campos = {
    estilo: (c) => c.estilo && { etiqueta: t.estilo, valor: c.estilo },
    abv: (c) => c.abv && { etiqueta: "ABV", valor: `${c.abv}% ${t.alc}` },
    ibu: (c) => c.ibu && { etiqueta: t.amargor, valor: `${c.ibu} IBU` },
    maridaje: (c) => c.maridaje && { etiqueta: t.maridaje, valor: c.maridaje },
  };
  const EN_LA_FICHA = ["estilo", "abv", "ibu", "maridaje"];
  const datos = (c) => EN_LA_FICHA.map((k) => campos[k](c)).filter(Boolean);

  // Estilo y grados, la línea que distingue una cerveza de otra
  const apunte = (c) => [c.estilo, c.abv && `${c.abv}%`].filter(Boolean).join(" · ");

  return (
    <>
      <Carril
        cabecera={<p className="etiqueta text-tenue">{titulo}</p>}
        etiqueta={titulo}
        anterior={t.anterior}
        siguiente={t.siguiente}
        // Dos en celular, tres en tableta, cuatro en laptop. La lata es
        // vertical: entre más angosta la columna, mejor le queda, y así se
        // comparan varias a la vez, que es para lo que sirve esta retícula.
        anchos="[&>*]:w-1/2 [&>*]:shrink-0 [&>*]:snap-start md:[&>*]:w-1/3 lg:[&>*]:w-1/4 [&>*+*]:border-l"
      >
        {cervezas.map((c) => (
          <article key={c.slug} className="celda-tarjeta flex flex-col">
            <button
              type="button"
              onClick={() => setVentana(c)}
              className="group/chela flex w-full flex-1 cursor-pointer flex-col text-left"
            >
              {/* Altura fija, no proporción: la lata es vertical y en una
                  caja 4:3 ancha quedaría perdida en medio del vacío. */}
              <div className="pieza flex h-52 w-full items-center justify-center bg-arena p-4 sm:h-60 lg:h-72">
                {c.foto ? (
                  <img
                    src={c.foto}
                    alt={c.nombre}
                    loading="lazy"
                    className="h-full w-auto max-w-full object-contain transition-transform duration-300 ease-out raton:group-hover/chela:-translate-y-1.5"
                  />
                ) : (
                  <span aria-hidden="true" className="punto-familia" />
                )}
              </div>

              <div className="flex flex-1 flex-col pt-4">
                <h4 className="titulo-3">{c.nombre}</h4>
                {/* El punto se alinea con la PRIMERA línea, no al centro: si
                    el estilo ocupa dos renglones, centrado queda flotando a
                    media altura. */}
                {apunte(c) && (
                  <p className="etiqueta mt-2 flex items-start gap-2 text-tenue">
                    <span aria-hidden="true" className="punto-familia mt-[0.28em] shrink-0" />
                    {apunte(c)}
                  </p>
                )}
                <span className="mt-auto pt-5">
                  <span className="boton">{t.vistaRapida}</span>
                </span>
              </div>
            </button>
          </article>
        ))}
      </Carril>

      {/* Vista rápida: la ficha completa encima de la página */}
      <dialog
        ref={dialogo}
        onClose={cerrar}
        onClick={(e) => {
          if (e.target === dialogo.current) cerrar();
        }}
        aria-label={ventana?.nombre || t.vistaRapida}
        className="ventana"
      >
        {ventana && (
          <div className="ventana-marco">
            <button type="button" onClick={cerrar} aria-label={t.cerrar} className="ventana-cerrar">
              <span aria-hidden="true">✕</span>
            </button>

            <div className="grid gap-px bg-linea md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              <div className="flex items-center justify-center bg-arena p-8">
                {ventana.foto && (
                  <img
                    src={ventana.foto}
                    alt={ventana.nombre}
                    className="max-h-[34vh] w-auto max-w-full object-contain md:max-h-[58vh]"
                  />
                )}
              </div>

              <div className="bg-crema p-6 md:p-8">
                <p className="etiqueta flex items-center gap-2 text-tenue">
                  <span aria-hidden="true" className="punto-familia" />
                  {ventana.familia}
                </p>
                <h3 className="titulo-2 mt-3">{ventana.nombre}</h3>
                {ventana.estilo && <p className="texto-apoyo mt-1 text-tenue">{ventana.estilo}</p>}

                {ventana.descripcion && <p className="mt-5 max-w-[52ch]">{ventana.descripcion}</p>}

                {datos(ventana).length > 0 && (
                  <dl className="mt-6">
                    {datos(ventana).map((d) => (
                      <div
                        key={d.etiqueta}
                        className="grid gap-1 border-t border-linea py-3 first:border-t-0 first:pt-0 sm:grid-cols-[9rem_1fr] sm:gap-4"
                      >
                        <dt className="etiqueta text-tenue">{d.etiqueta}</dt>
                        <dd>{d.valor}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                  {almacen && (
                    <a href={almacen} className="boton">
                      {t.comprar}
                    </a>
                  )}
                  {ventana.href && (
                    <a href={ventana.href} className="boton-secundario">
                      {t.ficha}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
