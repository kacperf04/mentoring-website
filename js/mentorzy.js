(function () {
  "use strict";

  var modal = document.getElementById("mentorPathModal");
  var dialog = modal ? modal.querySelector(".mentor-path-modal-dialog") : null;
  var closeButton = document.getElementById("mentorPathModalClose");
  var title = document.getElementById("mentorPathModalTitle");
  var lead = document.getElementById("mentorPathModalLead");
  var content = document.getElementById("mentorPathModalContent");
  var cards = Array.prototype.slice.call(document.querySelectorAll(".mentor-path-card[data-path]"));
  var lastTrigger = null;

  if (!modal || !dialog || !closeButton || !title || !lead || !content || !cards.length) return;

  var pathData = {
    "marketing": {
      title: "Marketing",
      lead: "Wesprzyj studentów w zrealizowaniu kampanii społecznych",
      overview: "Zespół mentees realizuje kompleksowe działania marketingowe od strategii po wdrożenie:",
      projectItems: [
        "2 autorskie kampanie społeczne: Od pomysłu, przez strategię i kreację, po nagrania, montaż i promocję",
        "Brand Building: Budowanie marki osobistej i komunikacji misji \"Twój rozwój ma znaczenie\"",
        "Social Media & Performance: Prowadzenie kanałów (IG, TikTok, LinkedIn)"
      ],
      areas: [
        "Content Creation, Montaż Video, Copywriting, PR",
        "Canva Pro | CapCut Pro | Meta Business Suite | Google Analytics"
      ],
      audience: "Praktyków z obszaru marketingu, PR, strategii marki, performance marketingu oraz content creatorów.",
      role: "Ukierunkowanie strategiczne, walidacja pomysłów i feedback do kampanii i projektu. Zespół samodzielnie wykonuje montaż, grafiki i publikacje oraz realizuje kampanie."
    },
    "event-management": {
      title: "Event Management",
      lead: "Pomagaj organizować regularne eventy",
      overview: "Zespół realizuje kompleksową organizację wydarzeń od konceptu po ewaluację:",
      projectItems: [
        "Eventy Merytoryczne lub Networkingowe: Organizacja cyklicznych spotkań stacjonarnych oraz online dla studentów (m.in. cykl Kompetentni oraz Impuls)",
        "Planowanie i Logistyka: Tworzenie harmonogramów i agend, pozyskiwanie prelegentów, dobór lokalizacji oraz koordynacja przebiegu wydarzenia",
        "Promocja i Współpraca: Rejestracja uczestników, zbieranie frekwencji oraz zlecanie materiałów promocyjnych dedykowanemu zespołowi marketingu"
      ],
      audience: "Praktyków z obszaru Event Managementu, organizacji konferencji, warsztatów i wydarzeń networkingowych oraz doświadczonych Project Managerów.",
      role: "Wsparcie w planowaniu i organizacji cyklicznych wydarzeń, konsultowanie kluczowych decyzji logistycznych oraz mentoring 1:1 dla Mentee Lidera w zakresie zarządzania ludźmi. Zespół samodzielnie odpowiada za egzekucję, dopinanie miejsc i kontakt z prelegentami."
    },
    "ai-engineering": {
      title: "AI Engineering",
      lead: "Wesprzyj studentów w zbudowaniu asystenta AI",
      overview: "Zespół mentees wzbogaca platformę do nauki matematyki tumatura.pl o nowy moduł oparty na sztucznej inteligencji:",
      projectItems: [
        "Integracja Asystenta AI: Projektowanie i implementacja chatbota opartego na LLM, który kompleksowo wspiera uczniów w przygotowaniach do matury podstawowej z matematyki",
        "Pełny cykl tworzenia funkcji (End-to-End): Projektowanie makiet UI, programowanie frontendu i backendu, integracja API, konteneryzacja oraz wdrożenie"
      ],
      areas: [
        "AI Engineering, Web Development, Architektura LLM, Git Flow, CI/CD, Docker",
        "JavaScript | Python | Git | Docker | Bash | REST API / LLM APIs"
      ],
      audience: "Senior / Mid Developerów, Tech Leadów, AI/ML Engineerów oraz doświadczonych Programistów (Fullstack, Frontend, Backend) chcących dzielić się wiedzą inżynieryjną.",
      role: "Code review, wsparcie w wyborze architektury oprogramowania, dbanie o dobre praktyki (Clean Code, Git) oraz mentoring 1:1 dla Mentee Lidera. Zespół samodzielnie pisze kod, tworzy interfejsy i stawia środowisko produkcyjne."
    }
  };

  function appendSection(heading, paragraph, items, extraClass) {
    var section = document.createElement("section");
    section.className = "mentor-path-modal-section" + (extraClass ? " " + extraClass : "");

    var sectionTitle = document.createElement("h4");
    sectionTitle.textContent = heading;
    section.appendChild(sectionTitle);

    if (paragraph) {
      var sectionParagraph = document.createElement("p");
      sectionParagraph.textContent = paragraph;
      section.appendChild(sectionParagraph);
    }

    if (items && items.length) {
      var list = document.createElement("ul");
      items.forEach(function (item) {
        var listItem = document.createElement("li");
        listItem.textContent = item;
        list.appendChild(listItem);
      });
      section.appendChild(list);
    }

    content.appendChild(section);
  }

  function openModal(card) {
    var data = pathData[card.getAttribute("data-path")];
    if (!data) return;

    lastTrigger = card;
    title.textContent = data.title;
    lead.textContent = data.lead;
    while (content.firstChild) content.removeChild(content.firstChild);

    appendSection("Co realizuje zespół?", data.overview, data.projectItems);
    if (data.areas) appendSection("Obszary i narzędzia mentees", "", data.areas);
    appendSection("Kogo szukamy?", data.audience);
    appendSection("Twoja rola w zespole", data.role, null, "mentor-path-modal-role");

    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    card.setAttribute("aria-expanded", "true");
    document.body.classList.add("mentor-path-modal-open");
    dialog.scrollTop = 0;
    closeButton.focus();
  }

  function closeModal() {
    if (modal.hidden) return;

    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("mentor-path-modal-open");

    if (lastTrigger) {
      lastTrigger.setAttribute("aria-expanded", "false");
      lastTrigger.focus();
      lastTrigger = null;
    }
  }

  cards.forEach(function (card) {
    card.setAttribute("aria-controls", "mentorPathModal");
    card.setAttribute("aria-expanded", "false");
    card.addEventListener("click", function () {
      openModal(card);
    });
  });

  closeButton.addEventListener("click", closeModal);

  modal.addEventListener("click", function (event) {
    if (event.target === modal) closeModal();
  });

  document.addEventListener("keydown", function (event) {
    if (modal.hidden) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      closeButton.focus();
    }
  });
})();

(function () {
  "use strict";

  var section = document.getElementById("trenerzy");
  var total = document.getElementById("mentorTrainersTotal");
  var filters = document.getElementById("mentorTrainersFilters");
  var track = document.getElementById("mentorTrainersTrack");
  var previousButton = document.getElementById("mentorTrainersPrev");
  var nextButton = document.getElementById("mentorTrainersNext");
  var status = document.getElementById("mentorTrainersStatus");
  var modal = document.getElementById("mentorTrainerModal");
  var modalDialog = modal ? modal.querySelector(".mentor-trainer-modal-dialog") : null;
  var modalContent = modal ? modal.querySelector(".mentor-trainer-modal-content") : null;
  var modalClose = document.getElementById("mentorTrainerModalClose");
  var modalImage = document.getElementById("mentorTrainerModalImage");
  var modalInitials = document.getElementById("mentorTrainerModalInitials");
  var modalTitle = document.getElementById("mentorTrainerModalTitle");
  var modalPosition = document.getElementById("mentorTrainerModalPosition");
  var modalCategories = document.getElementById("mentorTrainerModalCategories");
  var modalDescription = document.getElementById("mentorTrainerModalDescription");
  var trainers = [];
  var categories = [];
  var activeCategory = "";
  var lastModalTrigger = null;

  if (!section || !total || !filters || !track || !previousButton || !nextButton || !status ||
      !modal || !modalDialog || !modalContent || !modalClose || !modalImage || !modalInitials || !modalTitle ||
      !modalPosition || !modalCategories || !modalDescription) return;

  function cleanText(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function normalizeTrainer(item, index) {
    if (!item || typeof item !== "object" || !cleanText(item.name)) return null;

    return {
      id: cleanText(item.id) || "trainer-" + index,
      name: cleanText(item.name),
      position: cleanText(item.position),
      company: cleanText(item.company),
      categories: Array.isArray(item.categories) ? item.categories.map(cleanText).filter(Boolean) : [],
      image: cleanText(item.image),
      imageAlt: cleanText(item.imageAlt),
      description: cleanText(item.description),
      featured: item.featured === true
    };
  }

  function initialsFor(name) {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map(function (part) {
      return part.charAt(0).toUpperCase();
    }).join("");
  }

  function positionFor(trainer) {
    if (trainer.position && trainer.company) return trainer.position + " @" + trainer.company;
    return trainer.position || trainer.company;
  }

  function closeTrainerModal() {
    if (modal.hidden) return;

    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("mentor-trainer-modal-open");

    if (lastModalTrigger) {
      var lastCard = lastModalTrigger.closest(".mentor-trainer-card");
      lastModalTrigger.setAttribute("aria-expanded", "false");
      if (lastCard) {
        lastCard.classList.toggle("is-modal-closed", lastCard.matches(":hover"));
        lastCard.focus({ preventScroll: true });
      }
      lastModalTrigger = null;
    }
  }

  function openTrainerModal(trainer, trigger) {
    lastModalTrigger = trigger;
    modalTitle.textContent = trainer.name;
    modalPosition.textContent = positionFor(trainer);
    modalPosition.hidden = !modalPosition.textContent;
    renderTrainerDescription(modalDescription, trainer.description);
    modalInitials.textContent = initialsFor(trainer.name);
    modalCategories.innerHTML = "";

    trainer.categories.forEach(function (category) {
      var categoryItem = document.createElement("li");
      categoryItem.textContent = category;
      modalCategories.appendChild(categoryItem);
    });
    modalCategories.hidden = trainer.categories.length === 0;

    modalImage.onload = function () {
      modalImage.hidden = false;
      modalInitials.hidden = true;
    };
    modalImage.onerror = function () {
      modalImage.hidden = true;
      modalInitials.hidden = false;
    };

    if (trainer.image) {
      modalImage.alt = trainer.imageAlt || "Portret: " + trainer.name;
      modalImage.hidden = true;
      modalInitials.hidden = false;
      modalImage.src = trainer.image;
      if (modalImage.complete && modalImage.naturalWidth > 0) {
        modalImage.hidden = false;
        modalInitials.hidden = true;
      }
    } else {
      modalImage.removeAttribute("src");
      modalImage.alt = "";
      modalImage.hidden = true;
      modalInitials.hidden = false;
    }

    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    trigger.setAttribute("aria-expanded", "true");
    document.body.classList.add("mentor-trainer-modal-open");
    modalContent.scrollTop = 0;
    modalClose.focus();
  }

  var descriptionIcons = {
    "🌚": ["moon", "księżyc"],
    "🖤": ["heart", "czarne serce"],
    ":)": ["smile", "uśmiech"],
    ";)": ["smile", "mrugnięcie"]
  };

  function renderTrainerDescription(element, description) {
    var parts = description.split(/(🌚|🖤|:\)|;\))/u).map(function (part, index) {
      if (index % 2 === 0) return part;

      var [name, label] = descriptionIcons[part];
      var icon = document.createElement("span");
      icon.className = "lucide-icon lucide-" + name;
      icon.setAttribute("role", "img");
      icon.setAttribute("aria-label", label);
      return icon;
    });

    element.replaceChildren(...parts);
  }

  function createTrainerCard(trainer) {
    var card = document.createElement("article");
    var inner = document.createElement("div");
    var front = document.createElement("div");
    var media = document.createElement("div");
    var fallback = document.createElement("span");
    var overlay = document.createElement("div");
    var frontName = document.createElement("h3");
    var frontNameHighlight = document.createElement("span");
    var frontRole = document.createElement("p");
    var roleText = positionFor(trainer);
    var hasDescription = Boolean(trainer.description);

    card.className = "mentor-trainer-card" + (hasDescription ? " has-description" : "");
    card.setAttribute("data-trainer-id", trainer.id);

    inner.className = "mentor-trainer-inner";
    front.className = "mentor-trainer-front";

    media.className = "mentor-trainer-media";
    fallback.className = "mentor-trainer-initials";
    fallback.textContent = initialsFor(trainer.name);
    media.appendChild(fallback);

    if (trainer.image) {
      var image = document.createElement("img");
      image.src = trainer.image;
      image.alt = trainer.imageAlt || "Portret: " + trainer.name;
      image.loading = "lazy";
      image.decoding = "async";
      image.addEventListener("load", function () {
        card.classList.add("has-image");
        fallback.hidden = true;
      });
      image.addEventListener("error", function () {
        image.remove();
      });
      media.appendChild(image);
    }

    overlay.className = "mentor-trainer-overlay";
    frontNameHighlight.textContent = trainer.name;
    frontName.appendChild(frontNameHighlight);
    overlay.appendChild(frontName);

    frontRole.className = "mentor-trainer-role";
    frontRole.textContent = roleText.trim();
    overlay.appendChild(frontRole);

    front.appendChild(media);
    front.appendChild(overlay);
    inner.appendChild(front);

    if (hasDescription) {
      var teaser = document.createElement("div");
      var teaserName = document.createElement("h3");
      var teaserNameHighlight = document.createElement("span");
      var description = document.createElement("p");
      var moreButton = document.createElement("button");

      teaser.className = "mentor-trainer-teaser";
      teaserNameHighlight.textContent = trainer.name;
      teaserName.appendChild(teaserNameHighlight);
      teaser.appendChild(teaserName);

      if (roleText.trim()) {
        var teaserRole = document.createElement("p");
        teaserRole.className = "mentor-trainer-role";
        teaserRole.textContent = roleText.trim();
        teaser.appendChild(teaserRole);
      }

      description.className = "mentor-trainer-description";
      renderTrainerDescription(description, trainer.description);
      teaser.appendChild(description);

      moreButton.type = "button";
      moreButton.className = "mentor-trainer-more";
      moreButton.textContent = "Zobacz więcej";
      moreButton.setAttribute("aria-controls", "mentorTrainerModal");
      moreButton.setAttribute("aria-expanded", "false");
      moreButton.setAttribute("aria-label", "Zobacz pełny profil: " + trainer.name);
      card.tabIndex = -1;
      card.addEventListener("pointerleave", function () {
        card.classList.remove("is-modal-closed");
      });
      moreButton.addEventListener("focus", function () {
        card.classList.remove("is-modal-closed");
        card.classList.add("is-focus-preview");
      });
      moreButton.addEventListener("blur", function () {
        card.classList.remove("is-focus-preview");
      });
      moreButton.addEventListener("click", function () {
        openTrainerModal(trainer, moreButton);
      });
      teaser.appendChild(moreButton);
      inner.appendChild(teaser);
    }

    card.appendChild(inner);
    return card;
  }

  function cardsPerView() {
    if (window.innerWidth <= 560) return 1;
    if (window.innerWidth <= 980) return 2;
    return 3;
  }

  function getStepWidth() {
    var card = track.querySelector(".mentor-trainer-card");
    if (!card) return 340;
    var gapValue = parseFloat(window.getComputedStyle(track).columnGap || window.getComputedStyle(track).gap) || 24;
    return card.offsetWidth + gapValue;
  }

  function updateArrowStates() {
    var edgeThreshold = 2;
    var maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    var canScroll = maxScroll > edgeThreshold;

    previousButton.disabled = !canScroll || track.scrollLeft <= edgeThreshold;
    nextButton.disabled = !canScroll || track.scrollLeft >= maxScroll - edgeThreshold;
  }

  function updateCarouselControls() {
    var count = track.querySelectorAll(".mentor-trainer-card").length;
    var fitsInView = count > 0 && count <= cardsPerView();

    track.classList.toggle("is-centered", fitsInView);
    previousButton.hidden = fitsInView || count < 2;
    nextButton.hidden = fitsInView || count < 2;
    updateArrowStates();
  }

  function renderCards() {
    var visible = visibleTrainers();

    track.innerHTML = "";
    track.scrollLeft = 0;

    if (!visible.length) {
      var empty = document.createElement("p");
      empty.className = "mentor-trainers-message";
      empty.textContent = "W tej kategorii nie dodano jeszcze trenerów.";
      track.appendChild(empty);
    } else {
      visible.forEach(function (trainer) {
        track.appendChild(createTrainerCard(trainer));
      });
    }

    updateCarouselControls();
    window.requestAnimationFrame(updateCarouselControls);
    track.setAttribute("aria-busy", "false");
    status.textContent = visible.length === 1
      ? "Wyświetlono jednego trenera."
      : "Wyświetlono trenerów: " + visible.length + ".";
  }

  function visibleTrainers() {
    if (!activeCategory) return trainers.slice();
    return trainers.filter(function (trainer) {
      return trainer.categories.indexOf(activeCategory) !== -1;
    });
  }

  function renderFilters() {
    filters.innerHTML = "";
    filters.hidden = categories.length === 0;

    categories.forEach(function (category) {
      var button = document.createElement("button");
      var isActive = category === activeCategory;

      button.type = "button";
      button.className = "mentor-trainers-filter" + (isActive ? " is-active" : "");
      button.textContent = category;
      button.setAttribute("aria-pressed", isActive ? "true" : "false");
      button.addEventListener("click", function () {
        activeCategory = category;
        renderFilters();
        renderCards();
      });
      filters.appendChild(button);
    });
  }

  function showLoadError() {
    track.innerHTML = "";
    track.setAttribute("aria-busy", "false");
    total.textContent = "0";
    filters.hidden = true;
    previousButton.hidden = true;
    nextButton.hidden = true;
    previousButton.disabled = true;
    nextButton.disabled = true;

    var error = document.createElement("p");
    error.className = "mentor-trainers-message mentor-trainers-message-error";
    error.textContent = "Nie udało się wczytać listy trenerów. Spróbuj ponownie później.";
    track.appendChild(error);
    status.textContent = error.textContent;
  }

  function scrollTrack(direction) {
    var distance = getStepWidth();
    var target = track.scrollLeft + direction * distance;

    if (typeof track.scrollTo === "function") {
      track.scrollTo({ left: target, behavior: "smooth" });
    } else {
      track.scrollLeft = target;
    }
  }

  previousButton.addEventListener("click", function () {
    scrollTrack(-1);
  });

  nextButton.addEventListener("click", function () {
    scrollTrack(1);
  });

  track.addEventListener("scroll", updateArrowStates, { passive: true });

  modalClose.addEventListener("click", closeTrainerModal);

  modal.addEventListener("click", function (event) {
    if (event.target === modal) closeTrainerModal();
  });

  document.addEventListener("keydown", function (event) {
    if (modal.hidden) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeTrainerModal();
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      modalClose.focus();
    }
  });

  window.addEventListener("resize", updateCarouselControls);

  fetch("data/trenerzy.json", { cache: "no-store" })
    .then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    })
    .then(function (data) {
      var source = data && Array.isArray(data.trainers) ? data.trainers : [];
      var configuredCategories = data && Array.isArray(data.categories) ? data.categories.map(cleanText).filter(Boolean) : [];

      trainers = source.map(normalizeTrainer).filter(Boolean);
      categories = configuredCategories.length ? configuredCategories : trainers.reduce(function (result, trainer) {
        trainer.categories.forEach(function (category) {
          if (result.indexOf(category) === -1) result.push(category);
        });
        return result;
      }, []);
      activeCategory = categories[0] || "";

      total.textContent = data && typeof data.totalExperts === "number" && isFinite(data.totalExperts)
        ? String(Math.max(0, Math.round(data.totalExperts)))
        : String(trainers.length);

      renderFilters();
      renderCards();
    })
    .catch(showLoadError);
})();

(function () {
  "use strict";

  var tabs = Array.prototype.slice.call(document.querySelectorAll(".mentor-join-tab"));
  var panels = Array.prototype.slice.call(document.querySelectorAll(".mentor-join-panel"));

  if (!tabs.length || !panels.length) return;

  function activateTab(nextTab) {
    tabs.forEach(function (tab) {
      var isActive = tab === nextTab;
      var panelId = tab.getAttribute("aria-controls");
      var panel = document.getElementById(panelId);

      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", isActive ? "true" : "false");
      tab.setAttribute("tabindex", isActive ? "0" : "-1");
      if (panel) panel.hidden = !isActive;
    });
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      activateTab(tab);
    });

    tab.addEventListener("keydown", function (event) {
      var nextIndex = index;

      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      else return;

      event.preventDefault();
      activateTab(tabs[nextIndex]);
      tabs[nextIndex].focus();
    });
  });
})();
