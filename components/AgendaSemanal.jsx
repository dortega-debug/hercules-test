import { storyblokEditable } from "@storyblok/react/rsc";
import { encuadre, foto, srcSet } from "@/lib/utilidades";
import Carril from "./Carril";

import { alineacionDe, proporcionDe } from "@/lib/formato";
const textos = {
  es: { agenda: "Agenda", sinPrograma: "Sin programa fijo", anterior: "Anterior", siguiente: "Siguiente" },
  en: { agenda: "Weekly schedule", sinPrograma: "Nothing scheduled", anterior: "Previous", siguiente: "Next" },
};

// Los siete días, en orden, con las formas en que puede venir escrito el día
// en Storyblok. Marketing escribe "Lunes", "lunes" o "Monday" y todas caen
// en el mismo sitio; el campo "Día de la semana" lo deja fijo sin depender
// de cómo lo escribieron.
const DIAS = [
  { clave: "lun", es: "Lunes", en: "Monday", alias: ["lunes", "lun", "monday", "mon"] },
  { clave: "mar", es: "Martes", en: "Tuesday", alias: ["martes", "mar", "tuesday", "tue"] },
  { clave: "mie", es: "Miércoles", en: "Wednesday", alias: ["miercoles", "mie", "wednesday", "wed"] },
  { clave: "jue", es: "Jueves", en: "Thursday", alias: ["jueves", "jue", "thursday", "thu"] },
  { clave: "vie", es: "Viernes", en: "Friday", alias: ["viernes", "vie", "friday", "fri"] },
  { clave: "sab", es: "Sábado", en: "Saturday", alias: ["sabado", "sab", "saturday", "sat"] },
  { clave: "dom", es: "Domingo", en: "Sunday", alias: ["domingo", "dom", "sunday", "sun"] },
];

const sinAcentos = (s) =>
  String(s || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function claveDelDia(ev) {
  if (ev.weekday && DIAS.some((d) => d.clave === ev.weekday)) return ev.weekday;
  const escrito = sinAcentos(ev.day);
  return DIAS.find((d) => d.alias.includes(escrito))?.clave || null;
}

// La agenda de la semana: un bloque por día, en la misma retícula que las
// demás fichas del sitio —sin separación entre ellos y con una línea
// vertical de por medio—.
//
// La misma pieza sirve de las dos maneras sin decidir nada: en pantalla
// ancha los siete días caben de una, así que es una retícula fija y las
// flechas ni aparecen; conforme la pantalla se angosta van cabiendo menos y
// se vuelve un carrusel que se desliza con el dedo. En el teléfono se ven
// dos días y medio y se pasa la semana deslizando.
//
// Los siete días salen siempre, aunque estén vacíos: una agenda a la que le
// faltan días no se lee como agenda, se lee como una lista incompleta.
export default function AgendaSemanal({ blok }) {
  const ancla = blok.anchor?.trim() || undefined;
  const lang = blok._idioma || "es";
  const t = textos[lang] || textos.es;

  const eventos = (blok.items || []).filter(Boolean);
  const porDia = Object.fromEntries(DIAS.map((d) => [d.clave, []]));
  const sueltos = [];
  for (const ev of eventos) {
    const clave = claveDelDia(ev);
    if (clave) porDia[clave].push(ev);
    else sueltos.push(ev);
  }

  // Solo salen los días con algo cargado. Si borran el jueves, el jueves
  // desaparece: antes quedaba su recuadro con un "sin programa fijo", que
  // ocupa el mismo espacio que un día con actividad y hace ver la semana
  // más vacía de lo que está.
  const conPrograma = DIAS.filter((d) => porDia[d.clave].length > 0);

  // Las columnas se ajustan a los días que quedaron, con un mínimo de
  // cuatro: con uno o dos días a ancho completo, cada bloque sería una
  // foto enorme, fuera de escala con el resto del sitio.
  const cuantos = conPrograma.length + (sueltos.length > 0 ? 1 : 0);
  const columnas = Math.min(7, Math.max(4, cuantos));
  const ANCHOS = {
    4: "sm:[&>*]:w-1/3 md:[&>*]:w-1/4 lg:[&>*]:w-1/4",
    5: "sm:[&>*]:w-1/3 md:[&>*]:w-1/4 lg:[&>*]:w-1/5",
    6: "sm:[&>*]:w-1/3 md:[&>*]:w-1/4 lg:[&>*]:w-1/5 xl:[&>*]:w-1/6",
    7: "sm:[&>*]:w-1/3 md:[&>*]:w-1/4 lg:[&>*]:w-1/5 xl:[&>*]:w-1/7",
  };

  // Sin nada cargado la sección se queda con su título y una línea que dice
  // qué pasa, en vez de desaparecer y dejar un hueco en la página.
  const vacia = eventos.length === 0;

  const bloque = (etiqueta, lista, k) => (
    <article key={k} className="celda-tarjeta flex flex-col">
      <p className="etiqueta">{etiqueta}</p>
      {lista.length ? (
        <div className="mt-4 space-y-5">
          {lista.map((ev, i) => (
            <div key={ev._uid || i} {...storyblokEditable(ev)}>
              {/* La foto es opcional: la actividad que la tenga la enseña y
                  la que no, arranca directo con la hora. No se reserva
                  hueco para la que falta —un marco vacío se lee peor que no
                  tener foto— y, como los bloques se estiran al alto del más
                  alto, la fila sigue pareja aunque solo algunos días tengan
                  una. */}
              {ev.image?.filename && (
                <div
                  className={`pieza mb-3 w-full overflow-hidden bg-arena ${proporcionDe(blok.ratio, "aspect-[3/4]")}`}
                >
                  <img
                    src={foto(ev.image, 600)}
                    srcSet={srcSet(ev.image, [300, 500, 800])}
                    sizes="(min-width: 1280px) 15vw, (min-width: 768px) 24vw, 40vw"
                    alt={ev.image.alt || ""}
                    style={{ objectPosition: encuadre(ev.image) }}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              {ev.time && <p className="etiqueta text-tenue tabular-nums">{ev.time}</p>}
              <p className="mt-1 font-medium">{ev.title}</p>
              {ev.place && <p className="texto-apoyo mt-1 text-tenue">{ev.place}</p>}
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-tenue">{t.sinPrograma}</p>
      )}
    </article>
  );

  const cabecera = (
    <>
      {blok.title && <h2 className="titulo-2">{blok.title}</h2>}
      {blok.intro && <p className={`texto-apoyo max-w-[52ch] text-tenue ${alineacionDe(blok.align)}`}>{blok.intro}</p>}
    </>
  );

  if (vacia) {
    return (
      <section {...storyblokEditable(blok)} id={ancla} className="seccion">
        <div className="contenedor">
          <div className="cabecera">
            <div className="flex flex-1 flex-wrap items-center justify-between gap-x-8 gap-y-3">{cabecera}</div>
          </div>
          <p className="bajo-cabecera text-tenue">{t.sinPrograma}</p>
        </div>
      </section>
    );
  }

  return (
    <section {...storyblokEditable(blok)} id={ancla} className={`seccion ${blok.note ? "" : "pb-0!"}`}>
      <Carril
        cabecera={cabecera}
        etiqueta={blok.title || t.agenda}
        anterior={t.anterior}
        siguiente={t.siguiente}
        // Dos días y medio en el teléfono, siete de golpe en pantalla ancha.
        // La última lleva línea a la derecha para que la fila cierre, que
        // aquí siempre hay siete y el renglón se llena.
        anchos={`[&>*]:w-[40%] [&>*]:shrink-0 [&>*]:snap-start ${ANCHOS[columnas]} [&>*+*]:border-l ${
          cuantos >= columnas ? "[&>*:last-child]:border-r" : ""
        }`}
      >
        {conPrograma.map((d) => bloque(lang === "en" ? d.en : d.es, porDia[d.clave], d.clave))}
        {/* Lo que no cayó en ningún día —"Entre semana", "Fin de semana"—
            no se tira: va al final con el texto que escribieron */}
        {sueltos.length > 0 && bloque(sueltos[0].day || t.agenda, sueltos, "sueltos")}
      </Carril>
      {blok.note && (
        <div className="contenedor">
          <div aria-hidden="true" className="a-rieles border-t border-linea" />
          <p className="texto-apoyo mt-6 max-w-[60ch] text-tenue">{blok.note}</p>
        </div>
      )}
    </section>
  );
}
