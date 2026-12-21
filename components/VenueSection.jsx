import { alineacionDe, proporcionDe } from "@/lib/formato";
import {
  storyblokEditable,
  StoryblokServerComponent,
} from "@storyblok/react/rsc";
import { foto, srcSet, srcSetMovil, estiloFoto } from "@/lib/utilidades";
import { variablesDeColor } from "@/lib/color";
import Acciones from "./Acciones";
import FotosEnMarco from "./FotosEnMarco";

const textos = {
  es: { foto: "Foto", fotos: "Fotos", anterior: "Anterior", siguiente: "Siguiente" },
  en: { foto: "Photo", fotos: "Photos", anterior: "Previous", siguiente: "Next" },
};

// Un venue dentro de la página de Venues. Cada uno es una sección con su
// propia ancla ("ancla" en Storyblok), para que el menú pueda llevar
// directo a él: /venues#lagerbar.
//
// La sección se arma siempre con las mismas tres piezas —banner de color,
// foto y cuadro de texto— y lo único que cambia es cómo se acomodan:
//
//   "lado"  — foto de un lado, cuadro del otro. El de siempre.
//   "banda" — foto a lo ancho de la página y el cuadro encimado sobre ella.
//
// Alternándolos, la página deja de ser ocho veces lo mismo. "invertir"
// cambia de lado dentro de cada uno, así que entre las dos opciones hay
// cuatro maneras distintas de que caiga un venue.
//
// El color del lugar se captura en Storyblok y de él sale todo: la banda,
// la tinta que se lee encima y el barrido de los botones.
//
// Todo campo es opcional: sin foto el cuadro ocupa el ancho, sin color la
// banda se queda en carbón, sin datos ni botones no quedan huecos.
// "columna" lo pone el bloque de Venues en columnas: ahí el venue va
// angosto, con todo apilado, y el aire y la retícula los pone el bloque que
// lo contiene, no cada venue por su cuenta.
export default function VenueSection({ blok, columna = false, desfase = 0 }) {
  const ancla = blok.anchor?.trim() || undefined;
  const lang = blok._idioma || "es";
  const t = textos[lang] || textos.es;
  const conLogo = Boolean(blok.logo?.filename);
  const ciudad = blok.city?.trim();
  const color = variablesDeColor(blok.color, blok.logo_color);

  // Las fotos del venue.
  //
  // Si marketing cargó varias en "Fotos", se funden una en otra como en la
  // portada. Si solo está la "Foto" de siempre, se queda fija, igual que
  // antes: así el campo viejo sigue funcionando y nadie tiene que migrar
  // nada de golpe.
  const galeria = (blok.images || []).filter((f) => f?.filename);
  const conFoto = Boolean(galeria.length || blok.image?.filename);
  const variasFotos = galeria.length > 1;
  const paraMarco = galeria.map((f) => ({
    src: foto(f, 1200),
    srcSet: srcSet(f, [600, 1000, 1400]),
    alt: f.alt || "",
    estilo: estiloFoto(f),
  }));
  const filas = blok.rows?.filter(Boolean) || [];
  const invertir = blok.invert === true || blok.invert === "true";

  // El layout a lo ancho se apoya en la foto: sin foto no hay banda que
  // poner, así que ese venue cae en el acomodo de siempre aunque esté
  // marcado "banda". En columna no aplica ninguno de los dos: ahí todo va
  // apilado, que es lo único que cabe en media página.
  const aLoAncho = !columna && blok.layout === "banda" && conFoto;

  // La foto. Solo cambia de proporción y de tamaño pedido según cuánto
  // espacio le toca: toda la página, media, o una columna.
  // La proporción la elige Storyblok; si no eligieron, la de siempre de
  // este acomodo: panorámica cuando la foto va a todo lo ancho, 4:3 cuando
  // comparte renglón con el cuadro de texto.
  const proporcion = proporcionDe(
    blok.ratio,
    aLoAncho ? "aspect-[4/3] sm:aspect-[21/9]" : "aspect-[4/3]",
  );
  const medidas = aLoAncho
    ? "92vw"
    : "(min-width: 768px) 46vw, 92vw";

  // En el acomodo de lado la foto además rellena su columna, igual que el
  // cuadro rellena la suya. Las dos cosas juntas son lo que cierra el
  // renglón venga lo que venga:
  //
  //   foto más alta que el cuadro  → manda la foto, el cuadro se estira
  //   cuadro más alto que la foto  → manda el cuadro, la foto se estira
  //
  // "h-full" solo hace algo cuando la columna de al lado es la más alta;
  // mientras la foto sea la que manda, conserva exacta la proporción que
  // eligieron en Storyblok. Cuando sí estira, recorta lo mínimo y lo hace
  // respetando el punto focal de la foto, no el centro a ciegas.
  //
  // En celular no aplica: ahí van apilados y cada uno mide lo suyo. Y en
  // banda o en columna tampoco, que esos no son dos columnas parejas.
  const proporcionFoto =
    aLoAncho || columna ? proporcion : `${proporcion} md:h-full`;

  const fotos = !conFoto ? null : variasFotos ? (
    <FotosEnMarco
      fotos={paraMarco}
      t={t}
      // Sin cambio automático: aquí la gente mira las fotos del lugar con
      // calma y que se le vaya la que estaba viendo estorba. Se pasan
      // deslizando o tocando los puntos.
      espera={0}
      proporcion={proporcionFoto}
      sizes={medidas}
      desfase={desfase}
    />
  ) : (
    <picture className="contents">
      {blok.image_mobile?.filename && (
        <source
          media="(max-width: 767px)"
          srcSet={srcSetMovil(blok.image_mobile)}
          sizes="100vw"
        />
      )}
      <img
        src={foto(galeria[0] || blok.image, 1600)}
        srcSet={srcSet(galeria[0] || blok.image, [600, 1000, 1400, 1800])}
        sizes={medidas}
        alt={(galeria[0] || blok.image)?.alt || ""}
        style={estiloFoto(galeria[0] || blok.image, blok.image_mobile)}
        loading="lazy"
        className={`[object-position:var(--pos-movil)] md:[object-position:var(--pos)] pieza w-full object-cover ${proporcionFoto}`}
      />
    </picture>
  );

  // El cuadro de texto: lo que se cuenta del lugar, sus datos y sus botones.
  // El logo no va aquí: vive arriba, en el banner, haciendo de título.
  const datos =
    filas.length > 0 ? (
      <dl className="@container">
        {filas.map((fila) => (
          <StoryblokServerComponent blok={fila} key={fila._uid} />
        ))}
      </dl>
    ) : null;

  // "conDatos" va en falso en el layout a lo ancho: ahí los datos salen del
  // cuadro y se van a la columna de al lado. El cuadro queda corto, que es
  // lo que le permite encimarse sobre la foto sin colgar media página.
  const texto = blok.text ? (
    <p className="max-w-[56ch] whitespace-pre-line">{blok.text}</p>
  ) : null;

  // "ranuras" es para las columnas: las tres piezas del cuadro salen
  // siempre, cada una en su hueco, aunque alguna venga vacía. Así el texto,
  // los datos y los botones caen en el mismo renglón de la retícula en
  // todas las columnas. Fuera de las columnas no hace falta y
  // se dibuja solo lo que hay, sin divs de relleno.
  const cuadro = (conDatos, extra = "", ranuras = false) => {
    const losDatos = conDatos && datos ? datos : null;
    const botones = <Acciones blok={blok} variante="venue" />;

    if (ranuras) {
      return (
        <div className={`caja-venue ${extra}`}>
          <div>{texto}</div>
          <div className="mt-6">{losDatos}</div>
          <div className="mt-6 self-end">{botones}</div>
        </div>
      );
    }

    // En pantalla grande el cuadro se estira hasta donde llega la foto de
    // al lado, y los botones se van al fondo. Sin esto el cuadro mide lo
    // que miden sus textos y debajo queda un hueco blanco del alto de la
    // foto, que es justo lo que se veía. En celular no aplica: ahí la foto
    // va arriba y el cuadro abajo, cada uno con su alto.
    return (
      <div className={`caja-venue flex flex-col ${extra}`}>
        {texto}
        {losDatos && <div className={texto ? "mt-6" : ""}>{losDatos}</div>}
        <div className="mt-6 md:mt-auto md:pt-6">{botones}</div>
      </div>
    );
  };

  // El banner y la bajada son iguales en los tres casos.
  //
  // El banner lleva el nombre sobre el color del lugar. La bajada se queda
  // fuera, sobre el fondo claro, porque es texto chico y así su contraste
  // no depende del color que capturen en Storyblok.
  const banda = (conLogo || blok.name || ciudad) && (
        <div className={`banda-venue ${columna ? "h-full" : ""}`}>
          {/* El logo ES el título cuando el venue lo tiene: es su firma y se
              reconoce antes de leer. El nombre va en el "alt", así que para
              un lector de pantalla y para Google la sección sigue teniendo
              su encabezado de siempre.

              El filtro lo aplana al color que se lee sobre la banda —negro
              o hueso, según el contraste del color del lugar—, porque los
              archivos vienen en hueso y sobre un banner claro se perderían. */}
          <h2 className={columna ? "titulo-3" : "titulo-2"}>
            {conLogo ? (
              <img
                src={blok.logo.filename}
                alt={blok.name || ""}
                className={`w-auto max-w-[min(100%,22rem)] object-contain [filter:var(--venue-filtro,brightness(0)_invert(1))] ${
                  columna ? "h-[var(--logo-caja)]" : "h-[var(--logo-titulo)]"
                }`}
              />
            ) : (
              blok.name
            )}
          </h2>

          {/* La ciudad, chica y pegada a la derecha del recuadro.
              "ml-auto" la empuja hasta la orilla sin tocar el CSS de la
              banda, que ya es flex.

              Blanca siempre, como los logos y por la misma razón: el
              cliente prefiere verlas parejas y ajustar después los colores
              de venue donde se pierdan. Al principio heredaba la tinta
              calculada del banner —negra sobre los colores claros, hueso
              sobre los oscuros—, que se lee mejor pero dejaba la ciudad
              negra junto a un logo blanco en el mismo recuadro.

              Ojo: sobre un color claro el blanco casi no se ve. Eso es
              decisión suya, no descuido.

              Vacío no deja hueco: ni el espacio ni el margen existen. */}
          {ciudad && (
            <span className="etiqueta ml-auto shrink-0 self-center pl-4 text-crema">
              {ciudad}
            </span>
          )}
        </div>
  );

  const bajada = blok.tagline && (
    <p className={`texto-apoyo mt-4 max-w-[46ch] text-tenue ${alineacionDe(blok.align)}`}>
      {blok.tagline}
    </p>
  );

  // Las dos piezas de arriba, juntas, para el venue que va a toda la página
  const encabezado = (
    <>
      {banda}
      {bajada}
    </>
  );

  // En columna todo va apilado: banner, bajada, foto y cuadro, uno bajo
  // otro. No hay retícula propia ni contenedor —los pone el bloque de
  // columnas— ni relleno de sección, que si no cada venue abriría su propio
  // aire dentro de la columna y se descuadraría contra el de al lado.
  //
  // Las seis piezas van cada una en su renglón de la retícula del bloque
  // ("subgrid"), así que el banner, la bajada, la foto, el texto, los datos
  // y los botones quedan a la misma altura en todas las columnas aunque un
  // logo sea más alto que el de al lado. El cuadro abarca los tres últimos
  // renglones sin dejar de ser una sola pieza con su borde.
  //
  // Si el navegador no entendiera "subgrid", cada renglón se mide solo: las
  // columnas se ven igual de bien, nada más que sin cuadrar entre ellas.
  if (columna) {
    return (
      <section
        {...storyblokEditable(blok)}
        id={ancla}
        style={color}
        className="grid md:row-span-6 md:grid-rows-subgrid"
      >
        <div>{banda}</div>
        <div>{bajada}</div>
        <div className={conFoto ? "bajo-cabecera" : ""}>{fotos}</div>
        {cuadro(true, "mt-6 grid md:row-span-3 md:grid-rows-subgrid", true)}
      </section>
    );
  }

  return (
    <section
      {...storyblokEditable(blok)}
      id={ancla}
      style={color}
      // El hueco bajo el menú fijo ya lo pone "scroll-padding-top" en el
      // html; no hace falta margen aquí, y si se pusiera se sumarían.
      className="seccion"
    >
      <div className="contenedor">
        {encabezado}

        {aLoAncho ? (
          // Foto a todo lo ancho y, debajo, dos columnas desparejas: el
          // cuadro ancho de un lado y los datos en una columna angosta del
          // otro.
          //
          // Nada se encima: lo de arriba termina donde termina y lo de
          // abajo arranca en su propia línea, como cualquier otro bloque
          // del sitio.
          <div className="bajo-cabecera">
            {fotos}
            <div className="mt-6 grid gap-6 md:mt-10 md:grid-cols-12 md:gap-10">
              <div
                className={
                  invertir
                    ? "md:col-span-7 md:col-start-6"
                    : "md:col-span-7 md:col-start-1"
                }
              >
                {cuadro(false)}
              </div>
              {datos && (
                <div
                  className={
                    invertir
                      ? "md:col-span-4 md:col-start-1 md:row-start-1"
                      : "md:col-span-4 md:col-start-9 md:row-start-1"
                  }
                >
                  {datos}
                </div>
              )}
            </div>
          </div>
        ) : (
          // Foto de un lado, cuadro del otro. En celular la foto va arriba.
          <div
            className={`bajo-cabecera grid gap-6 md:gap-10 ${
              conFoto ? "md:grid-cols-2" : ""
            }`}
          >
            {conFoto && <div className={invertir ? "md:order-2" : ""}>{fotos}</div>}
            <div className={invertir ? "md:order-1" : ""}>{cuadro(true, "md:h-full")}</div>
          </div>
        )}
      </div>
    </section>
  );
}
