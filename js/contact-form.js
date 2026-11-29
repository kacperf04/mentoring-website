(function (root, factory) {
  "use strict";

  var api = factory();

  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.ContactForm = api;

  if (root && root.document) {
    if (root.document.readyState === "loading") {
      root.document.addEventListener("DOMContentLoaded", api.init);
    } else {
      api.init();
    }
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var CONTROL_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
  var TURNSTILE_SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  var REQUEST_TIMEOUT_MS = 15000;

  function cleanLine(value) {
    return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  }

  function cleanMessage(value) {
    return typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : "";
  }

  function validatePayload(payload, options) {
    var source = payload && typeof payload === "object" ? payload : {};
    var requireTurnstile = Boolean(options && options.requireTurnstile);
    var value = {
      name: cleanLine(source.name),
      audience: cleanLine(source.audience),
      email: cleanLine(source.email).toLowerCase(),
      message: cleanMessage(source.message),
      consent: source.consent === true,
      turnstileToken: cleanLine(source.turnstileToken)
    };
    var errors = {};

    if (!value.name) errors.name = "Podaj imię.";
    else if (value.name.length < 2 || value.name.length > 80 || CONTROL_CHARACTERS.test(value.name)) {
      errors.name = "Imię powinno mieć od 2 do 80 znaków.";
    }

    if (value.audience.length > 100 || CONTROL_CHARACTERS.test(value.audience)) {
      errors.audience = "Ta informacja może mieć maksymalnie 100 znaków.";
    }

    if (!value.email) errors.email = "Podaj adres e-mail.";
    else if (value.email.length > 254 || !EMAIL_PATTERN.test(value.email) || CONTROL_CHARACTERS.test(value.email)) {
      errors.email = "Podaj poprawny adres e-mail.";
    }

    if (!value.message) errors.message = "Napisz wiadomość.";
    else if (value.message.length < 10) errors.message = "Wiadomość powinna mieć co najmniej 10 znaków.";
    else if (value.message.length > 3000 || CONTROL_CHARACTERS.test(value.message)) {
      errors.message = "Wiadomość może mieć maksymalnie 3000 znaków.";
    }

    if (!value.consent) errors.consent = "Zaznacz zgodę na przetwarzanie danych.";
    if (requireTurnstile && !value.turnstileToken) {
      errors.turnstileToken = "Potwierdź zabezpieczenie antybotowe.";
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
      value: value
    };
  }

  function metaContent(name) {
    var element = document.querySelector('meta[name="' + name + '"]');
    return element ? element.getAttribute("content").trim() : "";
  }

  function randomId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();

    var values = new Uint32Array(4);
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
      window.crypto.getRandomValues(values);
      return Array.prototype.map.call(values, function (value) {
        return value.toString(16).padStart(8, "0");
      }).join("");
    }

    return String(Date.now()) + "-" + Math.random().toString(36).slice(2);
  }

  function visitorId() {
    var storageKey = "mentor_contact_visitor_id";

    try {
      var existing = window.localStorage.getItem(storageKey);
      if (existing) return existing;

      var created = randomId();
      window.localStorage.setItem(storageKey, created);
      return created;
    } catch (error) {
      return randomId();
    }
  }

  function loadTurnstile() {
    if (window.turnstile && typeof window.turnstile.render === "function") {
      return Promise.resolve(window.turnstile);
    }

    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[data-contact-turnstile="true"]');
      var script = existing || document.createElement("script");
      var attempts = 0;
      var timer;

      function finish() {
        window.clearInterval(timer);
        if (window.turnstile && typeof window.turnstile.render === "function") resolve(window.turnstile);
        else reject(new Error("Turnstile API unavailable"));
      }

      function waitForApi() {
        attempts += 1;
        if (window.turnstile && typeof window.turnstile.render === "function") finish();
        else if (attempts >= 50) finish();
      }

      if (!existing) {
        script.src = TURNSTILE_SCRIPT;
        script.async = true;
        script.defer = true;
        script.dataset.contactTurnstile = "true";
        script.addEventListener("error", function () {
          window.clearInterval(timer);
          reject(new Error("Turnstile failed to load"));
        }, { once: true });
        document.head.appendChild(script);
      }

      timer = window.setInterval(waitForApi, 100);
      waitForApi();
    });
  }

  function init() {
    var form = document.getElementById("mentorContactForm");
    if (!form || form.dataset.contactInitialized === "true") return;

    form.dataset.contactInitialized = "true";

    var endpoint = metaContent("contact-form-endpoint");
    var siteKey = metaContent("contact-turnstile-site-key");
    var submitButton = document.getElementById("mentorContactSubmit");
    var status = document.getElementById("mentorContactStatus");
    var success = document.getElementById("mentorContactSuccess");
    var turnstileMount = document.getElementById("mentorContactTurnstile");
    var startedAt = Date.now();
    var currentSubmissionId = randomId();
    var currentVisitorId = visitorId();
    var turnstileToken = "";
    var turnstileWidgetId = null;

    function setStatus(message, isError) {
      status.textContent = message || "";
      status.classList.toggle("is-error", Boolean(isError));
    }

    function setBusy(isBusy) {
      form.classList.toggle("is-submitting", isBusy);
      form.setAttribute("aria-busy", isBusy ? "true" : "false");
      submitButton.disabled = isBusy || !turnstileToken;
      submitButton.querySelector("span:first-child").textContent = isBusy ? "Wysyłam" : "Wyślij";
    }

    function fieldContainer(name) {
      var control = form.elements[name];
      if (!control) return null;
      return name === "consent" ? control.closest(".mentor-contact-consent") : control.closest(".mentor-contact-field");
    }

    function setFieldError(name, message) {
      var error = form.querySelector('[data-error-for="' + name + '"]');
      var control = name === "turnstileToken" ? turnstileMount : form.elements[name];
      var container = name === "turnstileToken" ? null : fieldContainer(name);

      if (error) error.textContent = message || "";
      if (container) container.classList.toggle("is-invalid", Boolean(message));
      if (control) control.setAttribute("aria-invalid", message ? "true" : "false");
    }

    function clearErrors() {
      form.querySelectorAll("[data-error-for]").forEach(function (element) {
        element.textContent = "";
      });
      form.querySelectorAll(".is-invalid").forEach(function (element) {
        element.classList.remove("is-invalid");
      });
      form.querySelectorAll('[aria-invalid="true"]').forEach(function (element) {
        element.setAttribute("aria-invalid", "false");
      });
    }

    function showErrors(errors) {
      Object.keys(errors).forEach(function (name) {
        setFieldError(name, errors[name]);
      });

      var firstName = Object.keys(errors)[0];
      var firstControl = firstName === "turnstileToken" ? turnstileMount : form.elements[firstName];
      if (firstControl && typeof firstControl.focus === "function") firstControl.focus();
    }

    function resetCaptcha() {
      turnstileToken = "";
      submitButton.disabled = true;
      if (turnstileWidgetId !== null && window.turnstile) window.turnstile.reset(turnstileWidgetId);
    }

    function showSuccess() {
      form.hidden = true;
      success.hidden = false;
      success.focus();
    }

    function payloadFromForm() {
      return {
        name: form.elements.name.value,
        audience: form.elements.audience.value,
        email: form.elements.email.value,
        message: form.elements.message.value,
        consent: form.elements.consent.checked,
        website: form.elements.website.value,
        startedAt: startedAt,
        submissionId: currentSubmissionId,
        visitorId: currentVisitorId,
        turnstileToken: turnstileToken
      };
    }

    form.addEventListener("input", function (event) {
      if (event.target && event.target.name) setFieldError(event.target.name, "");
    });

    form.addEventListener("change", function (event) {
      if (event.target && event.target.name) setFieldError(event.target.name, "");
    });

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      clearErrors();
      setStatus("", false);

      var payload = payloadFromForm();
      var validation = validatePayload(payload, { requireTurnstile: true });

      if (!validation.valid) {
        showErrors(validation.errors);
        setStatus("Sprawdź zaznaczone pola.", true);
        return;
      }

      if (payload.website) {
        showSuccess();
        return;
      }

      if (!endpoint) {
        setStatus("Formularz nie został jeszcze połączony ze skrzynką. Napisz bezpośrednio na kontakt@kanalstudencki.pl.", true);
        return;
      }

      Object.assign(payload, validation.value);
      setBusy(true);

      var controller = typeof AbortController === "function" ? new AbortController() : null;
      var timeout = window.setTimeout(function () {
        if (controller) controller.abort();
      }, REQUEST_TIMEOUT_MS);

      try {
        var response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload),
          redirect: "follow",
          signal: controller ? controller.signal : undefined
        });
        var result = await response.json();

        if (!response.ok || !result || result.status !== "success") {
          throw new Error(result && result.message ? result.message : "Nie udało się wysłać wiadomości.");
        }

        showSuccess();
      } catch (error) {
        var message = error && error.name === "AbortError"
          ? "Serwer nie odpowiedział na czas. Spróbuj ponownie."
          : (error && error.message ? error.message : "Nie udało się wysłać wiadomości. Spróbuj ponownie.");
        setStatus(message, true);
        resetCaptcha();
      } finally {
        window.clearTimeout(timeout);
        setBusy(false);
      }
    });

    submitButton.disabled = true;

    if (!endpoint || !siteKey) {
      setStatus("Formularz będzie dostępny po zakończeniu konfiguracji. Możesz już teraz napisać na kontakt@kanalstudencki.pl.", true);
      return;
    }

    setStatus("Ładuję zabezpieczenie formularza…", false);

    loadTurnstile().then(function (turnstile) {
      turnstileWidgetId = turnstile.render(turnstileMount, {
        sitekey: siteKey,
        action: "contact",
        theme: "light",
        callback: function (token) {
          turnstileToken = token;
          setFieldError("turnstileToken", "");
          setStatus("", false);
          submitButton.disabled = false;
        },
        "expired-callback": function () {
          turnstileToken = "";
          submitButton.disabled = true;
          setFieldError("turnstileToken", "Potwierdź zabezpieczenie ponownie.");
        },
        "error-callback": function () {
          turnstileToken = "";
          submitButton.disabled = true;
          setStatus("Nie udało się załadować zabezpieczenia. Odśwież stronę lub napisz do nas e-mailem.", true);
        }
      });
    }).catch(function () {
      setStatus("Nie udało się załadować zabezpieczenia. Odśwież stronę lub napisz do nas e-mailem.", true);
    });
  }

  return {
    init: init,
    validatePayload: validatePayload
  };
});
