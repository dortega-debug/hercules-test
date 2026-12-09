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

  const botones = [
    principal && blok.button_label && {
      href: principal,
      texto: blok.button_label,
      clase: venue ? "boton boton-venue" : "boton",
    },
    secundario && blok.link_label && {
      href: secundario,
      texto: blok.link_label,
      clase: venue ? "boton-secundario boton-venue-sec" : "boton-secundario",
    },
  ].filter(Boolean);

  if (!botones.length) return null;

  return (
    <div className={`flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center ${alineacion} ${className}`}>
      {botones.map((b) => (
        <Link key={b.texto} href={b.href} {...externo(b.href)} className={b.clase}>
          {b.texto}
        </Link>
      ))}
    </div>
  );
}
