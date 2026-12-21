import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import { enlace } from "@/lib/utilidades";

// Los íconos oficiales de cada red.
//
// No vienen dibujados en el código: las marcas de Instagram y Facebook son
// suyas, y además cada quien publica su archivo oficial y lo cambia cada
// tanto. En cuanto se guarden en public/redes/instagram.svg y
// public/redes/facebook.svg, los botones los usan solos. Mientras no estén,
// el botón enseña las siglas, que se ve igual de ordenado.
//
// Se dibujan tal cual vienen, sin recolorear. Es a propósito: las reglas de
// marca de Facebook prohíben cambiarle el color al logo, y publican una
// versión blanca justo para fondos oscuros como este pie. Por eso hay que
// guardar las versiones BLANCAS de los dos archivos: una negra aquí no se
// vería. Instagram sí permite teñir su glifo de un color sólido, pero se
// trata igual que el otro para que los dos botones se comporten parejo.
const ICONOS = Object.fromEntries(
  [
    ["Instagram", "/redes/instagram.svg"],
    ["Facebook", "/redes/facebook.svg"],
    ["TikTok", "/redes/tiktok.svg"],
  ].filter(([, ruta]) => {
    try {
      return fs.existsSync(path.join(process.cwd(), "public", ruta));
    } catch {
      return false;
    }
  }),
);

// El arroba sale de la propia dirección de Instagram, para que no haya que
// escribirlo en dos lados: instagram.com/cchercules -> @cchercules
function arrobaDe(url) {
  if (!url) return null;
  const m = String(url).match(/instagram\.com\/+([^/?#]+)/i);
  return m?.[1] ? `@${m[1]}` : null;
}

// Pie de página en negativo: fondo oscuro y texto claro. Toma todo de
// "Configuración del sitio" en Storyblok; lo que esté vacío no se muestra.
//
// Orden: el logo al centro arriba y después Ayuda, Visítanos y Contacto.
// Ayuda va primero porque es lo que la gente busca en un pie de página.
// La dirección se ve completa y es el enlace a Google Maps.
export default function Footer({ lang, config, t }) {
  const soloNumeros = (n) => n.replace(/[^\d+]/g, "");
  const mapa = enlace(config.mapa, lang);

  // Si en Storyblok todavía no se captura el dato, se usan estos valores
  const direccion = config.direccion || "Av. Hércules Ote. 1, Hércules\n76069 Santiago de Querétaro, Qro.";
  const ruta = (campo, respaldo) => enlace(campo, lang) || `/${lang}${respaldo}`;

  // Instagram primero: es la red donde vive la marca
  const redes = [
    { nombre: "Instagram", corto: "IG", url: config.instagram },
    { nombre: "Facebook", corto: "FB", url: config.facebook },
    { nombre: "TikTok", corto: "TT", url: config.tiktok },
  ].filter((r) => r.url);

  const arroba = arrobaDe(config.instagram);

  const ayuda = [
    // Sin "Contacto": el teléfono, el WhatsApp y el correo ya están en su
    // propia columna aquí al lado, así que el enlace mandaba a una página
    // que repetía lo que el visitante ya estaba viendo.
    { texto: t.faq, href: ruta(config.faq, "/preguntas-frecuentes") },
    { texto: t.facturacion, href: ruta(config.facturacion, "/facturacion") },
    { texto: t.terminos, href: ruta(config.terminos, "/terminos-y-condiciones") },
    { texto: t.aviso, href: ruta(config.aviso, "/politica-de-privacidad") },
  ];

  const hayContacto = config.telefono || config.whatsapp || config.correo;

  return (
    <footer className="border-t border-carbon bg-carbon text-crema">
      {/* Logo centrado.
          Sin el nombre escrito debajo —el logo ya lo dice— y sin la línea
          que lo separaba de las columnas: el pie se lee como un solo
          bloque y queda bastante más compacto. */}
      <div className="contenedor flex flex-col items-center py-8 text-center md:py-10">
        <Link href={`/${lang}`} aria-label={t.inicio}>
          <span className="logo w-16 md:w-[4.5rem]" />
        </Link>
      </div>

      <div>
        <div className="contenedor grid gap-8 pb-10 sm:grid-cols-2 md:gap-10 md:pb-12 lg:grid-cols-3">
          <div>
            <h2 className="etiqueta">{t.ayuda}</h2>
            <ul className="mt-3 space-y-1.5">
              {ayuda.map((e) => (
                <li key={e.texto}>
                  <Link href={e.href} className="enlace">{e.texto}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="etiqueta">{t.visitanos}</h2>
            {/* La dirección se lee completa y lleva a Maps de un clic */}
            {mapa ? (
              <a
                href={mapa}
                target="_blank"
                rel="noopener noreferrer"
                className="enlace mt-3 block whitespace-pre-line not-italic"
              >
                <address className="not-italic">{direccion}</address>
              </a>
            ) : (
              <address className="mt-3 block whitespace-pre-line not-italic">{direccion}</address>
            )}
            {config.horario && <p className="mt-3 whitespace-pre-line text-crema/70">{config.horario}</p>}
          </div>

          <div>
            {hayContacto && (
              <>
                <h2 className="etiqueta">{t.contacto}</h2>
                <ul className="mt-3 space-y-1.5">
                  {config.telefono && (
                    <li><a href={`tel:${soloNumeros(config.telefono)}`} className="enlace">{config.telefono}</a></li>
                  )}
                  {config.whatsapp && (
                    <li>
                      <a href={`https://wa.me/${soloNumeros(config.whatsapp).replace("+", "")}`} target="_blank" rel="noopener noreferrer" className="enlace">
                        WhatsApp
                      </a>
                    </li>
                  )}
                  {config.correo && (
                    <li><a href={`mailto:${config.correo}`} className="enlace">{config.correo}</a></li>
                  )}
                </ul>
              </>
            )}
            {redes.length > 0 && (
              <>
                <h2 className={`etiqueta ${hayContacto ? "mt-8" : ""}`}>{t.siguenos}</h2>
                <ul className="mt-3 flex items-center gap-2">
                  {redes.map((r) => (
                    <li key={r.nombre}>
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${r.nombre}${arroba ? ` ${arroba}` : ""}`}
                        title={r.nombre}
                        className="boton-red"
                      >
                        {ICONOS[r.nombre] ? (
                          <img src={ICONOS[r.nombre]} alt="" aria-hidden="true" className="size-5 object-contain" />
                        ) : (
                          <span aria-hidden="true" className="etiqueta text-[0.6875rem] leading-none">
                            {r.corto}
                          </span>
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
                {arroba && (
                  <a
                    href={redes[0].url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="enlace mt-3 inline-block"
                  >
                    {arroba}
                  </a>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-crema/20">
        <div className="contenedor py-4 text-sm text-crema/60">
          © {new Date().getFullYear()} Compañía Cervecera Hércules
        </div>
      </div>
    </footer>
  );
}
