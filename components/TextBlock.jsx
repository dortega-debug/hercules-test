import { storyblokEditable, StoryblokServerRichText } from "@storyblok/react/rsc";
import Acciones from "./Acciones";

// "normal": título a la izquierda y texto a la derecha
// "destacado": una frase grande, sin título
// "centrado": encabezado igual que el de Venues (título, línea) y el texto
//             debajo, con botones al final
export default function TextBlock({ blok }) {
  // El menú puede llevar directo a esta sección: /pagina#ancla.
  // Si está vacía, no se pone id y no pasa nada.
  const ancla = blok.anchor?.trim() || undefined;
  // Todos los estilos van entre líneas finas (arriba y abajo) para que el
  // texto quede dentro de un bloque y no "flotando" en la página.
  if (blok.style === "centrado") {
    return (
      <section {...storyblokEditable(blok)} id={ancla} className="seccion">
        <div className="contenedor">
          {/* Mismo encabezado que Venues: título a la izquierda y línea debajo */}
          {blok.title && (
            <div className="cabecera">
              <h2 className="titulo-2">{blok.title}</h2>
            </div>
          )}
          <div className="bajo-cabecera">
            {blok.body && (
              <div className="texto-apoyo max-w-[58ch] text-lg [&_h2]:titulo-3 [&_h2]:mt-8 [&_h3]:titulo-3 [&_h3]:mt-8 [&_h2+p]:mt-2 [&_h3+p]:mt-2 [&_p+p]:mt-4">
                <StoryblokServerRichText document={blok.body} />
              </div>
            )}
            <Acciones blok={blok} className="mt-6" />
          </div>
        </div>
      </section>
    );
  }

  if (blok.style === "destacado") {
    return (
      <section {...storyblokEditable(blok)} id={ancla} className="seccion">
        <div className="contenedor">
          <div className="texto-lead max-w-[32ch] [&_p+p]:mt-4">
            {blok.body && <StoryblokServerRichText document={blok.body} />}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section {...storyblokEditable(blok)} id={ancla} className="seccion">
      <div className="contenedor">
        {blok.title && (
          <div className="cabecera">
            <h2 className="titulo-2">{blok.title}</h2>
          </div>
        )}
        {blok.body && (
          <div className={`max-w-[62ch] [&_p+p]:mt-4 ${blok.title ? "bajo-cabecera" : ""}`}>
            <StoryblokServerRichText document={blok.body} />
          </div>
        )}
      </div>
    </section>
  );
}
