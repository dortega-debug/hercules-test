"use client";
import { useCallback, useEffect, useRef, useState } from "react";

// Las cervezas de una familia, en lista plegable.
//
// Por qué acordeón y no cuadrícula: una familia puede tener diez cervezas y
// una cuadrícula de diez fotos obliga a bajar mucho para ver qué hay. En
// lista se leen todos los nombres de un vistazo y se abre solo el que
// interesa. Nadie sale de la página para enterarse de qué es cada una.
//
// Al abrir una fila se ven los datos y el texto. Si además se quiere la
// foto grande, "Vista rápida" abre una ventana encima, también sin salir.
export default function AcordeonCervezas({ cervezas, textos, almacen }) {
  const t = {
    abrir: "Ver detalles",
    vistaRapida: "Vista rápida",
    comprar: "Comprar en Almacén",
    cerrar: "Cerrar",
    alc: "alc. vol.",
    amargor: "Amargor",
    color: "Color",
    estilo: "Estilo",
    maridaje: "Marida con",
    ...textos,
  };

  const [abierta, setAbierta] = useState(null);
  const [ventana, setVentana] = useState(null);
  const dialogo = useRef(null);

  const cerrarVentana = useCallback(() => setVentana(null), []);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (ventana && !d.open) d.showModal();
    if (!ventana && d.open) d.close();
  }, [ventana]);

  // Mientras la ventana está abierta, la página de atrás no se mueve
  useEffect(() => {
    if (!ventana) return;
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previo;
    };
  }, [ventana]);

  if (!cervezas?.length) return null;

  const datos = (c) =>
    [
      c.estilo && { etiqueta: t.estilo, valor: c.estilo },
      c.abv && { etiqueta: "ABV", valor: `${c.abv}% ${t.alc}` },
      c.ibu && { etiqueta: t.amargor, valor: `${c.ibu} IBU` },
      c.maridaje && { etiqueta: t.maridaje, valor: c.maridaje },
    ].filter(Boolean);

  return (
    <>
      <ul className="border-t border-linea">
        {cervezas.map((c, i) => {
          const abierto = abierta === i;
          const id = `cerveza-${c.slug}`;
          return (
            <li key={c.slug} className="border-b border-linea">
              <h4>
                <button
                  type="button"
                  aria-expanded={abierto}
                  aria-controls={id}
                  onClick={() => setAbierta(abierto ? null : i)}
                  className="flex w-full cursor-pointer items-center gap-3 py-4 text-left"
                >
                  <span aria-hidden="true" className="punto-familia shrink-0" />
                  <span className="titulo-3 flex-1">{c.nombre}</span>
                  {c.abv && <span className="etiqueta shrink-0 text-tenue">{c.abv}%</span>}
                  {/* Signo + que se vuelve − al abrir */}
                  <span aria-hidden="true" className="relative block size-3.5 shrink-0">
                    <span className="absolute left-0 top-1/2 h-[1.5px] w-full -translate-y-1/2 bg-current" />
                    <span
                      className={`absolute left-1/2 top-0 h-full w-[1.5px] -translate-x-1/2 bg-current transition-transform duration-300 ${
                        abierto ? "scale-y-0" : ""
                      }`}
                    />
                  </span>
                </button>
              </h4>

              <div
                id={id}
                inert={!abierto}
                className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                  abierto ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                }`}
              >
                <div className="overflow-hidden">
                  <div className="pb-5 pl-5">
                    {c.descripcion && <p className="max-w-[58ch] text-tenue">{c.descripcion}</p>}

                    {datos(c).length > 0 && (
                      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
                        {datos(c).map((d) => (
                          <div key={d.etiqueta}>
                            <dt className="etiqueta text-tenue">{d.etiqueta}</dt>
                            <dd className="mt-0.5">{d.valor}</dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                      {c.foto && (
                        <button type="button" onClick={() => setVentana(c)} className="boton">
                          {t.vistaRapida}
                        </button>
                      )}
                      {almacen && (
                        <a href={almacen} className="boton-secundario">
                          {t.comprar}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Vista rápida: la ficha completa encima de la página */}
      <dialog
        ref={dialogo}
        onClose={cerrarVentana}
        onClick={(e) => {
          if (e.target === dialogo.current) cerrarVentana();
        }}
        aria-label={ventana?.nombre || t.vistaRapida}
        className="ventana"
      >
        {ventana && (
          <div className="ventana-marco">
            <button type="button" onClick={cerrarVentana} aria-label={t.cerrar} className="ventana-cerrar">
              <span aria-hidden="true">✕</span>
            </button>

            <div className="grid gap-px bg-linea md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              <div className="flex items-center justify-center bg-arena p-8">
                <img
                  src={ventana.foto}
                  alt={ventana.nombre}
                  className="max-h-[34vh] w-auto max-w-full object-contain md:max-h-[58vh]"
                />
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
