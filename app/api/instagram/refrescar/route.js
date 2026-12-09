// La tarea que mantiene vivo el permiso de Instagram.
//
// Vercel la llama una vez al día (ver vercel.json). Casi todos los días no
// hace nada y contesta "todavía no"; cuando al token le quedan menos de 30
// días, lo renueva por otros 60.
//
// Se corre a diario y no una vez al mes a propósito. Las tareas de Vercel
// no se reintentan si fallan y no avisan a nadie, así que la única defensa
// es tener muchos intentos: con treinta días de colchón, la renovación
// puede fallar veintinueve veces seguidas y el carrusel no se cae.
//
// También se puede llamar a mano para ver cómo está la cosa:
//   curl -H "Authorization: Bearer EL-SECRETO" https://TU-SITIO/api/instagram/refrescar
//
// Y forzar la renovación aunque todavía le quede cuerda, para probar:
//   .../api/instagram/refrescar?forzar=1

import { renovarToken, estadoDelToken } from "@/lib/instagram-token";

export const dynamic = "force-dynamic";

function autorizado(request) {
  const secreto = process.env.CRON_SECRET;
  // Sin secreto puesto, la ruta queda cerrada. Mejor eso que una ruta
  // abierta que cualquiera puede aporrear para gastar el cupo de Instagram.
  if (!secreto) return false;
  return request.headers.get("authorization") === `Bearer ${secreto}`;
}

export async function GET(request) {
  if (!autorizado(request)) {
    return Response.json(
      { ok: false, mensaje: "Falta o no coincide CRON_SECRET." },
      { status: 401 },
    );
  }

  const forzar = new URL(request.url).searchParams.get("forzar") === "1";
  const resultado = await renovarToken({ forzar });
  const estado = await estadoDelToken();

  // Un fallo se contesta con 500 para que se vea rojo en el panel de Vercel
  // y no pase por bueno en la lista de tareas.
  return Response.json({ ...resultado, estado }, { status: resultado.ok ? 200 : 500 });
}
