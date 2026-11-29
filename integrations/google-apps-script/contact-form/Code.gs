var CONTACT_DEFAULTS = Object.freeze({
  maxRequestBytes: 12000,
  minDwellMs: 3000,
  maxDwellMs: 86400000,
  rateWindowSeconds: 600,
  emailRateLimit: 3,
  visitorRateLimit: 5,
  globalRateLimit: 50,
  dailyLimit: 100,
  idempotencySeconds: 21600
});

var CONTACT_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var CONTACT_ID_PATTERN = /^[a-zA-Z0-9-]{16,128}$/;
var CONTACT_CONTROL_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

function doGet() {
  return jsonResponse_({
    status: "error",
    message: "Ten endpoint przyjmuje wyłącznie żądania POST."
  });
}

function doPost(event) {
  var raw = event && event.postData && typeof event.postData.contents === "string"
    ? event.postData.contents
    : "";

  if (!raw || raw.length > CONTACT_DEFAULTS.maxRequestBytes) {
    return clientError_("Nieprawidłowe dane formularza.");
  }

  var incoming;
  try {
    incoming = JSON.parse(raw);
  } catch (error) {
    return clientError_("Nieprawidłowe dane formularza.");
  }

  if (cleanLine_(incoming.website)) {
    logEvent_("honeypot", incoming.submissionId);
    return successResponse_();
  }

  var payload = normalizePayload_(incoming);
  var validation = validatePayload_(payload);

  if (!validation.valid) {
    logEvent_("validation_rejected", payload.submissionId);
    return clientError_("Sprawdź poprawność danych i spróbuj ponownie.");
  }

  var now = Date.now();
  var dwellTime = now - payload.startedAt;
  if (dwellTime < CONTACT_DEFAULTS.minDwellMs || dwellTime > CONTACT_DEFAULTS.maxDwellMs) {
    logEvent_("dwell_rejected", payload.submissionId);
    return clientError_("Odśwież stronę i spróbuj ponownie.");
  }

  var properties = PropertiesService.getScriptProperties();
  var recipient = cleanLine_(properties.getProperty("CONTACT_RECIPIENT"));
  var turnstileSecret = cleanLine_(properties.getProperty("TURNSTILE_SECRET"));
  var allowedHostnames = parseHostnames_(properties.getProperty("ALLOWED_HOSTNAMES"));

  if (!isEmail_(recipient) || !turnstileSecret || !allowedHostnames.length) {
    logEvent_("configuration_error", payload.submissionId);
    return serverError_();
  }

  var duplicateKey = "contact_submission_" + hash_(payload.submissionId);
  var cache = CacheService.getScriptCache();
  if (cache.get(duplicateKey)) return successResponse_();

  var turnstileResult = verifyTurnstile_(payload.turnstileToken, turnstileSecret, allowedHostnames);
  if (!turnstileResult.valid) {
    logEvent_("turnstile_rejected", payload.submissionId);
    return clientError_("Weryfikacja antybotowa wygasła. Potwierdź ją ponownie.");
  }

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) {
    return retryResponse_("Formularz jest chwilowo zajęty. Spróbuj ponownie za moment.", 10);
  }

  try {
    if (cache.get(duplicateKey)) return successResponse_();

    if (MailApp.getRemainingDailyQuota() < 1) {
      logEvent_("mail_quota_exhausted", payload.submissionId);
      return serverError_();
    }

    var limitResult = applyRateLimits_(cache, properties, payload, now);
    if (!limitResult.allowed) {
      logEvent_("rate_limited", payload.submissionId);
      return retryResponse_("Wysłano zbyt wiele wiadomości. Spróbuj ponownie później.", limitResult.retryAfter);
    }

    sendContactEmail_(recipient, payload);
    cache.put(duplicateKey, "sent", CONTACT_DEFAULTS.idempotencySeconds);
    logEvent_("sent", payload.submissionId);
    return successResponse_();
  } catch (error) {
    console.error(JSON.stringify({ event: "send_failed", submission: hash_(payload.submissionId) }));
    return serverError_();
  } finally {
    lock.releaseLock();
  }
}

function normalizePayload_(source) {
  var payload = source && typeof source === "object" ? source : {};

  return {
    name: cleanLine_(payload.name),
    audience: cleanLine_(payload.audience),
    email: cleanLine_(payload.email).toLowerCase(),
    message: cleanMessage_(payload.message),
    consent: payload.consent === true,
    startedAt: Number(payload.startedAt),
    submissionId: cleanLine_(payload.submissionId),
    visitorId: cleanLine_(payload.visitorId),
    turnstileToken: cleanLine_(payload.turnstileToken)
  };
}

function validatePayload_(payload) {
  var errors = [];

  if (payload.name.length < 2 || payload.name.length > 80 || CONTACT_CONTROL_CHARACTERS.test(payload.name)) {
    errors.push("name");
  }
  if (payload.audience.length > 100 || CONTACT_CONTROL_CHARACTERS.test(payload.audience)) {
    errors.push("audience");
  }
  if (!isEmail_(payload.email) || payload.email.length > 254 || CONTACT_CONTROL_CHARACTERS.test(payload.email)) {
    errors.push("email");
  }
  if (payload.message.length < 10 || payload.message.length > 3000 || CONTACT_CONTROL_CHARACTERS.test(payload.message)) {
    errors.push("message");
  }
  if (!payload.consent) errors.push("consent");
  if (!isFinite(payload.startedAt) || payload.startedAt <= 0) errors.push("startedAt");
  if (!CONTACT_ID_PATTERN.test(payload.submissionId)) errors.push("submissionId");
  if (!CONTACT_ID_PATTERN.test(payload.visitorId)) errors.push("visitorId");
  if (!payload.turnstileToken || payload.turnstileToken.length > 2048) errors.push("turnstileToken");

  return { valid: errors.length === 0, errors: errors };
}

function verifyTurnstile_(token, secret, allowedHostnames) {
  try {
    var response = UrlFetchApp.fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "post",
      payload: {
        secret: secret,
        response: token
      },
      muteHttpExceptions: true,
      followRedirects: true
    });
    var result = JSON.parse(response.getContentText());
    var hostname = cleanLine_(result.hostname).toLowerCase();
    var hostnameAllowed = allowedHostnames.indexOf(hostname) !== -1;

    return {
      valid: response.getResponseCode() === 200 && result.success === true && result.action === "contact" && hostnameAllowed
    };
  } catch (error) {
    return { valid: false };
  }
}

function applyRateLimits_(cache, properties, payload, now) {
  var windowSeconds = integerProperty_(properties, "RATE_WINDOW_SECONDS", CONTACT_DEFAULTS.rateWindowSeconds, 60, 3600);
  var windowMs = windowSeconds * 1000;
  var buckets = [
    {
      key: "contact_rate_email_" + hash_(payload.email),
      limit: integerProperty_(properties, "EMAIL_RATE_LIMIT", CONTACT_DEFAULTS.emailRateLimit, 1, 20)
    },
    {
      key: "contact_rate_visitor_" + hash_(payload.visitorId),
      limit: integerProperty_(properties, "VISITOR_RATE_LIMIT", CONTACT_DEFAULTS.visitorRateLimit, 1, 30)
    },
    {
      key: "contact_rate_global",
      limit: integerProperty_(properties, "GLOBAL_RATE_LIMIT", CONTACT_DEFAULTS.globalRateLimit, 5, 500)
    }
  ];

  for (var index = 0; index < buckets.length; index += 1) {
    var result = incrementWindow_(cache, buckets[index].key, buckets[index].limit, windowSeconds, windowMs, now);
    if (!result.allowed) return result;
  }

  var dailyLimit = integerProperty_(properties, "DAILY_LIMIT", CONTACT_DEFAULTS.dailyLimit, 1, 1000);
  var timezone = Session.getScriptTimeZone() || "Europe/Warsaw";
  var dayKey = "CONTACT_DAILY_" + Utilities.formatDate(new Date(now), timezone, "yyyyMMdd");
  var dailyCount = Number(properties.getProperty(dayKey) || 0);

  if (dailyCount >= dailyLimit) {
    return { allowed: false, retryAfter: 3600 };
  }

  properties.setProperty(dayKey, String(dailyCount + 1));
  return { allowed: true, retryAfter: 0 };
}

function incrementWindow_(cache, key, limit, ttlSeconds, windowMs, now) {
  var stored;
  try {
    stored = JSON.parse(cache.get(key) || "null");
  } catch (error) {
    stored = null;
  }

  if (!stored || !isFinite(stored.resetAt) || stored.resetAt <= now) {
    stored = { count: 0, resetAt: now + windowMs };
  }

  if (stored.count >= limit) {
    return {
      allowed: false,
      retryAfter: Math.max(1, Math.ceil((stored.resetAt - now) / 1000))
    };
  }

  stored.count += 1;
  cache.put(key, JSON.stringify(stored), ttlSeconds);
  return { allowed: true, retryAfter: 0 };
}

function sendContactEmail_(recipient, payload) {
  var audience = payload.audience || "Nie podano";
  var plainBody = [
    "Nowa wiadomość ze strony Mentorzy",
    "",
    "Imię: " + payload.name,
    "E-mail: " + payload.email,
    "Kto się zgłasza: " + audience,
    "",
    "Wiadomość:",
    payload.message,
    "",
    "Identyfikator zgłoszenia: " + payload.submissionId
  ].join("\n");
  var htmlBody = [
    '<div style="font-family:Arial,sans-serif;color:#291942;line-height:1.55">',
    '<h2 style="margin:0 0 20px">Nowa wiadomość ze strony Mentorzy</h2>',
    '<p><strong>Imię:</strong> ' + escapeHtml_(payload.name) + '<br>',
    '<strong>E-mail:</strong> ' + escapeHtml_(payload.email) + '<br>',
    '<strong>Kto się zgłasza:</strong> ' + escapeHtml_(audience) + '</p>',
    '<p><strong>Wiadomość:</strong><br>' + escapeHtml_(payload.message).replace(/\n/g, "<br>") + '</p>',
    '<p style="color:#777;font-size:12px">Identyfikator zgłoszenia: ' + escapeHtml_(payload.submissionId) + '</p>',
    '</div>'
  ].join("");

  MailApp.sendEmail({
    to: recipient,
    subject: "Nowa wiadomość ze strony Mentorzy",
    body: plainBody,
    htmlBody: htmlBody,
    replyTo: payload.email,
    name: "Fundacja Kanał Studencki"
  });
}

function cleanLine_(value) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function cleanMessage_(value) {
  return typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : "";
}

function isEmail_(value) {
  return typeof value === "string" && value.length <= 254 && CONTACT_EMAIL_PATTERN.test(value);
}

function parseHostnames_(value) {
  return cleanLine_(value).split(",").map(function (hostname) {
    return hostname.trim().toLowerCase();
  }).filter(function (hostname) {
    return Boolean(hostname);
  });
}

function integerProperty_(properties, name, fallback, minimum, maximum) {
  var rawValue = properties.getProperty(name);
  if (rawValue === null || rawValue === "") return fallback;

  var value = Number(rawValue);
  if (!isFinite(value)) return fallback;
  return Math.max(minimum, Math.min(maximum, Math.floor(value)));
}

function hash_(value) {
  var digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(value || ""),
    Utilities.Charset.UTF_8
  );
  return Utilities.base64EncodeWebSafe(digest).slice(0, 24);
}

function escapeHtml_(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function logEvent_(eventName, submissionId) {
  console.log(JSON.stringify({ event: eventName, submission: hash_(submissionId) }));
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function successResponse_() {
  return jsonResponse_({
    status: "success",
    message: "Wiadomość została wysłana."
  });
}

function clientError_(message) {
  return jsonResponse_({ status: "error", message: message });
}

function retryResponse_(message, retryAfter) {
  return jsonResponse_({
    status: "error",
    message: message,
    retryAfter: retryAfter
  });
}

function serverError_() {
  return jsonResponse_({
    status: "error",
    message: "Nie udało się wysłać wiadomości. Spróbuj ponownie później lub napisz do nas e-mailem."
  });
}
