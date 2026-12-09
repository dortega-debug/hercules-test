"use client";
import { useState } from "react";

// El formulario del boletín.
//
// Manda el correo de verdad a /api/newsletter, que a su vez lo entrega al
// servicio que tenga configurado Hércules. Si algo falla, lo dice: antes
// decía "gracias" aunque el correo no hubiera llegado a ningún lado, que es
// la peor manera de fallar porque nadie se entera.
export default function NewsletterForm({ boton, placeholder, gracias, oscuro, textos }) {
  const t = {
    enviando: "Enviando…",
    errorCorreo: "Revisa el correo, parece que tiene un dedazo.",
    errorEnvio: "No pudimos suscribirte ahora. Inténtalo en un momento, por favor.",
    ...textos,
  };

  const [estado, setEstado] = useState("listo"); // listo | enviando | hecho | error
  const [error, setError] = useState("");

  if (estado === "hecho") {
    return (
      <p role="status" className="text-lg">
        {gracias}
      </p>
    );
  }

  async function enviar(evento) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    setEstado("enviando");
    setError("");

    try {
      const respuesta = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          correo: datos.get("correo"),
          trampa: datos.get("empresa"),
        }),
      });
      const cuerpo = await respuesta.json().catch(() => ({}));

      if (cuerpo.ok) {
        setEstado("hecho");
        return;
      }
      setEstado("error");
      setError(cuerpo.motivo === "correo-invalido" ? t.errorCorreo : t.errorEnvio);
    } catch {
      setEstado("error");
      setError(t.errorEnvio);
    }
  }

  const enviando = estado === "enviando";

  // El campo tiene la misma forma de pastilla que el botón y va separado de
  // él: en celular uno debajo de otro, de tableta en adelante lado a lado.
  return (
    <div>
      <form onSubmit={enviar} className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="email"
          name="correo"
          required
          disabled={enviando}
          autoComplete="email"
          aria-label={placeholder}
          aria-describedby={error ? "boletin-error" : undefined}
          placeholder={placeholder}
          className={`min-h-11 min-w-0 flex-1 rounded-full border bg-transparent px-5 py-2 text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 sm:min-h-9 ${
            oscuro
              ? "border-crema/60 text-crema placeholder:text-crema/60 focus-visible:ring-crema focus-visible:ring-offset-carbon"
              : "border-carbon/40 text-carbon placeholder:text-tenue focus-visible:ring-carbon focus-visible:ring-offset-crema"
          }`}
        />

        {/* Campo trampa para robots: escondido de la vista y del lector de
            pantalla. Una persona nunca lo llena; si viene con algo, no se
            manda nada. */}
        <input type="text" name="empresa" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

        <button type="submit" disabled={enviando} className="boton shrink-0 disabled:opacity-60">
          {enviando ? t.enviando : boton}
        </button>
      </form>

      {error && (
        <p id="boletin-error" role="alert" className="mt-3 text-sm opacity-90">
          {error}
        </p>
      )}
    </div>
  );
}
