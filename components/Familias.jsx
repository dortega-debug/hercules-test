import { storyblokEditable, StoryblokServerComponent } from "@storyblok/react/rsc";
import { anclaFamilia, colorDeFamilia, nombreFamilia } from "@/lib/familias";
import Acciones from "./Acciones";
import Leyenda from "./Leyenda";

import { alineacionDe } from "@/lib/formato";
// Las familias de cerveza, con su menú arriba.
//
// El menú no se escribe aparte: se arma solo con las familias que haya
// adentro, así nunca queda un enlace apuntando a una familia que ya no
// existe. Cada enlace lleva a su sección dentro de la misma página.
export default function Familias({ blok }) {
  // El menú puede llevar directo a esta sección: /pagina#ancla.
  // Si está vacía, no se pone id y no pasa nada.
  const ancla = blok.anchor?.trim() || undefined;
  const lang = blok._idioma || "es";
  const familias = (blok.items || []).filter(Boolean);
  if (!familias.length) return null;

  const enlaces = familias
    .map((f) => ({
      ancla: anclaFamilia(f),
      nombre: nombreFamilia(f.family, lang, f.name),
      color: colorDeFamilia(f),
    }))
    .filter((f) => f.ancla && f.nombre);

  return (
    <div {...storyblokEditable(blok)}>
      <section id={ancla} className="seccion">
        <div className="contenedor">
          {(blok.title || blok.intro) && (
            <div className="cabecera">
              {blok.title && <h2 className="titulo-2">{blok.title}</h2>}
              {blok.intro && <p className={`texto-apoyo max-w-[52ch] text-tenue ${alineacionDe(blok.align)}`}>{blok.intro}</p>}
            </div>
          )}

          {/* Menú de familias: en celular se desliza de lado en vez de
              apilarse, para que no empuje el contenido hacia abajo. */}
          <nav
            aria-label={blok.title || "Familias"}
            className={`a-rieles overflow-x-auto px-5 [scrollbar-width:none] md:px-8 lg:px-12 ${
              blok.title || blok.intro ? "bajo-cabecera" : ""
            }`}
          >
            <ul className="flex w-max gap-2">
              {enlaces.map((f) => (
                <li key={f.ancla}>
                  <a
                    href={`#${f.ancla}`}
                    style={{ "--familia": f.color }}
                    className="etiqueta flex min-h-11 items-center gap-2 rounded-full border border-linea px-4 transition-colors duration-200 hover:border-carbon"
                  >
                    <span aria-hidden="true" className="punto-familia" />
                    {f.nombre}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* La leyenda de los iconos, debajo del menú de familias: ahí
              explica de una vez qué significan los que luego salen en la
              vista rápida de cada cerveza. */}
          {blok.legend?.length > 0 && (
            <div className="mt-7">
              <Leyenda blok={{ items: blok.legend }} />
            </div>
          )}

          <Acciones blok={blok} className="mt-8" />
        </div>
      </section>

      {familias.map((f) => (
        <StoryblokServerComponent blok={{ ...f, _idioma: lang }} key={f._uid} />
      ))}
    </div>
  );
}
