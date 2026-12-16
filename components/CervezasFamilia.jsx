"use client";

import { useCallback, useState } from "react";

import { proporcionDe } from "@/lib/formato";
import Carril from "./Carril";
import Ventana from "./Ventana";
import FotosEnMarco from "./FotosEnMarco";

// Las cervezas de una familia, en fichas de dos columnas que se recorren con
// las flechas — las mismas que la cartelera, para que el sitio se comporte
// igual en todas sus secciones.
//
// La ficha enseña lo que sirve para elegir: la lata, el nombre, el estilo y
// los grados. Lo demás vive en la vista rápida, que se abre encima sin
// sacar a nadie de la página.
export default function CervezasFamilia({ cervezas, textos, almacen, cabecera, bajoCabecera }) {
  const t = {
    verMas: "Ver más",
    descripcion: "Descripción",
    vistaRapida: "Vista rápida",
    comprar: "Comprar",
    cerrar: "Cerrar",
    estilo: "Estilo",
    foto: "Foto",
    anterior: "Anterior",
    siguiente: "Siguiente",
    ...textos,
  };

  const [ventana, setVentana] = useState(null);
  const cerrar = useCallback(() => setVentana(null), []);

  // Familia sin cervezas todavía.
  //
  // Antes esto devolvía null y se llevaba por delante el título, el botón y
  // la descripción, que viven aquí: en la página quedaba la pleca de color
  // sola, flotando, como si el sitio estuviera roto. Ahora la familia se
  // presenta igual y lo único que falta son las latas.
  if (!cervezas?.length) {
    if (!cabecera && !bajoCabecera) return null;
    return (
      <div className="contenedor">
        <div className="cabecera">
          <div className="flex flex-1 flex-wrap items-center justify-between gap-x-8 gap-y-3">{cabecera}</div>
        </div>
        {bajoCabecera && <div className="bajo-cabecera">{bajoCabecera}</div>}
      </div>
    );
  }

  // Qué datos se enseñan en la vista rápida y en qué orden.
  //
  // Solo estilo y grados: son los dos que de verdad ayudan a elegir una
  // cerveza de un vistazo. El amargor en IBU y el maridaje estaban antes y
  // se quitaron a propósito; si algún día hacen falta, se agrega el campo
  // al bloque "cerveza" en Storyblok y una línea aquí.
  const campos = {
    estilo: (c) => c.estilo && { etiqueta: t.estilo, valor: c.estilo },
    abv: (c) => c.abv && { etiqueta: "ABV", valor: `${c.abv}%` },
  };
  const EN_LA_FICHA = ["estilo", "abv"];
  const datos = (c) => EN_LA_FICHA.map((k) => campos[k](c)).filter(Boolean);

  return (
    <>
      <Carril
        cabecera={cabecera}
        bajoCabecera={bajoCabecera}
        etiqueta={cervezas[0]?.familia || t.vistaRapida}
        anterior={t.anterior}
        siguiente={t.siguiente}
        // Dos en celular, tres en tableta, cuatro en laptop. La lata es
        // vertical: entre más angosta la columna, mejor le queda, y así se
        // comparan varias a la vez, que es para lo que sirve esta retícula.
        //
        // La línea que cierra la última columna solo se pone cuando hay
        // cervezas suficientes para llenar el renglón. Con una o dos, esa
        // línea quedaba flotando a un cuarto del ancho, con media página en
        // blanco a su derecha, y se leía como un error en vez de como un
        // remate. Esto se nota en las familias que apenas arrancan.
        anchos={`[&>*]:w-1/2 [&>*]:shrink-0 [&>*]:snap-start md:[&>*]:w-1/3 lg:[&>*]:w-1/4 [&>*+*]:border-l ${
          cervezas.length >= 4 ? "[&>*:last-child]:border-r" : ""
        }`}
      >
        {cervezas.map((c) => (
          <article key={c.slug} className="celda-tarjeta flex flex-col">
            <button
              type="button"
              onClick={() => setVentana(c)}
              className="group/chela flex w-full flex-1 cursor-pointer flex-col text-left"
            >
              {/* La lata va sobre el fondo de la página, sin caja ni marco.
                  Altura fija, no proporción, para que se vea del mismo
                  tamaño en las tres medidas de columna.

                  Más chica que antes: a 288 px se comía la ficha entera y
                  el nombre y los grados quedaban como un pie de foto. Lo
                  que se compara aquí es la cerveza, no el dibujo de la lata;
                  para verla en grande está la vista rápida. */}
              <div className="flex h-44 w-full items-center justify-center sm:h-48 lg:h-56">
                {c.foto ? (
                  <img
                    src={c.foto}
                    alt={c.nombre}
                    loading="lazy"
                    className="h-full w-auto max-w-full object-contain transition-transform duration-300 ease-out raton:group-hover/chela:-translate-y-1.5 tactil:group-active/chela:-translate-y-1.5"
                  />
                ) : (
                  <span aria-hidden="true" className="punto-familia" />
                )}
              </div>

              <div className="flex flex-1 flex-col pt-4">
                <h4 className="titulo-3">{c.nombre}</h4>
                {c.estilo && <p className="texto-apoyo mt-1 text-tenue">{c.estilo}</p>}
                {c.abv && <p className="etiqueta mt-2 text-tenue">ABV {c.abv}%</p>}
                <span className="mt-auto pt-5">
                  <span className="boton">{t.verMas}</span>
                </span>
              </div>
            </button>
          </article>
        ))}
      </Carril>

      {/* Vista rápida: la ficha completa encima de la página */}
      <Ventana
        abierta={Boolean(ventana)}
        cerrar={cerrar}
        etiqueta={ventana?.nombre || t.vistaRapida}
        textoCerrar={t.cerrar}
      >
        {ventana && (
          <>

            {/* En laptop: el texto a la izquierda y la lata a la derecha.
                En celular la lata va arriba, que es como se mira un
                teléfono: primero la foto, luego la ficha. */}
            <div className="grid md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] md:divide-x md:divide-linea">
              <div className="order-2 flex flex-col justify-center bg-crema px-6 pb-7 pt-2 md:order-1 md:p-10">
                {/* El renglón de arriba: la familia con su punto de color a
                    la izquierda y, a la derecha, el icono del estilo —ale,
                    lager, salvaje—. Ese espacio estaba vacío y es donde el
                    icono cae sin estorbarle al nombre.

                    Se dibuja en un solo tono, como el muro de logos: así
                    los tres iconos se ven parejos suba quien suba el
                    archivo. Si marketing no carga ninguno, sale el logo de
                    la casa, que es lo que hay hasta que tengan los suyos. */}
                <div className="flex items-center justify-between gap-4">
                  <p className="etiqueta flex items-center gap-2 text-tenue">
                    <span aria-hidden="true" className="punto-familia" />
                    {ventana.familia}
                  </p>
                  {ventana.icono && (
                    <img
                      src={ventana.icono}
                      alt=""
                      aria-hidden="true"
                      className="h-[var(--logo-icono)] w-auto max-w-[var(--logo-icono)] shrink-0 object-contain opacity-70 [filter:brightness(0)]"
                    />
                  )}
                </div>
                <h3 className="titulo-2 bajo-titulo mt-3">{ventana.nombre}</h3>

                {/* Estilo, grados y descripción son un mismo listado: cada
                    dato con su línea arriba. La descripción es el último
                    renglón, no un bloque aparte colgado al final. */}
                <dl className="mt-7">
                  {datos(ventana).map((d) => (
                    <div
                      key={d.etiqueta}
                      className="grid gap-1 border-t border-linea py-3.5 first:border-t-0 first:pt-0 sm:grid-cols-[8rem_1fr] sm:gap-4"
                    >
                      <dt className="etiqueta text-tenue">{d.etiqueta}</dt>
                      <dd>{d.valor}</dd>
                    </div>
                  ))}

                  {ventana.descripcion && (
                    <div className="grid gap-1 border-t border-linea py-3.5 sm:grid-cols-[8rem_1fr] sm:gap-4">
                      <dt className="etiqueta text-tenue">{t.descripcion}</dt>
                      <dd className="max-w-[46ch]">{ventana.descripcion}</dd>
                    </div>
                  )}
                </dl>

                {almacen && (
                  <div className="mt-7">
                    <a href={almacen} className="boton">
                      {t.comprar}
                    </a>
                  </div>
                )}
              </div>

              {/* Con varias fotos cargadas, la ventana enseña una galería
                  que se va fundiendo sola, igual que la portada: la lata
                  recortada sirve para elegir en la tarjeta, pero aquí hay
                  lugar para enseñar la cerveza servida, la etiqueta de
                  cerca, dónde se toma.

                  Con una sola foto se queda la lata como estaba, flotando
                  sobre el fondo sin marco: una lata recortada metida en un
                  marco con fondo se ve peor que suelta. */}
              <div className="order-1 flex items-center justify-center px-8 pb-4 pt-8 md:order-2 md:p-10">
                {ventana.fotos?.length > 1 ? (
                  <div className="w-full">
                    <FotosEnMarco
                      fotos={ventana.fotos}
                      t={t}
                      proporcion={proporcionDe(ventana.ratio, "aspect-[4/3]")}
                      sizes="(min-width: 768px) 42vw, 84vw"
                    />
                  </div>
                ) : (
                  ventana.foto && (
                    <img
                      src={ventana.foto}
                      alt={ventana.nombre}
                      className="max-h-[32vh] w-auto max-w-full object-contain md:max-h-[52vh]"
                    />
                  )
                )}
              </div>
            </div>
          </>
        )}
      </Ventana>
    </>
  );
}
