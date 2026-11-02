"use strict";

require("dotenv").config({ quiet: true });
const nodemailer = require("nodemailer");

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const MAX_QUEUE_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const rateWindows = new Map();
let transporter;

function getAllowedOrigins() {
  const configured = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return new Set(
    configured
      .map((value) => {
        try {
          return new URL(value).origin;
        } catch {
          return "";
        }
      })
      .filter(Boolean),
  );
}

function setCorsHeaders(request, response) {
  const origin = request.headers.origin;
  if (typeof origin !== "string" || !getAllowedOrigins().has(origin))
    return false;

  response.setHeader("Access-Control-Allow-Origin", origin);
  response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  response.setHeader("Access-Control-Max-Age", "86400");
  response.setHeader("Vary", "Origin");
  return true;
}

function escapeHtml(value) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

function getClientKey(request) {
  const forwarded = request.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim().slice(0, 96);
  }
  return request.socket?.remoteAddress || "unknown";
}

function isRateLimited(clientKey) {
  const now = Date.now();
  if (rateWindows.size >= 1000 && !rateWindows.has(clientKey)) {
    for (const [key, value] of rateWindows) {
      if (value.expiresAt <= now) rateWindows.delete(key);
      if (rateWindows.size < 800) break;
    }
    while (rateWindows.size >= 1000) {
      rateWindows.delete(rateWindows.keys().next().value);
    }
  }
  const recent = rateWindows.get(clientKey);
  if (!recent || recent.expiresAt <= now) {
    rateWindows.set(clientKey, {
      count: 1,
      expiresAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return false;
  }
  if (recent.count >= RATE_LIMIT_MAX) return true;
  recent.count += 1;
  return false;
}

function makeTransport() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT);
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASSWORD;

  if (!host || !password || !user || ![465, 587].includes(port)) {
    return null;
  }

  const secure = port === 465;
  const options = {
    host,
    port,
    secure,
    auth: { user, pass: password },
    tls: { minVersion: "TLSv1.2", rejectUnauthorized: true },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  };
  if (!secure) options.requireTLS = true;

  if (!transporter) transporter = nodemailer.createTransport(options);
  return { transporter };
}

function parseBody(body) {
  if (body && typeof body === "object" && !Buffer.isBuffer(body)) return body;
  if (Buffer.isBuffer(body)) body = body.toString("utf8");
  if (typeof body !== "string" || body.length > 4096) return null;
  try {
    const value = JSON.parse(body);
    return value && typeof value === "object" && !Array.isArray(value)
      ? value
      : null;
  } catch {
    return null;
  }
}

function validSubmittedAt(value, now = Date.now()) {
  if (value === undefined || value === null || value === "") return true;
  if (typeof value !== "string") return false;
  const timestamp = Date.parse(value);
  return (
    Number.isFinite(timestamp) &&
    timestamp <= now + 5 * 60 * 1000 &&
    timestamp >= now - MAX_QUEUE_AGE_MS
  );
}

async function handler(request, response) {
  if (!setCorsHeaders(request, response)) {
    return response
      .status(403)
      .json({ error: "El origen de esta solicitud no está autorizado." });
  }

  if (request.method === "OPTIONS") {
    return response.status(204).end();
  }
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST, OPTIONS");
    return response.status(405).json({ error: "Método no permitido." });
  }

  const contentType = request.headers["content-type"];
  if (
    typeof contentType !== "string" ||
    !/^application\/json(?:\s*;|$)/i.test(contentType)
  ) {
    return response
      .status(415)
      .json({ error: "La solicitud debe enviarse en formato JSON." });
  }

  const body = parseBody(request.body);
  if (!body)
    return response.status(400).json({ error: "La solicitud no es válida." });

  // El campo trampa ayuda a descartar envíos automatizados sin contactar Mailcow.
  if (typeof body.company === "string" && body.company.trim()) {
    return response.status(200).json({ ok: true });
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const emailPattern =
    /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i;
  if (email.length > 254 || !emailPattern.test(email)) {
    return response
      .status(400)
      .json({ error: "Escribe una dirección de correo válida." });
  }
  if (!(body.consent === true || body.consent === "yes")) {
    return response
      .status(400)
      .json({
        error: "Se necesita tu consentimiento para gestionar el aviso.",
      });
  }
  if (!validSubmittedAt(body.submitted_at)) {
    return response
      .status(400)
      .json({ error: "La solicitud pendiente ha caducado." });
  }

  if (isRateLimited(getClientKey(request))) {
    response.setHeader("Retry-After", "600");
    return response
      .status(429)
      .json({
        error:
          "Se alcanzó el límite de solicitudes. Inténtalo de nuevo más tarde.",
      });
  }

  const recipient = process.env.NOTIFY_TO?.trim();
  const sender = process.env.SMTP_FROM?.trim();
  if (!recipient || !sender) {
    return response
      .status(503)
      .json({ error: "El servicio de correo no está configurado." });
  }

  const mail = makeTransport();
  if (!mail) {
    return response
      .status(503)
      .json({ error: "El servicio de correo no está configurado." });
  }

  const submittedAt = validSubmittedAt(body.submitted_at)
    ? body.submitted_at
      ? new Date(body.submitted_at)
      : new Date()
    : new Date();
  const safeEmail = escapeHtml(email);
  const safeDate = escapeHtml(submittedAt.toISOString());

  try {
    await mail.transporter.sendMail({
      from: { name: "José Álvarez — alvarezjose.me", address: sender },
      to: recipient,
      replyTo: email,
      subject: "Nueva solicitud de aviso — alvarezjose.me",
      text: [
        "Nueva solicitud de aviso cuando el sitio esté listo.",
        "",
        `Correo: ${email}`,
        `Consentimiento: sí, para recibir un aviso de apertura`,
        `Fecha de solicitud: ${submittedAt.toISOString()}`,
        "Origen: https://alvarezjose.me",
      ].join("\n"),
      html: [
        "<p>Nueva solicitud de aviso cuando el sitio esté listo.</p>",
        `<p><strong>Correo:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a></p>`,
        "<p><strong>Consentimiento:</strong> sí, para recibir un aviso de apertura</p>",
        `<p><strong>Fecha de solicitud:</strong> ${safeDate}</p>`,
        "<p><strong>Origen:</strong> https://alvarezjose.me</p>",
      ].join("\n"),
    });
  } catch {
    // No registrar credenciales ni datos personales en los logs de la función.
    return response
      .status(502)
      .json({ error: "No se pudo enviar el aviso al buzón del propietario." });
  }

  let confirmationSent = false;
  try {
    await mail.transporter.sendMail({
      from: { name: "José Álvarez — alvarezjose.me", address: sender },
      to: email,
      subject: "Recibí tu solicitud — alvarezjose.me",
      text: [
        "Hola,",
        "",
        "Recibí tu solicitud de aviso para cuando alvarezjose.me esté listo.",
        "Te escribiré cuando el nuevo sitio abra. No recibirás otros mensajes ni publicidad.",
        "",
        "Si no solicitaste este aviso, puedes ignorar este correo.",
        "",
        "José Álvarez",
        "https://alvarezjose.me",
      ].join("\n"),
      html: [
        "<p>Hola,</p>",
        '<p>Recibí tu solicitud de aviso para cuando <a href="https://alvarezjose.me">alvarezjose.me</a> esté listo.</p>',
        "<p>Te escribiré cuando el nuevo sitio abra. No recibirás otros mensajes ni publicidad.</p>",
        "<p>Si no solicitaste este aviso, puedes ignorar este correo.</p>",
        "<p>José Álvarez</p>",
      ].join("\n"),
    });
    confirmationSent = true;
  } catch {
    // La solicitud ya se notificó al propietario; no devolver un error que cause un duplicado al reintentar.
  }

  return response.status(200).json({ ok: true, confirmationSent });
}

module.exports = handler;
module.exports.config = { api: { bodyParser: { sizeLimit: "4kb" } } };
