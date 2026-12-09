"use client";
import { useId, useState } from "react";

// Los botones que cambian entre grupos de logos: "Querétaro y CDMX" por un
// lado, "Resto de la república" por otro.
//
// Las retículas vienen ya armadas desde el servidor y aquí solo se decide
// cuál se enseña. Las que no tocan no se desmontan, se esconden: así las
// fotos no se vuelven a pedir cada vez que alguien cambia de botón.
//
// Son botones de verdad con role="tab", no enlaces: no cambian de página,
// solo de vista. Con el teclado se recorren con Tab y se activan con Enter
// o espacio, como cualquier botón.
export default function GruposLogos({ etiquetas, paneles, etiquetaLista }) {
  const [activo, setActivo] = useState(0);
  const id = useId();

  if (!etiquetas?.length) return null;

  return (
    <div>
      <div
        role="tablist"
        aria-label={etiquetaLista}
        className="a-rieles flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:px-8 lg:px-12"
      >
        {etiquetas.map((texto, i) => (
          <button
            key={texto}
            type="button"
            role="tab"
            id={`${id}-boton-${i}`}
            aria-selected={i === activo}
            aria-controls={`${id}-panel-${i}`}
            onClick={() => setActivo(i)}
            className={`etiqueta flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-5 transition-colors duration-200 ${
              i === activo
                ? "border-carbon bg-carbon text-crema"
                : "border-linea hover:border-carbon"
            }`}
          >
            {texto}
          </button>
        ))}
      </div>

      {paneles.map((panel, i) => (
        <div
          key={etiquetas[i]}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-boton-${i}`}
          hidden={i !== activo}
          className="mt-7"
        >
          {panel}
        </div>
      ))}
    </div>
  );
}
