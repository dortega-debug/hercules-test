// A qué API de Instagram hay que hablarle, según el token que haya.
//
// Instagram tiene hoy tres formas de conectarse y nosotros nos topamos con
// dos. Lo que las separa no es un ajuste: son hosts distintos, con tokens
// que no se entienden entre sí.
//
//   Instagram Login     token IGQ...   graph.instagram.com    /me/media
//   Unified Login       token EAA...   graph.facebook.com     /{id}/media
//
// Por qué nos importa: Meta dejó de ofrecer "API setup with Instagram
// login" a las apps creadas desde finales de octubre de 2026. Las nuevas
// solo tienen Unified login, que entrega un token de usuario de sistema
// —el que empieza con EAA— y pega contra graph.facebook.com. La app de
// Hércules es de esas.
//
// Si le mandas un token EAA al host de Instagram, la respuesta no es "no
// autorizado" sino "Cannot parse access token": ni siquiera sabe leerlo.
// Fue exactamente lo que nos pasó, y cuesta reconocerlo porque suena a
// token vencido cuando en realidad es token del tipo equivocado.
//
// Aquí no se elige una y se tira la otra: se mira con qué empieza el token
// y se habla con quien le toca. Así el sitio funciona con lo que haya, hoy
// con el EAA y mañana con un IGQ si alguien conecta otra cuenta, sin que
// nadie tenga que acordarse de cambiar una variable más.
//
// Diferencia que sí se nota en el día a día: el token de Unified login es
// de usuario de sistema y NO caduca. Se acabó la renovación cada 60 días.

// La versión de la API de Meta. Se puede mover con META_GRAPH_VERSION si
// algún día esta queda vieja, sin tocar código.
export const VERSION_GRAPH = (process.env.META_GRAPH_VERSION || "v26.0").trim();

export const CAMPOS_MEDIOS =
  "id,caption,media_type,media_url,permalink,thumbnail_url,username";

// Con qué empieza dice de dónde viene. Los de Unified login y los de
// Facebook login empiezan con EAA; los de Instagram login, no.
export function tipoDeToken(token) {
  const t = String(token || "").trim();
  if (!t) return null;
  return t.startsWith("EAA") ? "meta" : "instagram";
}

async function json(url, opciones) {
  const res = await fetch(url, opciones);
  const datos = await res.json().catch(() => ({}));
  return { ok: res.ok, estado: res.status, datos };
}

// El ID de la cuenta de Instagram a la que da acceso un token EAA.
//
// Hace falta porque en graph.facebook.com "/me" NO es la cuenta de
// Instagram: es el usuario de sistema, que puede tener varias cuentas
// asignadas. Hay que nombrar la cuenta por su número.
//
// Se intenta por dos caminos porque el primero no siempre contesta: según
// cómo haya quedado configurada la app, assigned_instagram_accounts puede
// venir vacío aunque el token sí tenga acceso. En ese caso el ID aparece
// igual dentro de los permisos del propio token, que es lo que devuelve
// debug_token.
export async function idDeCuenta(token, opciones) {
  const asignadas = await json(
    `https://graph.facebook.com/${VERSION_GRAPH}/me/assigned_instagram_accounts` +
      `?fields=id,username&access_token=${encodeURIComponent(token)}`,
    opciones,
  );
  const primera = asignadas.datos?.data?.[0];
  if (primera?.id) return { id: primera.id, usuario: primera.username || null };

  // Respaldo: los permisos del token traen el ID de la cuenta dentro.
  const revisado = await json(
    `https://graph.facebook.com/${VERSION_GRAPH}/debug_token` +
      `?input_token=${encodeURIComponent(token)}&access_token=${encodeURIComponent(token)}`,
    opciones,
  );
  const permisos = revisado.datos?.data?.granular_scopes || [];
  for (const permiso of permisos) {
    const id = permiso?.target_ids?.[0];
    if (id) return { id, usuario: null };
  }

  // Ninguno de los dos: se devuelve lo que contestó el primero, que es lo
  // que de verdad ayuda a entender por qué. Casi siempre es que falta
  // conceder los permisos de Instagram a la app.
  return {
    id: null,
    usuario: null,
    motivo:
      asignadas.datos?.error?.message ||
      "El token no reporta ninguna cuenta de Instagram. Revisa que la app tenga concedidos los permisos de Instagram y que la cuenta esté asignada al portafolio de negocio.",
  };
}

// La dirección de donde salen las fotos, ya resuelta para el token que haya.
// Devuelve también el arroba cuando el camino de Meta lo trajo de paso, que
// se aprovecha para no pedirlo aparte.
export async function urlDeMedios(token, { limite = 12, opciones } = {}) {
  const tipo = tipoDeToken(token);
  if (!tipo) return { url: null, motivo: "No hay token." };

  if (tipo === "instagram") {
    return {
      tipo,
      url:
        `https://graph.instagram.com/me/media?fields=${CAMPOS_MEDIOS}` +
        `&limit=${limite}&access_token=${encodeURIComponent(token)}`,
    };
  }

  const cuenta = await idDeCuenta(token, opciones);
  if (!cuenta.id) return { tipo, url: null, motivo: cuenta.motivo };

  return {
    tipo,
    usuario: cuenta.usuario,
    url:
      `https://graph.facebook.com/${VERSION_GRAPH}/${cuenta.id}/media` +
      `?fields=${CAMPOS_MEDIOS}&limit=${limite}&access_token=${encodeURIComponent(token)}`,
  };
}

// Para comprobar que un token sirve, sin pedir las fotos. Lo usa el script
// npm run instagram y la ruta de diagnóstico.
export async function comprobarToken(token, opciones) {
  const tipo = tipoDeToken(token);
  if (!tipo) return { ok: false, motivo: "sin-token" };

  if (tipo === "instagram") {
    const r = await json(
      `https://graph.instagram.com/me?fields=username&access_token=${encodeURIComponent(token)}`,
      opciones,
    );
    if (r.ok && r.datos.username) return { ok: true, tipo, usuario: r.datos.username, caduca: true };
    return { ok: false, tipo, estado: r.estado, datos: r.datos, caduca: true };
  }

  const cuenta = await idDeCuenta(token, opciones);
  if (!cuenta.id) return { ok: false, tipo, motivo: cuenta.motivo, caduca: false };

  // El ID solo no basta: se confirma que de verdad se puede leer la cuenta.
  const r = await json(
    `https://graph.facebook.com/${VERSION_GRAPH}/${cuenta.id}` +
      `?fields=username&access_token=${encodeURIComponent(token)}`,
    opciones,
  );
  if (r.ok && r.datos.username) {
    return { ok: true, tipo, usuario: r.datos.username, id: cuenta.id, caduca: false };
  }
  return { ok: false, tipo, estado: r.estado, datos: r.datos, id: cuenta.id, caduca: false };
}
