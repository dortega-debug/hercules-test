"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { textos } from "@/lib/i18n";

// Cuando algo truena de verdad.
//
// Next pide que esta página sea de cliente, así que el idioma se lee del
// atributo lang del documento, que lo pone el layout.
//
// Da un botón para volver a intentar antes de mandar a nadie al inicio: la
// mayoría de estos errores son un tropiezo de red que se arregla solo al
// segundo intento.
export default function Error({ error, reset }) {
  const [lang, setLang] = useState("es");

  useEffect(() => {
    const del = document.documentElement.lang;
    if (del === "en" || del === "es") setLang(del);
    // Queda en la consola del navegador para poder revisarlo
    console.error("[hercules] error en la página:", error);
  }, [error]);

  const t = textos[lang];

  return (
    <section className="seccion min-h-[60vh]">
      <div className="contenedor">
        <h1 className="titulo-1 max-w-[18ch] border-b border-linea pb-6">{t.errorTitulo}</h1>
        <p className="mt-6 max-w-[48ch] text-lg text-tenue">{t.errorTexto}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="boton">
            {t.reintentar}
          </button>
          <Link href={`/${lang}`} className="boton-secundario">
            {t.volver}
          </Link>
        </div>
      </div>
    </section>
  );
}
