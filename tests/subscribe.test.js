"use strict";

const assert = require("node:assert/strict");
const Module = require("node:module");

const sentMessages = [];
let transportOptions;
const originalLoad = Module._load;
Module._load = function loadWithMock(request, parent, isMain) {
  if (request === "nodemailer") {
    return {
      createTransport(options) {
        transportOptions = options;
        return {
          async sendMail(message) {
            sentMessages.push(message);
            return { messageId: "mock-message" };
          },
        };
      },
    };
  }
  return originalLoad.call(this, request, parent, isMain);
};

process.env.SMTP_HOST = "mail.alvarezjose.me";
process.env.SMTP_PORT = "587";
process.env.SMTP_USER = "general@alvarezjose.me";
process.env.SMTP_PASSWORD = "test-only-not-a-real-password";
process.env.SMTP_FROM = "noreply@alvarezjose.me";
process.env.NOTIFY_TO = "correo@alvarezjose.me";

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
  assert.deepEqual(success.body, { ok: true });
  assert.equal(
    success.headers["access-control-allow-origin"],
    "https://alvarezjose.me",
  );
  assert.equal(sentMessages.length, 1);
  assert.equal(sentMessages[0].from.address, "noreply@alvarezjose.me");
  assert.equal(sentMessages[0].to, "correo@alvarezjose.me");
  assert.equal(sentMessages[0].replyTo, "ana+test@example.com");
  assert.equal(transportOptions.host, "mail.alvarezjose.me");
  assert.equal(transportOptions.port, 587);
  assert.equal(transportOptions.secure, false);
  assert.equal(transportOptions.requireTLS, true);

  const invalidConsent = await call({
    ip: "192.0.2.12",
    body: {
      email: "ana@example.com",
      consent: "no",
      submitted_at: submittedAt,
    },
  });
  assert.equal(invalidConsent.statusCode, 400);
  assert.equal(sentMessages.length, 1);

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
  assert.equal(sentMessages.length, 1);

  const invalidOrigin = await call({
    origin: "https://example.invalid",
    body: {
      email: "ana@example.com",
      consent: "yes",
      submitted_at: submittedAt,
    },
  });
  assert.equal(invalidOrigin.statusCode, 403);
  assert.equal(sentMessages.length, 1);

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
  assert.equal(sentMessages.length, 1);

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
  assert.equal(sentMessages.length, 1);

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
  assert.equal(sentMessages.length, 6);

  const savedPassword = process.env.SMTP_PASSWORD;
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
  assert.equal(sentMessages.length, 6);
  process.env.SMTP_PASSWORD = savedPassword;

  console.log(
    "Vercel subscription endpoint tests passed (SMTP mocked; no messages sent; throttle and secret handling verified).",
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
