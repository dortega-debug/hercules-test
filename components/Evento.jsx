import Link from "next/link";
import { storyblokEditable } from "@storyblok/react/rsc";
import { encuadre, enlace, foto, srcSet } from "@/lib/utilidades";

const meses = {
  es: ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"],
  en: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"],
};

// Un evento de la cartelera: el póster arriba y debajo la fecha, el nombre,
// el lugar y la hora.
//
// El póster va en 3:4, vertical, que es como se diseñan los flyers: en 4:3
// horizontal habría que recortarlos y se perdería la mitad del cartel.
//
// Para lo que se repite cada semana (la actividad de los martes) se usa el
// campo "Día" en vez de la fecha: dice "Martes" y no cambia cada semana.
//
// La fecha se guarda en Storyblok como "2026-12-05 21:00" y aquí se parte en
// día y mes. Si falta cualquier campo, esa parte simplemente no se dibuja y
// la ficha se acomoda sola.
export default function Evento({ blok }) {
  const lang = blok._idioma || "es";
  const fecha = typeof blok.date === "string" ? blok.date.slice(0, 10).split("-") : null;
  const dia = fecha?.[2];
  const mes = fecha ? meses[lang]?.[Number(fecha[1]) - 1] : null;
  const diaSemana = blok.day?.trim();
  const href = enlace(blok.link, lang);
  const conFoto = Boolean(blok.image?.filename);
  const apunte = [blok.place, blok.time].filter(Boolean).join(" · ");

  const contenido = (
    <div className="flex flex-1 flex-col">
      {conFoto && (
        <div className="pieza aspect-[3/4] w-full overflow-hidden bg-arena">
          <img
            src={foto(blok.image, 800)}
            srcSet={srcSet(blok.image, [400, 800, 1200])}
            sizes="(min-width: 1024px) 24vw, (min-width: 768px) 32vw, 46vw"
            alt={blok.image.alt || ""}
            style={{ objectPosition: encuadre(blok.image) }}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out raton:group-hover/evento:scale-[1.04] tactil:group-active/evento:scale-[1.04]"
          />
        </div>
      )}

      <div className={`flex flex-1 flex-col ${conFoto ? "pt-4" : ""}`}>
        {diaSemana ? (
          <p className="etiqueta">{diaSemana}</p>
        ) : (
          dia && (
            <p className="flex items-baseline gap-2">
              <span className="titulo-2 leading-none">{dia}</span>
              <span className="etiqueta text-tenue">{mes}</span>
            </p>
          )
        )}

        {blok.title && <h3 className={`titulo-3 ${dia || diaSemana ? "mt-3" : ""}`}>{blok.title}</h3>}
        {apunte && <p className="etiqueta mt-2 text-tenue">{apunte}</p>}
        {blok.text && <p className="mt-2 max-w-[52ch] text-tenue">{blok.text}</p>}

        {href && blok.link_label && (
          <span className="mt-auto pt-5">
            <span className="boton">{blok.link_label}</span>
          </span>
        )}
      </div>
    </div>
  );

  return (
    <article {...storyblokEditable(blok)} className="celda-tarjeta flex flex-col">
      {href ? (
        <Link href={href} className="group/evento flex flex-1 flex-col">
          {contenido}
        </Link>
      ) : (
        contenido
      )}
    </article>
  );
}
