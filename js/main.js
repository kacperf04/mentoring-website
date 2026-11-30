/* =====================================================
   Mentoring Studencki — interakcje
===================================================== */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- historie uczestników ---------- */
  function initSuccessStories() {
    var grid = document.getElementById("storiesGrid");
    if (!grid) return;

    function initials(name) {
      return name.split(/\s+/).map(function (part) { return part.charAt(0); }).slice(0, 2).join("").toUpperCase();
    }

    function renderStory(story, index) {
      var name = typeof story.name === "string" && story.name.trim() ? story.name.trim() : "Uczestnik programu";
      var description = typeof story.description === "string" ? story.description.trim() : "";
      var path = typeof story.path === "string" && story.path.trim() ? story.path.trim() : "ścieżka rozwoju";
      var imageName = typeof story.img_path === "string" ? story.img_path : story.img;
      var card = document.createElement("article");
      card.className = "story reveal";
      card.style.transitionDelay = Math.min(index * 60, 240) + "ms";

      var imageWrap = document.createElement("div");
      imageWrap.className = "story-image";
      var fallback = document.createElement("span");
      fallback.className = "story-image-fallback";
      fallback.textContent = initials(name);
      imageWrap.appendChild(fallback);
      if (imageName) {
        var image = document.createElement("img");
        image.src = "img/success_stories/" + imageName;
        image.alt = "Zdjęcie: " + name;
        image.loading = "lazy";
        image.addEventListener("load", function () { fallback.hidden = true; });
        image.addEventListener("error", function () { image.remove(); });
        imageWrap.appendChild(image);
      }

      var body = document.createElement("div");
      body.className = "story-body";

      var quote = document.createElement("p");
      quote.className = "story-q";
      quote.textContent = description;
      body.appendChild(quote);

      var who = document.createElement("div");
      who.className = "story-who";
      var identity = document.createElement("span");
      var nameEl = document.createElement("b");
      nameEl.textContent = name;
      var roleEl = document.createElement("small");
      roleEl.textContent = "ścieżka: " + path;
      identity.appendChild(nameEl);
      identity.appendChild(roleEl);
      who.appendChild(imageWrap);
      who.appendChild(identity);
      body.appendChild(who);
      card.appendChild(body);
      return card;
    }

    fetch("success-stories.json", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("Nie udało się pobrać historii.");
        return response.json();
      })
      .then(function (data) {
        var stories = Array.isArray(data) ? data : Object.keys(data).sort(function (a, b) { return Number(a) - Number(b); }).map(function (key) { return data[key]; });
        if (!stories.length) throw new Error("Brak historii do wyświetlenia.");
        grid.replaceChildren();
        stories.forEach(function (story, index) { grid.appendChild(renderStory(story, index)); });
        grid.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });

        var previous = document.getElementById("storiesPrev");
        var next = document.getElementById("storiesNext");
        var track = grid.closest(".stories-track");
        function carouselStep() {
          var card = grid.querySelector(".story");
          return card ? card.getBoundingClientRect().width + 20 : grid.clientWidth;
        }
        function updateCarouselControls() {
          var maxScroll = grid.scrollWidth - grid.clientWidth;
          previous.disabled = grid.scrollLeft <= 8;
          next.disabled = grid.scrollLeft >= maxScroll - 8;
          if (track) {
            track.classList.toggle("at-start", grid.scrollLeft <= 8);
            track.classList.toggle("at-end", grid.scrollLeft >= maxScroll - 8);
          }
        }
        function moveCarousel(direction) {
          var maxScroll = Math.max(0, grid.scrollWidth - grid.clientWidth);
          var target = Math.max(0, Math.min(grid.scrollLeft + direction * carouselStep(), maxScroll));
          grid.scrollTo({ left: target, behavior: reduced ? "auto" : "smooth" });
        }
        previous.addEventListener("click", function () { moveCarousel(-1); });
        next.addEventListener("click", function () { moveCarousel(1); });
        grid.addEventListener("scroll", updateCarouselControls, { passive: true });
        window.addEventListener("resize", updateCarouselControls);
        updateCarouselControls();
      })
      .catch(function () {
        grid.replaceChildren();
        var status = document.createElement("p");
        status.className = "stories-status";
        status.textContent = "Historie uczestników są chwilowo niedostępne. Spróbuj ponownie za chwilę.";
        grid.appendChild(status);
      });
  }

  initSuccessStories();

  // Flaga do wyświetlania formularzy
  var MENTEE_APPLICATION_FORMS_ENABLED = false;

  var applicationCtas = Array.from(document.querySelectorAll("[data-application-cta]"));
  applicationCtas.forEach(function (cta) {
    var open = MENTEE_APPLICATION_FORMS_ENABLED;
    cta.href = open
      ? (cta.getAttribute("data-open-href") || "mentees.html#application")
      : "mentees.html#rekrutacja";
    cta.textContent = open
      ? (cta.getAttribute("data-open-label") || cta.textContent)
      : (cta.getAttribute("data-closed-label") || "Kalendarz rekrutacji");
  });

  var applicationSection = document.getElementById("application");
  if (applicationSection && !MENTEE_APPLICATION_FORMS_ENABLED) {
    applicationSection.classList.add("forms-disabled");
    applicationSection.hidden = true;
    var applicationHead = applicationSection.querySelector(".application-head");
    var applicationRoleSwitch = applicationSection.querySelector(".application-role-switch");
    var applicationShell = applicationSection.querySelector(".application-shell");
    var applicationAvailability = document.getElementById("applicationAvailability");
    if (applicationHead) applicationHead.hidden = true;
    if (applicationRoleSwitch) applicationRoleSwitch.hidden = true;
    if (applicationShell) applicationShell.hidden = true;
    if (applicationAvailability) applicationAvailability.hidden = false;
  }

  /* Obługa formularza newslettera */
  async function handleNewsletterFormSubmit(event) {
    event.preventDefault();

    const form = event.target;
    const emailInput = form.email.value;
    const honeyPot = form.website.value;
    const submitButton = form.querySelector('button[type="submit"]');
    const submitLabel = submitButton.querySelector(".button-label");
    const defaultSubmitLabel = submitLabel.textContent;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailInput)) {
      showToast("Podaj poprawny adres e-mail.", "error");
      return;
    }

    if (honeyPot) {
      form.reset();
      showToast("Dziękujemy za zapisanie się do newslettera!", "success");
      const popup = document.getElementById("popupNews");
      if (popup) popup.dispatchEvent(new Event("newsletter:success"));
      return;
    }

    if (localStorage.getItem("newsletter_subscribed")) {
      form.reset();
      showToast("Już jesteś zapisany!", "success");
      const popup = document.getElementById("popupNews");
      if (popup) popup.dispatchEvent(new Event("newsletter:success"));
      return;
    }

    submitLabel.textContent = "Zapisuję...";
    submitButton.classList.toggle("btn-orange-disabled");
    submitButton.disabled = true;

    const scriptURL = "https://script.google.com/macros/s/AKfycby6srDlpLF2tasRy7gmBka1ilSaHTspa8vKfxJhNf7YxgD-_fjPcWdRmpI5Dea54LL8/exec"; // i tak będzie widoczne w network tabie więc no worries, że jest odkryte

    try {
      const response = await fetch(scriptURL, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify({ email: emailInput })
      });

      const result = await response.json();

      if (result.status == "success" || result.message == "Już jesteś na liście!") {
        showToast("Dziękujemy za zapisanie się do newslettera!", "success");
        localStorage.setItem("newsletter_subscribed", "true");
        form.reset();
        const popup = document.getElementById("popupNews");
        if (popup) {
          popup.dispatchEvent(new Event("newsletter:success"));
        }
      } else {
        showToast(result.message || "Coś poszło nie tak. Spróbuj ponownie.", "error", result.message ? "" : "frown");
      }
    } catch (error) {
      showToast("Błąd połączenia. Spróbuj ponownie.", "error", "frown");
    } finally {
      submitLabel.textContent = defaultSubmitLabel;
      submitButton.classList.toggle("btn-orange-disabled");
      submitButton.disabled = false;
    }
  }

  const newsForms = document.querySelectorAll(".news-form");
  newsForms.forEach(form => {
    form.addEventListener("submit", handleNewsletterFormSubmit);
  });

  function showToast(message, type="success", iconName) {
    const container = document.getElementById("toast-container");

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;

    if (iconName) {
      const icon = document.createElement("span");
      icon.className = `lucide-icon lucide-${iconName}`;
      icon.setAttribute("aria-hidden", "true");
      toast.prepend(icon);
    }

    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3500);
  }

  /* ---------- popup newsletter ---------- */
  const NEWSLETTER_POPUP_ENABLED = false;
const popup = document.getElementById("popupNews");
  const popupClose = document.getElementById("popupClose");
 
  const isPopupDismissed = localStorage.getItem("popup_dismissed");
  const isSubscribed = localStorage.getItem("newsletter_subscribed");
 
  if (NEWSLETTER_POPUP_ENABLED && popup && !isPopupDismissed && !isSubscribed) {
    setTimeout(() => {
      popup.hidden = false;
      requestAnimationFrame(() => {
        popup.classList.add("show");
        popup.setAttribute("aria-hidden", "false");
      });
    }, 1000);
 
    const hidePopup = () => {
      popup.classList.remove("show");
      popup.setAttribute("aria-hidden", "true");
      localStorage.setItem("popup_dismissed", "true");
      
      setTimeout(() => {
        popup.hidden = true;
      }, 500); 
    };
 
    popupClose.addEventListener("click", hidePopup);
 
    popup.addEventListener("newsletter:success", () => {
      setTimeout(hidePopup, 500);
    });
  }



  /* ---------- mobile menu ---------- */
  var nav = document.querySelector(".nav");
  var burger = document.getElementById("burger");
  if (burger) {
    var desktopNav = window.matchMedia("(min-width: 1101px)");
    var closeMobileMenu = function () {
      nav.classList.remove("open");
      burger.setAttribute("aria-expanded", "false");
    };

    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.querySelectorAll(".mobile-menu a").forEach(function (a) {
      a.addEventListener("click", closeMobileMenu);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("open")) {
        closeMobileMenu();
        burger.focus();
      }
    });
    if (desktopNav.addEventListener) {
      desktopNav.addEventListener("change", function (event) {
        if (event.matches) closeMobileMenu();
      });
    } else {
      desktopNav.addListener(function (event) {
        if (event.matches) closeMobileMenu();
      });
    }
  }

  /* ---------- scroll reveal ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e, i) {
        if (e.isIntersecting) {
          e.target.style.transitionDelay = Math.min(i * 60, 240) + "ms";
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.15 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- marker underline ---------- */
  var marks = document.querySelectorAll(".mark");
  if ("IntersectionObserver" in window && !reduced) {
    var mio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-drawn"); mio.unobserve(e.target); }
      });
    }, { threshold: 0.7 });
    marks.forEach(function (m) { mio.observe(m); });
  } else {
    marks.forEach(function (m) { m.classList.add("is-drawn"); });
  }

  /* ---------- animated counters ---------- */
  function animateCount(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    var suffix = el.getAttribute("data-suffix") || "";
    if (reduced) { el.textContent = target + suffix; return; }
    var dur = 1400, start = null;
    function tick(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  var counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { animateCount(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  } else {
    counters.forEach(animateCount);
  }

  /* ---------- ścieżki: przełącznik roli (opis + rekrutacja) ---------- */
  var tabSpec = document.getElementById("tabSpec");
  var tabLider = document.getElementById("tabLider");
  var slider = document.querySelector(".pt-slider");
  var liderStep = document.querySelector(".tl-lider");
  var roleSpec = document.getElementById("roleSpec");
  var roleLider = document.getElementById("roleLider");

  function positionSlider(btn) {
    if (!slider || !btn) return;
    slider.style.width = btn.offsetWidth + "px";
    slider.style.transform = "translateX(" + (btn.offsetLeft - 6) + "px)";
  }
  function setPath(path) {
    var isLider = path === "lider";
    tabSpec.classList.toggle("active", !isLider);
    tabLider.classList.toggle("active", isLider);
    tabSpec.setAttribute("aria-selected", String(!isLider));
    tabLider.setAttribute("aria-selected", String(isLider));
    positionSlider(isLider ? tabLider : tabSpec);
    if (liderStep) liderStep.hidden = !isLider;
    if (roleSpec) roleSpec.classList.toggle("active", !isLider);
    if (roleLider) roleLider.classList.toggle("active", isLider);
    setApplicationRole(isLider ? "leader" : "mentee", false);
  }
  if (tabSpec && tabLider) {
    tabSpec.addEventListener("click", function () { setPath("spec"); });
    tabLider.addEventListener("click", function () { setPath("lider"); });
    window.addEventListener("resize", function () {
      positionSlider(tabLider.classList.contains("active") ? tabLider : tabSpec);
    });
    requestAnimationFrame(function () { setPath("spec"); });
  }

  /* ---------- wieloetapowe formularze Mentee i Mentee Lider ---------- */
  var applicationForms = {};
  var applicationRoleButtons = Array.from(document.querySelectorAll("[data-form-role]"));
  var applicationIntro = document.getElementById("applicationIntro");

  function createSubmissionId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  }

  function setApplicationRole(role) {
    var isLeader = role === "leader";
    applicationRoleButtons.forEach(function (button) {
      var active = button.getAttribute("data-form-role") === role;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });

    Object.keys(applicationForms).forEach(function (key) {
      var instance = applicationForms[key];
      var active = key === role;
      instance.form.hidden = !active || instance.completed;
      instance.progress.hidden = !active || instance.completed;
      if (instance.success) instance.success.hidden = !active || !instance.completed;
    });

    if (applicationIntro) {
      applicationIntro.textContent = isLeader
        ? "Formularz lidera ma sześć kroków. Zatrzymaj się przy pytaniach liderskich - nie szukamy jednego dobrego klucza, tylko Twojego sposobu myślenia."
        : "Wybierz rolę, która najlepiej pasuje do Twojego pomysłu na udział w programie. Formularz możesz wypełnić spokojnie, krok po kroku.";
    }
  }

  function prepareApplicationPayload(payload, applicationType) {
    payload.education = [
      payload.education_university,
      payload.education_field,
      payload.education_semester
    ].join(" / ");
    delete payload.education_university;
    delete payload.education_field;
    delete payload.education_semester;
    payload.interview_availability = [
      payload.interview_availability_1,
      payload.interview_availability_2,
      payload.interview_availability_3
    ].join("\n");
    delete payload.interview_availability_1;
    delete payload.interview_availability_2;
    delete payload.interview_availability_3;
    payload.application_type = applicationType;
    return payload;
  }

  async function fetchWithTimeout(url, options, timeoutMs, timeoutMessage) {
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = window.setTimeout(function () {
      if (controller) controller.abort();
    }, timeoutMs);
    var requestOptions = Object.assign({}, options || {});
    if (controller) requestOptions.signal = controller.signal;

    try {
      return await fetch(url, requestOptions);
    } catch (error) {
      if (error && error.name === "AbortError") {
        var timeoutError = new Error(timeoutMessage || "Serwer formularza nie odpowiedział na czas. Spróbuj ponownie.");
        timeoutError.isTimeout = true;
        throw timeoutError;
      }
      throw error;
    } finally {
      window.clearTimeout(timer);
    }
  }

  function initApplicationForm(config) {
    var form = document.getElementById(config.formId);
    if (!form) return;

    var formSteps = Array.from(form.querySelectorAll(".form-step"));
    var progress = document.getElementById(config.progressId);
    var formProgressBar = document.getElementById(config.progressBarId);
    var formProgressLabel = document.getElementById(config.progressLabelId);
    var formProgressCount = document.getElementById(config.progressCountId);
    var formProgressSteps = Array.from(progress.querySelectorAll(".progress-steps span"));
    var formPrev = document.getElementById(config.prevId);
    var formNext = document.getElementById(config.nextId);
    var formSubmit = document.getElementById(config.submitId);
    var formSuccess = document.getElementById(config.successId);
    var currentFormStep = 0;
    var formStartedAt = Date.now();
    var submissionId = createSubmissionId();

    function showFormStep(index, shouldScroll) {
      currentFormStep = Math.max(0, Math.min(index, formSteps.length - 1));
      formSteps.forEach(function (step, stepIndex) {
        var active = stepIndex === currentFormStep;
        step.hidden = !active;
        step.classList.toggle("active", active);
      });

      var stepNumber = currentFormStep + 1;
      formProgressBar.style.width = ((stepNumber / formSteps.length) * 100) + "%";
      formProgressLabel.textContent = formProgressSteps[currentFormStep] ? formProgressSteps[currentFormStep].textContent : "";
      formProgressCount.textContent = "Krok " + stepNumber + " z " + formSteps.length;
      formProgressBar.parentElement.setAttribute("aria-valuenow", String(stepNumber));
      formProgressSteps.forEach(function (step, stepIndex) {
        step.classList.toggle("active", stepIndex === currentFormStep);
      });
      formPrev.hidden = currentFormStep === 0;
      formNext.hidden = currentFormStep === formSteps.length - 1;
      formSubmit.hidden = currentFormStep !== formSteps.length - 1;
      if (shouldScroll) {
        var shell = form.closest(".application-shell");
        if (shell) shell.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      }
    }

    function getValidationMessage(field) {
      if (field.validity.valueMissing) return "Uzupełnij wymagane pole.";
      if (field.validity.typeMismatch) return "Podaj poprawny adres e-mail.";
      if (field.validity.tooLong) return "Skróć odpowiedź i spróbuj ponownie.";
      return "Sprawdź zaznaczoną odpowiedź.";
    }

    function validateCurrentStep() {
      var fields = Array.from(formSteps[currentFormStep].querySelectorAll("input, textarea, select"));
      var invalid = fields.find(function (field) { return !field.checkValidity(); });
      if (invalid) {
        invalid.focus();
        showToast(getValidationMessage(invalid), "error");
        return false;
      }
      return true;
    }

    function focusFirstInvalid() {
      var invalid = form.querySelector(":invalid");
      if (!invalid) return false;
      var step = invalid.closest(".form-step");
      var stepIndex = formSteps.indexOf(step);
      if (stepIndex >= 0 && stepIndex !== currentFormStep) showFormStep(stepIndex, false);
      invalid.focus();
      showToast(getValidationMessage(invalid), "error");
      return true;
    }

    async function getSubmissionChallenge(endpoint) {
      var separator = endpoint.indexOf("?") === -1 ? "?" : "&";
      var response;
      try {
        response = await fetchWithTimeout(
          endpoint + separator + "action=challenge",
          { method: "GET", cache: "no-store" },
          30000,
          "Nie udało się rozpocząć sesji formularza w wyznaczonym czasie. Odśwież stronę i spróbuj ponownie."
        );
      } catch (error) {
        if (error && error.isTimeout) throw error;
        throw new Error("Nie udało się połączyć z serwerem formularza. Sprawdź połączenie i spróbuj ponownie.");
      }
      if (!response.ok) throw new Error("Nie udało się połączyć z serwerem formularza. Spróbuj ponownie.");

      var result;
      try {
        result = await response.json();
      } catch (error) {
        throw new Error("Serwer formularza zwrócił nieprawidłową odpowiedź. Spróbuj ponownie za chwilę.");
      }
      if (result.status !== "success" || typeof result.challenge !== "string") {
        throw new Error(result.message || "Sesja formularza jest nieaktualna. Odśwież stronę i spróbuj ponownie.");
      }
      return result.challenge;
    }

    if (formNext) formNext.addEventListener("click", function () {
      if (validateCurrentStep()) showFormStep(currentFormStep + 1, true);
    });
    if (formPrev) formPrev.addEventListener("click", function () { showFormStep(currentFormStep - 1, true); });

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (focusFirstInvalid()) return;

      var endpoint = form.dataset.endpoint.trim();
      if (!endpoint) {
        showToast("Formularz nie jest jeszcze skonfigurowany. Spróbuj ponownie później.", "error");
        return;
      }
      if (/REPLACE_WITH|PASTE_|YOUR_/i.test(endpoint)) {
        showToast("Formularz lidera nie ma jeszcze skonfigurowanego adresu wysyłki.", "error");
        return;
      }

      var payload = prepareApplicationPayload(Object.fromEntries(new FormData(form).entries()), config.applicationType);
      payload.form_started_at = String(formStartedAt);
      payload.submission_id = submissionId;

      var submitLabel = formSubmit.querySelector(".button-label");
      var defaultSubmitLabel = submitLabel.textContent;
      formSubmit.disabled = true;
      formSubmit.classList.add("btn-orange-disabled");
      submitLabel.textContent = "Wysyłam...";

      try {
        payload.challenge = await getSubmissionChallenge(endpoint);
        var response;
        try {
          response = await fetchWithTimeout(endpoint, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(payload)
          }, 45000, "Wysyłka trwała zbyt długo. Nie klikaj ponownie, dopóki nie sprawdzisz, czy zgłoszenie nie zostało zapisane.");
        } catch (error) {
          if (error && error.isTimeout) throw error;
          throw new Error("Nie udało się połączyć z serwerem formularza. Sprawdź połączenie i spróbuj ponownie.");
        }

        var raw = await response.text();
        var result = {};
        try {
          result = raw ? JSON.parse(raw) : {};
        } catch (parseError) {
          throw new Error("Serwer formularza zwrócił nieprawidłową odpowiedź. Spróbuj ponownie za chwilę.");
        }
        if (result.status === "duplicate") {
          showToast(result.message || "Z tego adresu e-mail zgłoszenie zostało już wysłane.", "error");
          return;
        }
        if (!response.ok || result.status !== "success") throw new Error(result.message || "Nie udało się wysłać zgłoszenia.");

        form.hidden = true;
        progress.hidden = true;
        if (applicationForms[config.role]) applicationForms[config.role].completed = true;
        if (formSuccess) formSuccess.hidden = false;
        showToast("Zgłoszenie zostało wysłane.", "success");
      } catch (error) {
        showToast(error.message || "Nie udało się połączyć z serwerem formularza. Spróbuj ponownie.", "error");
      } finally {
        formSubmit.disabled = false;
        formSubmit.classList.remove("btn-orange-disabled");
        submitLabel.textContent = defaultSubmitLabel;
      }
    });

    applicationForms[config.role] = { form: form, progress: progress, success: formSuccess, completed: false };
    showFormStep(0, false);
  }

  initApplicationForm({ role: "mentee", applicationType: "Mentee", formId: "menteeApplicationForm", progressId: "menteeApplicationProgress", progressBarId: "menteeProgressBar", progressLabelId: "menteeProgressLabel", progressCountId: "menteeProgressCount", prevId: "menteePrev", nextId: "menteeNext", submitId: "menteeSubmit", successId: "menteeApplicationSuccess" });
  initApplicationForm({ role: "leader", applicationType: "Mentee Lider", formId: "leaderApplicationForm", progressId: "leaderApplicationProgress", progressBarId: "leaderProgressBar", progressLabelId: "leaderProgressLabel", progressCountId: "leaderProgressCount", prevId: "leaderPrev", nextId: "leaderNext", submitId: "leaderSubmit", successId: "leaderApplicationSuccess" });
  applicationRoleButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var role = button.getAttribute("data-form-role");
      setApplicationRole(role);
      if (role === "leader") setPath("lider");
      else setPath("spec");
    });
  });
  setApplicationRole("mentee");

  /* ---------- mentorzy: modal bio ---------- */
  var modal = document.getElementById("mentorModal");
  if (modal) {
    var mAvatar = document.getElementById("modalAvatar");
    var mName = document.getElementById("modalName");
    var mRole = document.getElementById("modalRole");
    var mBio = document.getElementById("modalBio");
    var lastFocus = null;

    function openModal(card) {
      lastFocus = card;
      var av = card.querySelector(".m-avatar");
      mAvatar.textContent = av.textContent;
      mAvatar.className = av.className;
      mName.textContent = card.querySelector("b").textContent;
      mRole.textContent = card.querySelector("small").textContent;
      mBio.textContent = card.getAttribute("data-bio") || "";
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      document.getElementById("modalClose").focus();
    }
    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = "";
      if (lastFocus) lastFocus.focus();
    }
    document.querySelectorAll(".mentor-card").forEach(function (card) {
      card.addEventListener("click", function () { openModal(card); });
    });
    document.getElementById("modalClose").addEventListener("click", closeModal);
    modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.hidden) closeModal();
    });
  }

  /* ---------- galeria społeczności: parallax na scroll ---------- */
  var rows = document.querySelectorAll(".sg-row");
  if (rows.length && !reduced) {
    var ticking = false;
    function updateRows() {
      if (window.innerWidth <= 768) {
        rows.forEach(function (row) {
           row.style.transform = "none"; 
        });
        ticking = false;
        return;
      }
      var vh = window.innerHeight;
      rows.forEach(function (row) {
        var rect = row.getBoundingClientRect();
        if (rect.top < vh && rect.bottom > 0) {
          var progress = (vh - rect.top) / (vh + rect.height); // 0..1
          var speed = parseFloat(row.getAttribute("data-speed") || "1");
          var shift = (progress - 0.5) * 220 * speed;
          row.style.transform = "translateX(" + shift + "px)";
        }
      });
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { requestAnimationFrame(updateRows); ticking = true; }
    }, { passive: true });
    updateRows();
  }

/* ---------- FAQ: jedno otwarte + smooth ---------- */
const faqs = document.querySelectorAll(".faq details");

faqs.forEach(details => {
  const content = details.querySelector(".fq-a");

  // ustaw stan początkowy
  if (details.open) {
    content.style.height = content.scrollHeight + "px";
  }

  details.addEventListener("toggle", () => {

    if (details.open) {

      // zamknij pozostałe
      faqs.forEach(other => {
        if (other !== details && other.open) {
          other.querySelector(".fq-a").style.height =
            other.querySelector(".fq-a").scrollHeight + "px";

          requestAnimationFrame(() => {
            other.querySelector(".fq-a").style.height = "0px";
          });

          setTimeout(() => {
            other.open = false;
          }, 350);
        }
      });

      // otwieranie
      content.style.height = "0px";

      requestAnimationFrame(() => {
        content.style.height = content.scrollHeight + "px";
      });

    } else {

      // zamykanie
      content.style.height = content.scrollHeight + "px";

      requestAnimationFrame(() => {
        content.style.height = "0px";
      });

    }

  });

});
  /* ---------- role bottom sheet (ścieżki) ---------- */
  var roleSheet = document.getElementById("roleSheet");
  var roleSheetTitle = document.getElementById("roleSheetTitle");
  var roleSheetDesc = document.getElementById("roleSheetDesc");
  var roleSheetIcon = document.getElementById("roleSheetIcon");
  var roleSheetClose = document.getElementById("roleSheetClose");
  var lastActiveChip = null;

  // Opisy dla każdej roli (możesz swobodnie edytować)
  var roleData = {
    "Marketing": {
      icon: "img/Marketing.png",
      desc: "Specjalista ds. marketingu odpowiada za promocję wydarzeń, tworzenie strategii komunikacji, zarządzanie kampaniami i budowanie rozpoznawalności marki Kanału Studenckiego. Nauczysz się tworzyć angażujące treści, analizować wyniki kampanii i współpracować z mediami."
    },
    "Analityka danych": {
      icon: "img/Analityka_danych.png",
      desc: "Analityk danych zbiera, przetwarza i wizualizuje dane dotyczące działalności fundacji. Będziesz pracować z arkuszami kalkulacyjnymi, tworzyć dashboardy i raporty wspierające decyzje zarządu. Idealna ścieżka dla osób lubiących liczby i wyciąganie wniosków."
    },
    "Project & Event Management": {
      icon: "img/Project_Event_Development.png",
      desc: "Zarządzanie projektami i eventami to serce działalności fundacji. Będziesz koordynować organizację wydarzeń studenckich, warsztatów i konferencji – od planowania budżetu, przez logistykę, po zarządzanie zespołem w dynamicznym środowisku."
    },
    "Software Development": {
      icon: "img/Software_Development.png",
      desc: "Ścieżka dla przyszłych programistów! Współtworzysz realne narzędzia i strony internetowe fundacji, ucząc się praktycznego kodowania. Poznasz pracę w zespole developerskim, code review, nowoczesne technologie webowe i dobre praktyki."
    }
  };

  function openRoleSheet(chip) {
    var roleName = chip.textContent.trim();
    var data = roleData[roleName];
    if (!data) return;

    lastActiveChip = chip;
    while (roleSheetIcon.firstChild) roleSheetIcon.removeChild(roleSheetIcon.firstChild);
    var roleIcon = document.createElement("img");
    roleIcon.src = data.icon;
    roleIcon.alt = "Ikona " + roleName;
    roleIcon.className = "custom-role-icon";
    roleSheetIcon.appendChild(roleIcon);
    roleSheetTitle.textContent = roleName;
    roleSheetDesc.textContent = data.desc;
    roleSheet.hidden = false;
    document.body.style.overflow = "hidden";
    roleSheetClose.focus();
  }

  function closeRoleSheet() {
    roleSheet.hidden = true;
    document.body.style.overflow = "";
    if (lastActiveChip) {
      lastActiveChip.focus();
      lastActiveChip = null;
    }
  }

  // Podepnij zdarzenia do wszystkich chipów
  var chips = document.querySelectorAll(".paths-chips span");
  chips.forEach(function (chip) {
    chip.setAttribute("role", "button");
    chip.setAttribute("tabindex", "0");

    chip.addEventListener("click", function () {
      openRoleSheet(chip);
    });

    chip.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openRoleSheet(chip);
      }
    });
  });

  // Zamknij: przycisk X
  if (roleSheetClose) {
    roleSheetClose.addEventListener("click", closeRoleSheet);
  }

  // Zamknij: kliknięcie w overlay (tło)
  if (roleSheet) {
    roleSheet.addEventListener("click", function (e) {
      if (e.target === roleSheet) closeRoleSheet();
    });
  }

  // Zamknij: klawisz Escape
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && roleSheet && !roleSheet.hidden) {
      closeRoleSheet();
    }
  });})();
