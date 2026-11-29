const test = require("node:test");
const assert = require("node:assert/strict");

const ContactForm = require("../js/contact-form.js");

function validPayload(overrides = {}) {
  return {
    name: "  Anna  ",
    audience: " Koło naukowe ",
    email: " ANNA@EXAMPLE.COM ",
    message: " Chcę dowiedzieć się więcej o programie. ",
    consent: true,
    turnstileToken: "verified-token",
    ...overrides
  };
}

test("normalizes a valid payload", () => {
  const result = ContactForm.validatePayload(validPayload(), { requireTurnstile: true });

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.equal(result.value.name, "Anna");
  assert.equal(result.value.audience, "Koło naukowe");
  assert.equal(result.value.email, "anna@example.com");
  assert.equal(result.value.message, "Chcę dowiedzieć się więcej o programie.");
});

test("requires name, email, message and consent", () => {
  const result = ContactForm.validatePayload(validPayload({
    name: "",
    email: "",
    message: "",
    consent: false
  }));

  assert.equal(result.valid, false);
  assert.match(result.errors.name, /imię/i);
  assert.match(result.errors.email, /e-mail/i);
  assert.match(result.errors.message, /wiadomość/i);
  assert.match(result.errors.consent, /zgodę/i);
});

test("rejects malformed email and values outside length limits", () => {
  const result = ContactForm.validatePayload(validPayload({
    name: "A",
    audience: "x".repeat(101),
    email: "name\n@example.com",
    message: "za krótko"
  }));

  assert.equal(result.valid, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.audience);
  assert.ok(result.errors.email);
  assert.ok(result.errors.message);
});

test("allows an empty optional audience", () => {
  const result = ContactForm.validatePayload(validPayload({ audience: "" }));

  assert.equal(result.valid, true);
  assert.equal(result.value.audience, "");
});

test("requires a Turnstile token only when requested", () => {
  const withoutRequirement = ContactForm.validatePayload(validPayload({ turnstileToken: "" }));
  const withRequirement = ContactForm.validatePayload(validPayload({ turnstileToken: "" }), { requireTurnstile: true });

  assert.equal(withoutRequirement.valid, true);
  assert.equal(withRequirement.valid, false);
  assert.match(withRequirement.errors.turnstileToken, /zabezpieczenie/i);
});

test("rejects control characters in identity fields", () => {
  const result = ContactForm.validatePayload(validPayload({
    name: "Anna\u0000Nowak",
    audience: "Studenci\u0007"
  }));

  assert.equal(result.valid, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.audience);
});
