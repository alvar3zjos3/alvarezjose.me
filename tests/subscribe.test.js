"use strict";

const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");
require("dotenv").config({
  path: path.join(__dirname, "smtp.test.env"),
  override: true,
  quiet: true,
});

const sentMessages = [];
let transportOptions;
let failRecipient = "";
const originalLoad = Module._load;
Module._load = function loadWithMock(request, parent, isMain) {
  if (request === "nodemailer") {
    return {
      createTransport(options) {
        transportOptions = options;
        return {
          async sendMail(message) {
            if (message.to === failRecipient)
              throw new Error("Fallo SMTP simulado");
            sentMessages.push(message);
            return { messageId: "mock-message" };
          },
        };
      },
    };
  }
  return originalLoad.call(this, request, parent, isMain);
};

const handler = require("../api/subscribe.js");
Module._load = originalLoad;

function makeResponse() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    },
    end() {
      return this;
    },
  };
}

async function call({
  method = "POST",
  origin = "https://alvarezjose.me",
  body,
  ip = "192.0.2.1",
  contentType = "application/json",
} = {}) {
  const response = makeResponse();
  const request = {
    method,
    headers: { origin, "x-forwarded-for": ip, "content-type": contentType },
    body,
    socket: { remoteAddress: ip },
  };
  await handler(request, response);
  return response;
}

(async () => {
  const submittedAt = new Date().toISOString();
  const success = await call({
    ip: "192.0.2.11",
    body: {
      email: "ana+test@example.com",
      consent: "yes",
      submitted_at: submittedAt,
      company: "",
    },
  });
  assert.equal(success.statusCode, 200);
  assert.deepEqual(success.body, { ok: true, confirmationSent: true });
  assert.equal(
    success.headers["access-control-allow-origin"],
    "https://alvarezjose.me",
  );
  assert.equal(sentMessages.length, 2);
  assert.equal(sentMessages[0].from.address, process.env.SMTP_FROM);
  assert.equal(sentMessages[0].to, process.env.NOTIFY_TO);
  assert.equal(sentMessages[0].replyTo, "ana+test@example.com");
  assert.equal(sentMessages[1].to, "ana+test@example.com");
  assert.match(sentMessages[1].subject, /Recibí tu solicitud/);
  assert.match(
    sentMessages[1].text,
    /No recibirás otros mensajes ni publicidad/,
  );
  assert.equal(transportOptions.host, process.env.SMTP_HOST);
  assert.equal(transportOptions.port, Number(process.env.SMTP_PORT));
  assert.equal(transportOptions.secure, Number(process.env.SMTP_PORT) === 465);
  assert.equal(
    transportOptions.requireTLS,
    Number(process.env.SMTP_PORT) === 587,
  );

  failRecipient = "fallo@example.com";
  const confirmationFailure = await call({
    ip: "192.0.2.17",
    body: { email: failRecipient, consent: "yes", submitted_at: submittedAt },
  });
  assert.equal(confirmationFailure.statusCode, 200);
  assert.deepEqual(confirmationFailure.body, {
    ok: true,
    confirmationSent: false,
  });
  assert.equal(sentMessages.length, 3);
  assert.equal(sentMessages[2].to, process.env.NOTIFY_TO);
  failRecipient = "";

  failRecipient = process.env.NOTIFY_TO;
  const ownerNoticeFailure = await call({
    ip: "192.0.2.18",
    body: {
      email: "sin-aviso@example.com",
      consent: "yes",
      submitted_at: submittedAt,
    },
  });
  assert.equal(ownerNoticeFailure.statusCode, 502);
  assert.equal(sentMessages.length, 3);
  failRecipient = "";

  const invalidConsent = await call({
    ip: "192.0.2.12",
    body: {
      email: "ana@example.com",
      consent: "no",
      submitted_at: submittedAt,
    },
  });
  assert.equal(invalidConsent.statusCode, 400);
  assert.equal(sentMessages.length, 3);

  const multipleRecipients = await call({
    ip: "192.0.2.23",
    body: {
      email: "ana@example.com,otro@example.com",
      consent: "yes",
      submitted_at: submittedAt,
    },
  });
  assert.equal(multipleRecipients.statusCode, 400);
  assert.equal(sentMessages.length, 3);

  const invalidContentType = await call({
    ip: "192.0.2.16",
    contentType: "text/plain",
    body: {
      email: "ana@example.com",
      consent: "yes",
      submitted_at: submittedAt,
    },
  });
  assert.equal(invalidContentType.statusCode, 415);
  assert.equal(sentMessages.length, 3);

  const invalidOrigin = await call({
    origin: "https://example.invalid",
    body: {
      email: "ana@example.com",
      consent: "yes",
      submitted_at: submittedAt,
    },
  });
  assert.equal(invalidOrigin.statusCode, 403);
  assert.equal(sentMessages.length, 3);

  const honeypot = await call({
    ip: "192.0.2.13",
    body: {
      email: "bot@example.com",
      consent: "yes",
      submitted_at: submittedAt,
      company: "spam",
    },
  });
  assert.equal(honeypot.statusCode, 200);
  assert.equal(sentMessages.length, 3);

  const preflight = await call({ method: "OPTIONS", ip: "192.0.2.14" });
  assert.equal(preflight.statusCode, 204);
  assert.equal(
    preflight.headers["access-control-allow-methods"],
    "POST, OPTIONS",
  );

  const expired = await call({
    ip: "192.0.2.15",
    body: {
      email: "ana@example.com",
      consent: "yes",
      submitted_at: new Date(
        Date.now() - 31 * 24 * 60 * 60 * 1000,
      ).toISOString(),
    },
  });
  assert.equal(expired.statusCode, 400);
  assert.equal(sentMessages.length, 3);

  for (let index = 0; index < 5; index += 1) {
    const permitted = await call({
      ip: "192.0.2.21",
      body: {
        email: `person${index}@example.com`,
        consent: "yes",
        submitted_at: submittedAt,
      },
    });
    assert.equal(permitted.statusCode, 200);
  }
  const limited = await call({
    ip: "192.0.2.21",
    body: {
      email: "sixth@example.com",
      consent: "yes",
      submitted_at: submittedAt,
    },
  });
  assert.equal(limited.statusCode, 429);
  assert.equal(sentMessages.length, 13);

  delete process.env.SMTP_PASSWORD;
  const unconfigured = await call({
    ip: "192.0.2.22",
    body: {
      email: "no-secret@example.com",
      consent: "yes",
      submitted_at: submittedAt,
    },
  });
  assert.equal(unconfigured.statusCode, 503);
  assert.equal(
    unconfigured.body.error,
    "El servicio de correo no está configurado.",
  );
  assert.equal(sentMessages.length, 13);

  console.log(
    "Pruebas de correo aprobadas: envío y confirmación simulados, fallo parcial, límite y variables de entorno. No se contactó Mailcow.",
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
