import Link from "next/link";
import { storyblokEditable, StoryblokServerComponent } from "@storyblok/react/rsc";
import { enlace } from "@/lib/utilidades";

// Datos prácticos: horarios, dirección, capacidad...
// Mismo encabezado que el resto del sitio: título a la izquierda, el botón a
// la derecha y una línea fina debajo que lo separa de los datos.
export default function Details({ blok }) {
  // El menú puede llevar directo a esta sección: /pagina#ancla.
  // Si está vacía, no se pone id y no pasa nada.
  const ancla = blok.anchor?.trim() || undefined;
  const href = enlace(blok.link);
  const externo = href?.startsWith("http");
  return (
    <section {...storyblokEditable(blok)} id={ancla} className="seccion">
      <div className="contenedor">
        {(blok.title || (href && blok.link_label)) && (
          <div className="cabecera">
            {blok.title && <h2 className="titulo-2">{blok.title}</h2>}
            {href && blok.link_label && (
              <Link
                href={href}
                {...(externo && { target: "_blank", rel: "noopener noreferrer" })}
                className="boton"
              >
                {blok.link_label}
              </Link>
            )}
          </div>
        )}
        <dl className="@container bajo-cabecera">
          {blok.rows?.map((fila) => (
            <StoryblokServerComponent blok={fila} key={fila._uid} />
          ))}
        </dl>
      </div>
    </section>
  );
}
