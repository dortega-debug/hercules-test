import { storyblokEditable, StoryblokServerRichText } from "@storyblok/react/rsc";

import { alineacionDe } from "@/lib/formato";

// Secciones plegables, para textos largos que se consultan por partes:
// términos y condiciones, aviso de privacidad, preguntas frecuentes.
//
// Por qué plegado y no de corrido: a estas páginas nadie llega a leerlas
// enteras. Se llega buscando una cosa —si hacen envíos, cómo cancelar, qué
// datos guardan— y con dieciséis apartados seguidos encontrarla obliga a
// recorrer tres pantallas. Plegado, el índice entero cabe de un vistazo.
//
// Va con <details> y <summary> del propio navegador, no con JavaScript:
//   · funciona con teclado y con lector de pantalla sin que hagamos nada,
//   · se puede buscar con Ctrl+F dentro de la página,
//   · se imprime abierto,
//   · y si el JavaScript falla, sigue abriendo y cerrando.
//
// La línea fina entre apartados y la tipografía son las mismas del resto
// del sitio: es una página más, no una isla con su propio aspecto.
export default function Acordeon({ blok }) {
  const ancla = blok.anchor?.trim() || undefined;
  const items = (blok.items || []).filter((i) => i?.pregunta);

  if (!items.length && !blok.title) return null;

  return (
    <section {...storyblokEditable(blok)} id={ancla} className="seccion">
      <div className="contenedor">
        {(blok.title || blok.intro) && (
          <div className="cabecera">
            {blok.title && <h2 className="titulo-2">{blok.title}</h2>}
            {blok.intro && (
              <p className={`texto-apoyo max-w-[52ch] text-tenue ${alineacionDe(blok.align)}`}>
                {blok.intro}
              </p>
            )}
          </div>
        )}

        {items.length > 0 && (
          <div className="bajo-cabecera border-t border-linea">
            {items.map((item) => (
              <details
                key={item._uid}
                {...storyblokEditable(item)}
                className="group/apartado border-b border-linea"
                // El primero abierto da a entender de un vistazo que esto
                // se despliega; si todos empiezan cerrados, más de uno lo
                // lee como una lista de títulos muertos.
                open={item.abierto || undefined}
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left [&::-webkit-details-marker]:hidden">
                  <span className="titulo-3 flex-1">{item.pregunta}</span>
                  {/* El signo gira a "×" al abrir. Va en un cuadro de 24 px
                      para que en celular se pueda picar sin precisión. */}
                  <span
                    aria-hidden="true"
                    className="grid size-6 shrink-0 place-items-center text-xl leading-none transition-transform duration-300 ease-out group-open/apartado:rotate-45"
                  >
                    +
                  </span>
                </summary>
                {/* Separación entre párrafos y viñetas con sangría: el
                    texto rico llega sin estilo propio, y estos apartados
                    llevan listas —los datos que se recopilan, a quién se
                    transfieren— que sin esto saldrían como un ladrillo. */}
                {item.respuesta && (
                  <div className="max-w-[68ch] pb-7 pr-10 text-tenue [&_a]:underline [&_a]:underline-offset-2 [&_li]:mt-1.5 [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_p+p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
                    <StoryblokServerRichText document={item.respuesta} />
                  </div>
                )}
              </details>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
