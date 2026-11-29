const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadBackend(overrides = {}) {
  const sent = [];
  const context = {
    console: { log() {}, error() {} },
    MailApp: {
      sendEmail(options) { sent.push(options); },
      getRemainingDailyQuota() { return 100; }
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: "SHA_256" },
      Charset: { UTF_8: "UTF_8" },
      computeDigest(_algorithm, value) {
        return Array.from(Buffer.from(String(value), "utf8"));
      },
      base64EncodeWebSafe(bytes) {
        return Buffer.from(bytes).toString("base64url");
      },
      formatDate(date) {
        return new Date(date).toISOString().slice(0, 10).replaceAll("-", "");
      }
    },
    Session: { getScriptTimeZone() { return "Europe/Warsaw"; } },
    ...overrides
  };

  vm.createContext(context);
  const source = fs.readFileSync(
    path.join(__dirname, "..", "integrations", "google-apps-script", "contact-form", "Code.gs"),
    "utf8"
  );
  vm.runInContext(source, context);
  return { context, sent };
}

function validPayload(context, overrides = {}) {
  return context.normalizePayload_({
    name: "Anna",
    audience: "Koło naukowe",
    email: "anna@example.com",
    message: "Chcę dowiedzieć się więcej o programie.",
    consent: true,
    startedAt: Date.now() - 5000,
    submissionId: "12345678-1234-1234-1234-123456789012",
    visitorId: "87654321-4321-4321-4321-210987654321",
    turnstileToken: "verified-token",
    ...overrides
  });
}

test("backend rejects header injection and oversized content", () => {
  const { context } = loadBackend();
  const injected = validPayload(context, { email: "anna@example.com\nBcc: attacker@example.com" });
  const oversized = validPayload(context, { message: "x".repeat(3001) });

  assert.equal(context.validatePayload_(injected).valid, false);
  assert.equal(context.validatePayload_(oversized).valid, false);
});

test("email generation fixes recipient and subject and escapes user HTML", () => {
  const { context, sent } = loadBackend();
  const payload = validPayload(context, {
    name: "<script>alert(1)</script>",
    message: "Wiadomość <img src=x onerror=alert(1)>"
  });

  context.sendContactEmail_("kontakt@kanalstudencki.pl", payload);

  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "kontakt@kanalstudencki.pl");
  assert.equal(sent[0].subject, "Nowa wiadomość ze strony Mentorzy");
  assert.equal(sent[0].replyTo, "anna@example.com");
  assert.doesNotMatch(sent[0].htmlBody, /<script>|<img/);
  assert.match(sent[0].htmlBody, /&lt;script&gt;/);
});

test("per-email rate limit blocks the fourth request in a window", () => {
  const { context } = loadBackend();
  const cacheValues = new Map();
  const propertyValues = new Map();
  const cache = {
    get(key) { return cacheValues.get(key) || null; },
    put(key, value) { cacheValues.set(key, value); }
  };
  const properties = {
    getProperty(key) { return propertyValues.get(key) || null; },
    setProperty(key, value) { propertyValues.set(key, value); }
  };
  const payload = validPayload(context);
  const now = Date.now();

  assert.equal(context.applyRateLimits_(cache, properties, payload, now).allowed, true);
  assert.equal(context.applyRateLimits_(cache, properties, payload, now + 1).allowed, true);
  assert.equal(context.applyRateLimits_(cache, properties, payload, now + 2).allowed, true);

  const blocked = context.applyRateLimits_(cache, properties, payload, now + 3);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfter > 0);
});
