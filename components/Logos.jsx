import Link from "next/link";
import { storyblokEditable } from "@storyblok/react/rsc";
import { enlace } from "@/lib/utilidades";
import GruposLogos from "./GruposLogos";

// Un muro de logos: dónde encontrar la cerveza, dicho con las marcas en vez
// de con una lista de texto.
//
// Todos los logos se dibujan del mismo alto y en un solo color. Eso es a
// propósito, y es lo que hace que un muro así se vea ordenado: los logos
// vienen de donde vienen —unos en color, otros en crema, otros con fondo—
// y puestos tal cual se ven como un tianguis. El filtro los aplana a negro
// conservando la transparencia, así que da igual de qué color llegue cada
// archivo: todos quedan parejos.
//
// El que tenga enlace se vuelve clicable y sube de opacidad al pasar el
// cursor; el que no, se queda quieto.
export default function Logos({ blok }) {
  const ancla = blok.anchor?.trim() || undefined;
  const lang = blok._idioma || "es";
  const items = (blok.items || []).filter((i) => i?.image?.filename);
  const grupos = (blok.groups || [])
    .filter((g) => g?.label && (g.items || []).some((i) => i?.image?.filename))
    .map((g) => ({ ...g, items: g.items.filter((i) => i?.image?.filename) }));

  const masInfo = enlace(blok.link, lang);

  if (!items.length && !grupos.length && !blok.title) return null;

  return (
    <section {...storyblokEditable(blok)} id={ancla} className="seccion">
      <div className="contenedor">
        {(blok.title || blok.link_label) && (
          <div className="cabecera">
            {blok.title && <h2 className="titulo-2">{blok.title}</h2>}
            {blok.link_label && masInfo && (
              <Link href={masInfo} className="boton-secundario">
                {blok.link_label}
              </Link>
            )}
          </div>
        )}

        {blok.text && (
          <p className="bajo-cabecera max-w-[68ch] whitespace-pre-line">
            {blok.text}
          </p>
        )}

        {/* Con grupos salen botones arriba —Querétaro y CDMX, resto de la
            república— y cada uno enseña su propia retícula. Sin grupos, los
            logos van todos juntos como hasta ahora. */}
        {grupos.length > 0 ? (
          <div className="bajo-cabecera">
            <GruposLogos
              etiquetaLista={blok.title || "Grupos"}
              etiquetas={grupos.map((g) => g.label)}
              paneles={grupos.map((g) => (
                <Reticula key={g._uid} items={g.items} lang={lang} />
              ))}
            />
          </div>
        ) : (
          items.length > 0 && (
            <div className="bajo-cabecera">
              <Reticula items={items} lang={lang} />
            </div>
          )
        )}
      </div>
    </section>
  );
}

// Las líneas van entre celda y celda, no alrededor: el borde de arriba y
// el de la izquierda se salen del marco y los recorta el overflow. Así
// funciona igual con dos columnas que con cuatro, sin tener que contar
// cuál celda lleva qué borde.
function Reticula({ items, lang }) {
  return (
    <div className="a-rieles overflow-hidden">
      <div className="-ml-px -mt-px grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => (
          <Celda key={item._uid} item={item} lang={lang} />
        ))}
      </div>
    </div>
  );
}

function Celda({ item, lang }) {
  const href = enlace(item.link, lang);
  const fuera = href?.startsWith("http");

  const marca = (
    <img
      src={item.image.filename}
      alt={item.name || ""}
      loading="lazy"
      // Se limita por alto Y por ancho, no solo por alto: los logos
      // apilados (Jardín, Lagerbar) son casi cuadrados y, topados por
      // altura, su texto quedaba diminuto al lado de los de un solo
      // renglón. Así cada uno crece hasta donde le toca.
      className={`h-auto max-h-[var(--logo-muro)] w-auto max-w-[72%] object-contain [filter:brightness(0)] transition-opacity duration-300 ${
        href ? "opacity-70 raton:group-hover/logo:opacity-100" : "opacity-70"
      }`}
    />
  );

  const celda =
    "flex min-h-28 items-center justify-center border-l border-t border-linea px-5 py-8 md:min-h-32 md:px-6";

  if (!href) {
    return (
      <div className={celda} title={item.name || undefined}>
        {marca}
      </div>
    );
  }

  return (
    <Link
      href={href}
      {...(fuera ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      title={item.name || undefined}
      className={`group/logo ${celda}`}
    >
      {marca}
      {/* El nombre para quien no ve el logo */}
      {item.name && <span className="sr-only">{item.name}</span>}
    </Link>
  );
}
