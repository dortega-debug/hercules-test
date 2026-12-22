import { notFound } from "next/navigation";
import localFont from "next/font/local";
import "../globals.css";

// Las tipografías viven dentro del proyecto, en app/fuentes.
//
// Antes venían de Google Fonts con una etiqueta <link>: eso es una conexión
// extra antes de poder dibujar una sola letra, el texto brinca cuando por
// fin llegan, y de paso cada visitante le avisa a Google que entró al
// sitio. Así se mandan desde el mismo servidor, ya precargadas.
//
// Son tipografías variables: un solo archivo cubre todos los grosores, del
// Thin del moodboard al Bold de los títulos. Son 84 KB las dos.
const texto = localFont({
  src: "../fuentes/archivo-variable.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--fuente-texto",
  // Mientras carga se usa la del sistema, ajustada para que ocupe casi lo
  // mismo y el texto no se mueva al cambiar
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

const titulos = localFont({
  src: "../fuentes/roboto-condensed-variable.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--fuente-titulos",
  fallback: ["Arial Narrow", "ui-sans-serif", "sans-serif"],
});
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import Instagram from "@/components/Instagram";
import VolverArriba from "@/components/VolverArriba";
import { cargarConfig } from "@/lib/contenido";
import { enlace } from "@/lib/utilidades";
import { esIdioma, idiomas, idiomasActivos, textos } from "@/lib/i18n";
import { sitio } from "@/lib/sitio";
import { grafoDe, comoTexto } from "@/lib/datos-estructurados";

export function generateStaticParams() {
  return idiomas.map((lang) => ({ lang }));
}

const DESCRIPCION = {
  es: "Cervecería, jardín de cerveza y hotel en una fábrica textil de 1846 en Querétaro.",
  en: "Brewery, beer garden and hotel inside an 1846 textile factory in Querétaro, Mexico.",
};

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const idioma = esIdioma(lang) ? lang : "es";

  return {
    // La dirección completa del sitio. Sin esto, el canonical y la tarjeta
    // que se ve al compartir el link salen con rutas relativas, que ni
    // Google ni WhatsApp entienden.
    metadataBase: new URL(sitio()),

    // Cada página pone su propio título y aquí se le pega el nombre de la
    // cervecería, para no repetirlo en todas.
    title: {
      default: "Compañía Cervecera Hércules",
      template: "%s | Compañía Cervecera Hércules",
    },
    description: DESCRIPCION[idioma],

    openGraph: {
      siteName: "Compañía Cervecera Hércules",
      locale: idioma === "en" ? "en_US" : "es_MX",
      type: "website",
      description: DESCRIPCION[idioma],
    },
    twitter: { card: "summary_large_image" },

    // Mientras no haya dominio propio, se le pide a Google que no guarde el
    // sitio de prueba. Ver app/robots.js.
    robots: process.env.NEXT_PUBLIC_SITE_URL?.trim() ? undefined : { index: false, follow: false },
  };
}

export default async function Layout({ children, params }) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();

  const config = await cargarConfig(lang);
  const aMenu = (lista) =>
    lista.map((m) => ({
      nombre: m.nombre,
      ruta: enlace(m.link, lang),
      hijos: (m.hijos || []).map((h) => ({ nombre: h.nombre, ruta: enlace(h.link, lang) })),
    }));
  const menu = aMenu(config.menu);
  const secundario = aMenu(config.secundario);

  return (
    <html lang={lang} className={`${texto.variable} ${titulos.variable}`}>
      <body>
        {/* La ficha de identidad para Google: quién es la cervecería, dónde
            está y cuáles son sus perfiles oficiales. No se ve en pantalla.
            Ver lib/datos-estructurados.js. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: comoTexto(grafoDe(config, lang)) }}
        />

        {/* Para quien navega con teclado: el primer tabulador ofrece saltarse
            el menú completo y caer directo en el contenido. Está escondido
            hasta que se le pone el foco. */}
        <a href="#contenido" className="salto-contenido">
          {textos[lang].saltarAlContenido}
        </a>

        {/* Todo el sitio vive dentro del marco: dos líneas verticales,
            separadas un poco de la orilla de la pantalla, que corren sin
            cortarse desde el menú hasta el pie de página. */}
        <div className="marco">
          <Nav lang={lang} menu={menu} t={textos[lang]} activos={idiomasActivos} />
          <main id="contenido">
            {children}
            <Instagram
              lang={lang}
              perfil={config.instagram}
              proporcion={config.instagramRatio}
              t={textos[lang]}
            />
          </main>
          <Footer lang={lang} config={config} t={textos[lang]} />
        </div>

        <VolverArriba texto={textos[lang].volverArriba} />
      </body>
    </html>
  );
}
