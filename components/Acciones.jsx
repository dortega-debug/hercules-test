import Link from "next/link";
import { enlace } from "@/lib/utilidades";

// Los botones de cualquier bloque: el principal (relleno) y el secundario
// (solo borde), en ese orden. Si solo se captura uno en Storyblok, se muestra
// ese; si no hay ninguno, no se dibuja nada.
//
// En celular van apilados a ancho completo (más fáciles de tocar) y de tableta
// en adelante lado a lado. El color lo decide el fondo: dentro de .sobre-foto
// o del pie de página toman la versión clara, sin tener que indicarlo aquí.
// "variante" es para los venues: los mismos botones, pero el color del lugar
// entra barriendo al pasar el cursor. El color no se pasa aquí, se hereda de
// la sección (--venue), así que esto solo decide si la animación va o no.
export default function Acciones({ blok, className = "", alineacion = "", variante = "" }) {
  const lang = blok._idioma;
  const principal = enlace(blok.button_link, lang);
  const secundario = enlace(blok.link, lang);
  const externo = (url) => (url?.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {});
  const venue = variante === "venue";

  const relleno = venue ? "boton boton-venue" : "boton";
  const borde = venue ? "boton-secundario boton-venue-sec" : "boton-secundario";

  // Los dos de siempre, y detrás los que marketing agregue en "Más
  // botones". Se cortan en cuatro: la fila se parte en dos renglones y a
  // partir de ahí deja de leerse como un grupo de acciones.
  const extra = (blok.botones || [])
    .filter((b) => b?.label)
    .map((b) => ({
      href: enlace(b.link, lang),
      texto: b.label,
      clase: b.estilo === "borde" ? borde : relleno,
      llave: b._uid,
    }))
    .filter((b) => b.href);

  const botones = [
    principal && blok.button_label && {
      href: principal,
      texto: blok.button_label,
      clase: relleno,
    },
    secundario && blok.link_label && {
      href: secundario,
      texto: blok.link_label,
      clase: borde,
    },
    ...extra,
  ]
    .filter(Boolean)
    .slice(0, 4);

  if (!botones.length) return null;

  return (
    <div className={`flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center ${alineacion} ${className}`}>
      {botones.map((b) => (
        <Link key={b.llave || b.texto} href={b.href} {...externo(b.href)} className={b.clase}>
          {b.texto}
        </Link>
      ))}
    </div>
  );
}
