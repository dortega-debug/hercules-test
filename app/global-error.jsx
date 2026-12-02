"use client";
import "./globals.css";

// El último recurso: si truena el layout mismo (el menú o el pie de página),
// el error.jsx de adentro no alcanza a atraparlo, porque vive dentro de ese
// layout. Esta página sí, y por eso tiene que traer su propio <html>.
//
// Es a propósito que no use Nav ni Footer: si lo que falló fue precisamente
// uno de ellos, volver a dibujarlo tronaría otra vez.
export default function GlobalError({ error, reset }) {
  return (
    <html lang="es">
      <body>
        <main className="seccion min-h-screen">
          <div className="contenedor">
            <h1 className="titulo-1 max-w-[20ch] border-b border-linea pb-6">
              El sitio no pudo cargar.
            </h1>
            <p className="mt-6 max-w-[48ch] text-lg text-tenue">
              Vuelve a intentarlo. Si sigue igual, escríbenos y lo revisamos.
            </p>
            <p className="mt-2 max-w-[48ch] text-tenue">
              <span lang="en">The site failed to load. Please try again.</span>
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={reset} className="boton">
                Volver a intentar
              </button>
              <a href="/es" className="boton-secundario">
                Ir al inicio
              </a>
            </div>
            {/* El identificador sirve para encontrar el error en el registro
                de Vercel sin enseñarle al visitante nada técnico. */}
            {error?.digest && <p className="etiqueta mt-10 text-tenue">Ref. {error.digest}</p>}
          </div>
        </main>
      </body>
    </html>
  );
}
