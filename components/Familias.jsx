import { storyblokEditable, StoryblokServerComponent } from "@storyblok/react/rsc";
import { anclaFamilia, colorDeFamilia, nombreFamilia } from "@/lib/familias";
import Acciones from "./Acciones";
import Leyenda from "./Leyenda";
import TarjetaFoto from "./TarjetaFoto";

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

  // Dos formas de presentar lo que hay dentro:
  //
  //   · secciones (lo de siempre): cada familia abre su propia sección, con
  //     su pleca de color y su carrusel. Es lo que necesitan las seis
  //     familias de cerveza, que traen muchas cervezas cada una.
  //   · tarjetas: las familias se quedan DENTRO de esta sección, una tarjeta
  //     cada una. Para grupos chicos como "Otras bebidas fermentadas", donde
  //     dar sección propia a dos bebidas las hace ver más grandes de lo que
  //     son y alarga la página sin necesidad.
  const comoTarjetas = blok.display === "tarjetas";

  // Cada familia, traducida a lo que espera la tarjeta con foto. Se
  // reutiliza esa y no una nueva para que herede el marco, la proporción
  // elegible y el "Ver más" sin duplicar nada.
  const aTarjeta = (f) => ({
    _uid: f._uid,
    component: "tarjeta_foto",
    _idioma: lang,
    // La foto sale de las que ya tiene la familia: primero las sueltas,
    // y si no, la de su primera tarjeta.
    image: (f.images || []).find((i) => i?.filename) || (f.cards || [])[0]?.image,
    title: nombreFamilia(f.family, lang, f.name),
    text: f.text,
    link_label: f.link_label,
    link: f.link,
    ratio: f.ratio,
  });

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
              apilarse, para que no empuje el contenido hacia abajo.
              En modo tarjetas no se pone: llevaría a secciones que ya no
              existen, porque las familias se quedan aquí dentro. */}
          {!comoTarjetas && (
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
          )}

          {comoTarjetas && (
            <div className="bajo-cabecera grid gap-[var(--espacio-linea)] sm:grid-cols-2">
              {familias.map((f) => (
                <TarjetaFoto key={f._uid} blok={aTarjeta(f)} />
              ))}
            </div>
          )}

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

      {!comoTarjetas &&
        familias.map((f) => (
          <StoryblokServerComponent blok={{ ...f, _idioma: lang }} key={f._uid} />
        ))}
    </div>
  );
}
