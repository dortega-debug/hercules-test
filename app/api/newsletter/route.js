// Donde terminan los correos del boletín.
//
// Antes el formulario decía "gracias" y tiraba el correo a la basura: no lo
// mandaba a ningún lado. En un sitio real eso significa perder suscriptores
// creyendo que se están juntando, así que ahora el formulario solo aparece
// si hay a dónde mandarlos.
//
// Hay dos formas de conectarlo, con variables de entorno en Vercel:
//
//   A) Brevo (gratis hasta 300 correos al día, en español, factura en México)
//      NEWSLETTER_SERVICIO=brevo
//      BREVO_API_KEY=xkeysib-...        (Brevo > SMTP & API > API Keys)
//      BREVO_LISTA_ID=2                 (Brevo > Contacts > Lists)
//
//   B) Mailchimp
//      NEWSLETTER_SERVICIO=mailchimp
//      MAILCHIMP_API_KEY=xxxxxxxxxxxx-us21   (Account > Extras > API keys)
//      MAILCHIMP_LISTA_ID=a1b2c3d4e5         (Audience > Settings > Audience name and defaults > Audience ID)
//      MAILCHIMP_ALTA_DIRECTA=si             (opcional; sin esto pide confirmación por correo)
//
//      El servidor sale solo de la llave: lo que va después del último
//      guion ("us21") es el host al que hay que pedir.
//
//   C) Cualquier otro servicio, por medio de su dirección de enganche
//      (Google Sheets vía Make o Zapier, lo que elija Hércules)
//      NEWSLETTER_SERVICIO=enganche
//      NEWSLETTER_URL=https://...
//
// Si no hay nada configurado, esta ruta contesta 501 y el bloque del boletín
// enseña el correo de la cervecería en vez del formulario.

import { boletinActivo, servicioBoletin as servicio } from "@/lib/boletin";

export const dynamic = "force-dynamic";

// Suficiente para atajar dedazos. La validación de verdad la hace el
// servicio de correo cuando manda la confirmación.
const correoValido = (c) => typeof c === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.trim());

async function aBrevo(correo) {
  const respuesta = await fetch("https://api.brevo.com/v3/contacts", {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      email: correo,
      listIds: [Number(process.env.BREVO_LISTA_ID)],
      updateEnabled: true, // si ya estaba, no truena
    }),
  });

  // Brevo devuelve 400 con "duplicate_parameter" cuando ya existe. Para el
  // visitante eso no es un error: ya está suscrito.
  if (respuesta.ok || respuesta.status === 204) return { ok: true };
  const cuerpo = await respuesta.text();
  if (respuesta.status === 400 && cuerpo.includes("duplicate")) return { ok: true };
  return { ok: false, estado: respuesta.status, detalle: cuerpo.slice(0, 300) };
}

async function aMailchimp(correo) {
  const llave = process.env.MAILCHIMP_API_KEY || "";
  const servidor = llave.split("-").pop();
  const lista = process.env.MAILCHIMP_LISTA_ID;

  // "pending" hace que Mailchimp mande un correo de confirmación y solo dé
  // de alta a quien lo abra. Es más lento de ver crecer, pero es lo que
  // sostiene el "con tu consentimiento" del aviso de privacidad, y deja
  // fuera los correos que alguien escribe mal o que no son suyos.
  const estado = process.env.MAILCHIMP_ALTA_DIRECTA === "si" ? "subscribed" : "pending";

  const respuesta = await fetch(
    `https://${servidor}.api.mailchimp.com/3.0/lists/${lista}/members`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${llave}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email_address: correo, status: estado }),
    },
  );

  if (respuesta.ok) return { ok: true };

  const cuerpo = await respuesta.text();

  // Mailchimp contesta 400 "Member Exists" cuando ya estaba apuntado. Para
  // quien lo escribió eso no es un error: ya está suscrito.
  if (respuesta.status === 400 && /member exists/i.test(cuerpo)) return { ok: true };

  return { ok: false, estado: respuesta.status, detalle: cuerpo.slice(0, 300) };
}

async function aEnganche(correo) {
  const respuesta = await fetch(process.env.NEWSLETTER_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: correo, origen: "cerveceriahercules.com" }),
  });
  if (respuesta.ok) return { ok: true };
  return { ok: false, estado: respuesta.status, detalle: (await respuesta.text()).slice(0, 300) };
}

export async function POST(request) {
  if (!boletinActivo()) {
    console.error("[boletin] llegó un correo y no hay servicio configurado. Se perdió:", "revisa NEWSLETTER_SERVICIO");
    return Response.json({ ok: false, motivo: "sin-servicio" }, { status: 501 });
  }

  let datos;
  try {
    datos = await request.json();
  } catch {
    return Response.json({ ok: false, motivo: "peticion-mala" }, { status: 400 });
  }

  // Campo trampa: está escondido, una persona nunca lo llena. Si viene con
  // algo, es un robot — se le contesta que sí y no se manda nada.
  if (datos?.trampa) return Response.json({ ok: true });

  const correo = String(datos?.correo || "").trim().toLowerCase();
  if (!correoValido(correo)) {
    return Response.json({ ok: false, motivo: "correo-invalido" }, { status: 400 });
  }

  const servicios = { brevo: aBrevo, mailchimp: aMailchimp, enganche: aEnganche };
  const resultado = await (servicios[servicio()] || aEnganche)(correo);

  if (!resultado.ok) {
    // Queda en el registro de Vercel con el detalle, para poder arreglarlo
    console.error(`[boletin] el servicio contestó ${resultado.estado}: ${resultado.detalle}`);
    return Response.json({ ok: false, motivo: "servicio-fallo" }, { status: 502 });
  }

  return Response.json({ ok: true });
}
