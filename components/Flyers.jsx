"use client";

import { useCallback, useState } from "react";
import Link from "next/link";

import { proporcionDe } from "@/lib/formato";
import Carril from "./Carril";
import Ventana from "./Ventana";

// Los eventos especiales, como flyers.
//
// En la tarjeta va lo mínimo para decidir si te interesa: el cartel, la
// fecha, el nombre y el lugar. Todo lo demás —de qué va, a qué hora abren,
// el botón de boletos— sale en la ventana, al picarla.
//
// Se hace así porque el cartel es lo que vende el evento, y una ficha con
// seis renglones de texto debajo lo entierra. Con la información repartida,
// en la fila caben más eventos y cada uno se ve más grande.
export default function Flyers({ eventos, t, cabecera, etiqueta, ratio }) {
  // La proporción va por sección y no por cartel: si cada uno tuviera la
  // suya, la fila se desalinearía y se perdería la retícula.
  const proporcion = proporcionDe(ratio, "aspect-[3/4]");

  // Los carteles se reparten el renglón entre los que haya, en vez de
  // medir siempre un cuarto. Con tres y columnas de un cuarto quedaba una
  // celda vacía a la derecha, con su borde y todo, como si faltara algo
  // por cargar. Con tres, cada uno mide un tercio y la fila cierra sola.
  // Cuántos caben por renglón. Con cuatro o más se usan cuartos y lo que
  // sobra se recorre.
  //
  // Con menos NO se reparten el ancho completo: dos carteles a media
  // página son dos fotos de novecientos píxeles, enormes y fuera de
  // escala con el resto del sitio. Se quedan del tamaño de siempre y a su
  // derecha queda aire, sin la línea que cierra, que era lo que hacía
  // parecer que faltaba algo por cargar.
  // Los carteles miden siempre lo mismo: un cuarto del ancho en laptop,
  // que es la proporción del diseño. Antes se repartían el renglón entre
  // los que hubiera, y con dos eventos salían dos fotos de novecientos
  // píxeles, enormes y fuera de escala con el resto del sitio.
  //
  // Si no llenan la fila queda aire a la derecha, y está bien: lo que se
  // veía roto no era el hueco, era la línea que lo cerraba como si fuera
  // una celda vacía esperando contenido. Esa solo se pinta con la fila
  // completa.
  const reparto = "md:[&>*]:w-1/3 lg:[&>*]:w-1/4";
  const [abierto, setAbierto] = useState(null);
  const cerrar = useCallback(() => setAbierto(null), []);

  // La fecha no va en la lista: ya está en grande arriba del título, y
  // repetirla dos veces seguidas en la misma ventana sobra.
  const datos = (ev) =>
    [
      ev.time && { etiqueta: t.hora, valor: ev.time },
      // El lugar lleva enlace a su venue cuando el nombre corresponde a
      // uno. Quien lo resuelve es Cartelera, del lado del servidor, y lo
      // deja aquí en "placeHref"; si el lugar no es un venue —"Centro
      // Histórico", "por confirmar"— no viene y se pinta como texto.
      ev.place && { etiqueta: t.lugar, valor: ev.place, href: ev.placeHref },
    ].filter(Boolean);

  return (
    <>
      <Carril
        cabecera={cabecera}
        etiqueta={etiqueta}
        anterior={t.anterior}
        siguiente={t.siguiente}
        // Retícula, como el resto de las fichas del sitio: sin separación
        // entre ellas y con una línea vertical de por medio, de modo que la
        // fila continúa la horizontal del encabezado en vez de romperla.
        //
        // La línea que cierra la última solo se pone cuando hay carteles
        // para llenar el renglón: con uno o dos quedaba flotando a un
        // cuarto del ancho, con media página en blanco a su derecha.
        anchos={`[&>*]:w-1/2 [&>*]:shrink-0 [&>*]:snap-start ${reparto} [&>*+*]:border-l ${
          eventos.length >= 4 ? "[&>*:last-child]:border-r" : ""
        }`}
      >
        {eventos.map((ev) => (
        <article key={ev.key} className="celda-tarjeta flex flex-col">
          <button
            type="button"
            onClick={() => setAbierto(ev)}
            // El flyer entero se pica: en el teléfono, un botón chiquito
            // debajo de un cartel grande es el único sitio que no se acierta
            className="group/flyer flex h-full w-full flex-col text-left"
          >
            {ev.foto ? (
              <div className={`pieza w-full overflow-hidden bg-arena ${proporcion}`}>
                <img
                  src={ev.foto.src}
                  srcSet={ev.foto.srcSet}
                  sizes="(min-width: 1024px) 24vw, (min-width: 768px) 32vw, 62vw"
                  alt={ev.foto.alt}
                  style={ev.foto.estilo}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out raton:group-hover/flyer:scale-[1.04] tactil:group-active/flyer:scale-[1.04]"
                />
              </div>
            ) : (
              // Sin cartel cargado, el hueco se queda con la fecha en grande:
              // así la fila no se descuadra mientras llega el diseño
              <div className={`pieza flex w-full items-center justify-center bg-arena ${proporcion}`}>
                <p className="titulo-1 text-tenue">{ev.dia || "·"}</p>
              </div>
            )}

            <div className="flex flex-1 flex-col pt-4">
              {ev.dia ? (
                <p className="flex items-baseline gap-2">
                  <span className="titulo-2 leading-none">{ev.dia}</span>
                  <span className="etiqueta text-tenue">{ev.mes}</span>
                </p>
              ) : (
                ev.diaSemana && <p className="etiqueta">{ev.diaSemana}</p>
              )}

              {/* Dos renglones reservados para el título y dos para el
                  lugar, aunque solo ocupen uno.

                  Sin esto, un evento de título corto y otro de título largo
                  arrancan su lugar y su descripción a alturas distintas, y
                  puestos uno al lado del otro en la cartelera se nota: todo
                  baila. Medido con títulos reales, el lugar se movía 22 px
                  de una ficha a otra.

                  Es un mínimo, no un máximo: un título de tres renglones
                  cabe igual y empuja lo de abajo, solo que entonces esa
                  ficha sí quedará desalineada. Se prefiere eso a cortarle
                  el nombre a un evento. */}
              {ev.title && <h3 className="titulo-3 mt-3 min-h-[3lh] md:min-h-[2lh]">{ev.title}</h3>}
              {ev.place && <p className="etiqueta mt-2 min-h-[2lh] text-tenue">{ev.place}</p>}

              <span className="mt-auto pt-5">
                <span className="boton">{t.verMas}</span>
              </span>
            </div>
          </button>
        </article>
        ))}
      </Carril>

      <Ventana
        abierta={Boolean(abierto)}
        cerrar={cerrar}
        etiqueta={abierto?.title || t.detalle}
        textoCerrar={t.cerrar}
      >
        {abierto && (
          // El cartel a la derecha en laptop, arriba en celular: en el
          // teléfono primero se mira y luego se lee, como en la vista
          // rápida de las cervezas.
          <div className="grid md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] md:divide-x md:divide-linea">
            <div className="order-2 flex flex-col justify-center bg-crema px-6 pb-7 pt-2 md:order-1 md:p-10">
              {(abierto.dia || abierto.diaSemana) && (
                <p className="etiqueta text-tenue">
                  {abierto.diaSemana || `${abierto.dia} ${abierto.mes}`}
                </p>
              )}
              <h3 className="titulo-2 bajo-titulo mt-3">{abierto.title}</h3>

              {datos(abierto).length > 0 && (
                <dl className="@container mt-6">
                  {datos(abierto).map((d) => (
                    <div
                      key={d.etiqueta}
                      className="grid gap-1 border-t border-linea py-3.5 first:border-t-0 first:pt-0 @[20rem]:grid-cols-[8rem_1fr] @[20rem]:gap-4"
                    >
                      <dt className="etiqueta text-tenue">{d.etiqueta}</dt>
                      <dd>
                        {d.href ? (
                          <Link href={d.href} className="subraya-texto">
                            {d.valor}
                          </Link>
                        ) : (
                          d.valor
                        )}
                      </dd>
                    </div>
                  ))}
                  {abierto.text && (
                    <div className="grid gap-1 border-t border-linea py-3.5 @[20rem]:grid-cols-[8rem_1fr] @[20rem]:gap-4">
                      <dt className="etiqueta text-tenue">{t.deQueVa}</dt>
                      <dd className="max-w-[46ch] whitespace-pre-line">{abierto.text}</dd>
                    </div>
                  )}
                </dl>
              )}

              {/* El botón solo cuando hay a dónde mandar a la gente: un
                  evento sin boletos no enseña un botón muerto */}
              {abierto.href && (
                <span className="mt-7">
                  <Link
                    href={abierto.href}
                    {...(abierto.fuera && { target: "_blank", rel: "noopener noreferrer" })}
                    className="boton"
                  >
                    {abierto.linkLabel || t.comprar}
                  </Link>
                </span>
              )}
            </div>

            <div className="order-1 flex items-center justify-center bg-arena p-6 md:order-2 md:p-10">
              {abierto.foto && (
                <img
                  src={abierto.foto.src}
                  srcSet={abierto.foto.srcSet}
                  sizes="(min-width: 768px) 42vw, 84vw"
                  alt={abierto.foto.alt}
                  className="pieza max-h-[42vh] w-auto max-w-full object-contain md:max-h-[62vh]"
                />
              )}
            </div>
          </div>
        )}
      </Ventana>
    </>
  );
}
