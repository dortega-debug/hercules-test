import Link from "next/link";
import { storyblokEditable } from "@storyblok/react/rsc";
import { enlace, foto, srcSet, estiloFoto } from "@/lib/utilidades";
import { proporcionDe } from "@/lib/formato";
import TextoLargo from "./TextoLargo";
import FotosEnMarco from "./FotosEnMarco";

// Tarjeta de foto con la información al pie.
//
// Es la del boceto: la foto manda y debajo, en una banda, va lo que hay
// que decir. A diferencia de las fichas de evento o de cerveza, esta no
// vive en una celda de la retícula: es una pieza suelta, con su esquina
// redondeada y su borde, que se recorre de lado. Ese cambio de ritmo es
// justo para lo que sirve — rompe la cuadrícula sin romper el estilo.
//
// Todo campo es opcional. Sin texto queda una foto con título; sin foto,
// una tarjeta de puro texto. En los dos casos se acomoda sola.
const textos = {
  es: { verMas: "Ver más", verMenos: "Ver menos", foto: "Foto", fotos: "Fotos", anterior: "Anterior", siguiente: "Siguiente" },
  en: { verMas: "See more", verMenos: "See less", foto: "Photo", fotos: "Photos", anterior: "Previous", siguiente: "Next" },
};

export default function TarjetaFoto({ blok }) {
  const t = textos[blok._idioma] || textos.es;
  const lang = blok._idioma || "es";
  const href = enlace(blok.link, lang);
  const fuera = href?.startsWith("http");
  // Una foto o varias. La galería usa el mismo motor que la portada y las
  // fotos de venue, así que se comporta igual en todo el sitio en vez de
  // ser una tercera versión parecida.
  const sueltas = (blok.images || []).filter((f) => f?.filename);
  const galeria = sueltas.length > 1;
  const laFoto = blok.image?.filename ? blok.image : sueltas[0];
  const conFoto = Boolean(laFoto?.filename) || galeria;


  const proporcion = proporcionDe(blok.ratio, "aspect-[4/3]");

  const cuerpo = (
    <>
      {conFoto && (
        // La foto no llega a la orilla: deja el mismo aire que cualquier
        // otra foto dentro de una tarjeta en el sitio (--espacio-tarjeta) y
        // lleva su propio marco. Así se lee como una pieza puesta dentro de
        // la tarjeta, no como una tarjeta que es una foto.
        <div className="p-[var(--espacio-tarjeta)] pb-0">
          {galeria ? (
            <FotosEnMarco
              fotos={sueltas.map((f) => ({
                src: foto(f, 900),
                srcSet: srcSet(f, [400, 700, 1000]),
                alt: f.alt || "",
                estilo: estiloFoto(f),
              }))}
              t={t}
              proporcion={proporcion}
              sizes="(min-width: 1024px) 28vw, (min-width: 640px) 43vw, 72vw"
              // Solo se mueve la tarjeta que se está mirando. Antes se
              // movían todas, escalonadas para que no parpadearan a la vez,
              // pero repartir el desorden no lo quita: con tres o cuatro
              // galerías en la misma pantalla cambiando a destiempo, la
              // sección entera se siente inquieta.
              soloEnFoco
            />
          ) : (
            <div className={`pieza w-full bg-arena ${proporcion}`}>
              <img
                src={foto(laFoto, 900)}
                srcSet={srcSet(laFoto, [400, 700, 1000])}
                sizes="(min-width: 1024px) 28vw, (min-width: 640px) 43vw, 72vw"
                alt={laFoto.alt || ""}
                style={estiloFoto(laFoto)}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 ease-out raton:group-hover/tarjeta:scale-[1.04] tactil:group-active/tarjeta:scale-[1.04]"
              />
            </div>
          )}
        </div>
      )}

      {/* El pie: lo que la foto no alcanza a decir. Mismo aire que la foto,
          así que el texto arranca justo bajo la orilla izquierda del marco */}
      <div className="flex flex-1 flex-col p-[var(--espacio-tarjeta)]">
        {blok.label && <p className="etiqueta text-tenue">{blok.label}</p>}
        {blok.title && (
          <h3 className={`titulo-3 ${blok.label ? "mt-1.5" : ""}`}>
            {blok.title}
          </h3>
        )}
        {blok.text && (
          // Recortado a cuatro renglones, con "Ver más" si sobra. Un pie
          // largo estiraba la tarjeta y, como todas se emparejan al alto de
          // la más alta, estiraba la fila entera.
          <div className="mt-2 flex flex-col">
            <TextoLargo
              renglones={4}
              verMas={t.verMas}
              verMenos={t.verMenos}
              className="texto-apoyo text-tenue"
            >
              {blok.text}
            </TextoLargo>
          </div>
        )}
        {href && blok.link_label && (
          <span className="mt-auto pt-[var(--espacio-tarjeta)]">
            <span className="boton">{blok.link_label}</span>
          </span>
        )}
      </div>
    </>
  );

  // La pieza entera: borde fino y esquina redondeada, como las fotos del
  // sitio. Dentro va otro marco igual, el de la foto.
  //
  // Sin "h-full" a propósito: la tarjeta se estira sola hasta el alto de la
  // más alta del carrete, que es como se parejan entre ellas. Un alto del
  // 100% no sirve aquí —el carrete no tiene alto fijo del que sacar ese
  // porcentaje— y lo que hacía era justo lo contrario: dejar que cada
  // tarjeta midiera lo que midiera su texto.
  const marco =
    "pieza flex flex-col overflow-hidden border border-linea bg-crema transition-colors duration-300";

  if (!href) {
    return (
      <article {...storyblokEditable(blok)} className={marco}>
        {cuerpo}
      </article>
    );
  }

  // La tarjeta entera se puede picar, pero el enlace NO envuelve al
  // contenido: va encima, como una capa que la cubre toda.
  //
  // Antes sí lo envolvía, y eso rompía el botón "Ver más": un <button>
  // dentro de un <a> es HTML inválido, así que al cargar la página el
  // navegador reacomoda el DOM, React ya no reconoce lo que pintó y el
  // botón se queda sin su manejador. Picarlo navegaba en vez de desplegar.
  //
  // Con el enlace encima, lo que tenga que responder al dedo —el "Ver
  // más"— se sube por arriba de esa capa y funciona normal.
  return (
    <article
      {...storyblokEditable(blok)}
      className={`group/tarjeta relative flex ${marco} raton:hover:border-carbon/30`}
    >
      {cuerpo}
      <Link
        href={href}
        {...(fuera ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="absolute inset-0 z-10"
      >
        {/* Para quien navega con lector de pantalla: el enlace necesita un
            nombre, y el título de la tarjeta es el que corresponde. */}
        <span className="sr-only">{blok.title || blok.link_label || ""}</span>
      </Link>
    </article>
  );
}
