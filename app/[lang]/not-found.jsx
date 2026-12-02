import { cookies } from "next/headers";
import { esIdioma, idiomaBase, textos } from "@/lib/i18n";
import EnConstruccion from "@/components/EnConstruccion";

// La página de "no existe", con el diseño del sitio.
//
// Antes, una dirección mal escrita caía en la pantalla gris de Next, que en
// el sitio de un cliente se ve como si estuviera roto. Esta se ve como
// Hércules y ofrece la salida: volver al inicio.
//
// El idioma sale de la galleta que pone proxy.js al entrar: a esta página no
// le llegan los datos de la ruta, así que es la única forma de saberlo.
export default async function NoEncontrado() {
  const galletas = await cookies();
  const guardado = galletas.get("idioma")?.value;
  const lang = esIdioma(guardado) ? guardado : idiomaBase;
  const t = textos[lang];

  return <EnConstruccion titulo={t.noEncontradoTitulo} texto={t.noEncontradoTexto} lang={lang} t={t} />;
}
