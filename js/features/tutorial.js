(() => {
  window.App = window.App || {};
  window.App.Tutorial = window.App.Tutorial || {};

  let currentStep = 0;
  let isActive = false;
  let savedInitialView = "calendar";
  let rafId = null;

  // 5 Pedagogical Steps (Requirement R2)
  const STEPS = [
    {
      id: "calendar_overview",
      view: "calendar",
      subTab: null,
      targetSelector: "#months",
      fallbackSelector: ".calendar-pane",
      preferredSide: "right",
      titleKey: "tutorial.step1Title",
      descKey: "tutorial.step1Desc"
    },
    {
      id: "day_panel",
      view: "calendar",
      subTab: null,
      targetSelector: "#dayPanel",
      fallbackSelector: ".calendar-workspace",
      preferredSide: "left",
      titleKey: "tutorial.step2Title",
      descKey: "tutorial.step2Desc"
    },
    {
      id: "habit_tracker",
      view: "checklist",
      subTab: null,
      targetSelector: ".matrix-card",
      fallbackSelector: "#paneChecklistMain",
      preferredSide: "bottom",
      titleKey: "tutorial.step3Title",
      descKey: "tutorial.step3Desc"
    },
    {
      id: "profile_analytics",
      view: "profile",
      subTab: "stats",
      targetSelector: "#profileStatsSection",
      fallbackSelector: "#paneProfileMain",
      preferredSide: "bottom",
      titleKey: "tutorial.step4Title",
      descKey: "tutorial.step4Desc"
    },
    {
      id: "settings_storage",
      view: "profile",
      subTab: "storage",
      targetSelector: "#settingsSecStorage",
      fallbackSelector: "#profileSettingsSection",
      preferredSide: "right",
      titleKey: "tutorial.step5Title",
      descKey: "tutorial.step5Desc"
    }
  ];

  let highlightedEl = null;

  function clearTargetHighlight() {
    if (highlightedEl) {
      highlightedEl.classList.remove("guided-tour-target-highlight");
      highlightedEl = null;
    }
  }

  function setTargetHighlight(el) {
    if (highlightedEl === el) return;
    clearTargetHighlight();
    if (el) {
      highlightedEl = el;
      el.classList.add("guided-tour-target-highlight");
    }
  }

  function markTourCompleted() {
    try {
      if (typeof localStorage !== "undefined" && typeof localStorage.setItem === "function") {
        localStorage.setItem("log_calendar_tour_completed", "true");
      }
      if (window.App?.State?.state?.settings) {
        window.App.State.state.settings.tutorialCompleted = true;
      }
      if (window.App?.Storage && typeof window.App.Storage.saveState === "function") {
        window.App.Storage.saveState();
      } else if (window.App?.Storage && typeof window.App.Storage.persist === "function") {
        window.App.Storage.persist();
      }
    } catch (e) {
      // LocalStorage or state persistence warning
    }
  }

  function isCompleted() {
    try {
      if (typeof localStorage !== "undefined" && typeof localStorage.getItem === "function") {
        if (localStorage.getItem("log_calendar_tour_completed") === "true") return true;
      }
      if (window.App?.State?.state?.settings?.tutorialCompleted === true) return true;
    } catch (e) {
      // Ignore
    }
    return false;
  }

  function handleScrollOrResize() {
    if (!isActive) return;
    if (rafId) {
      if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(rafId);
      else clearTimeout(rafId);
    }
    const scheduleFn = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (cb) => setTimeout(cb, 16);
    rafId = scheduleFn(() => {
      positionSpotlightAndCard();
      rafId = null;
    });
  }

  function ensureTourDOM() {
    let overlay = document.getElementById("guidedTourOverlay");
    if (overlay) return overlay;

    overlay = document.createElement("div");
    overlay.id = "guidedTourOverlay";
    overlay.className = "guided-tour-overlay";
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("role", "dialog");

    overlay.innerHTML = `
      <div class="guided-tour-backdrop-segment tour-backdrop-top" id="tourBackdropTop"></div>
      <div class="guided-tour-backdrop-segment tour-backdrop-bottom" id="tourBackdropBottom"></div>
      <div class="guided-tour-backdrop-segment tour-backdrop-left" id="tourBackdropLeft"></div>
      <div class="guided-tour-backdrop-segment tour-backdrop-right" id="tourBackdropRight"></div>
      <div class="guided-tour-spotlight" id="guidedTourSpotlight"></div>
      <div class="guided-tour-card" id="guidedTourCard" role="region" aria-live="polite">
        <div class="guided-tour-header">
          <div class="guided-tour-step-badge" id="guidedTourStepBadge">Paso 1 de 5</div>
          <div class="guided-tour-header-actions">
            <button type="button" class="guided-tour-skip-btn" id="guidedTourSkipBtn">Saltar</button>
            <button type="button" class="guided-tour-close-btn" id="guidedTourCloseBtn" aria-label="Cerrar tutorial">✕</button>
          </div>
        </div>
        <div class="guided-tour-body">
          <h3 class="guided-tour-title" id="guidedTourTitle">Título</h3>
          <p class="guided-tour-desc" id="guidedTourDesc">Descripción del paso...</p>
          <div id="guidedTourActionBox" style="margin-top: 12px; display: none;">
            <button type="button" class="ghost-button" id="guidedTourSwitchDemoBtn" style="font-size: 0.82rem; padding: 4px 12px; border-radius: 999px;">
              👤 Cambiar al Perfil de Ejemplo ahora
            </button>
          </div>
        </div>
        <div class="guided-tour-footer">
          <div class="guided-tour-dots" id="guidedTourDots"></div>
          <div class="guided-tour-buttons">
            <button type="button" class="ghost-button guided-tour-btn" id="guidedTourPrevBtn">Anterior</button>
            <button type="button" class="primary-button guided-tour-btn" id="guidedTourNextBtn">Siguiente</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const cardEl = document.getElementById("guidedTourCard");
    const closeBtn = document.getElementById("guidedTourCloseBtn");
    const skipBtn = document.getElementById("guidedTourSkipBtn");
    const prevBtn = document.getElementById("guidedTourPrevBtn");
    const nextBtn = document.getElementById("guidedTourNextBtn");
    const demoBtn = document.getElementById("guidedTourSwitchDemoBtn");

    if (cardEl) {
      cardEl.addEventListener("click", (e) => e.stopPropagation());
    }

    if (closeBtn) {
      closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        endTour();
      });
    }

    if (skipBtn) {
      skipBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        endTour();
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        prevStep();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        nextStep();
      });
    }

    // Active Interactivity: Backdrop clicks gently pulse the card to guide attention, avoiding accidental exit
    ["tourBackdropTop", "tourBackdropBottom", "tourBackdropLeft", "tourBackdropRight"].forEach((id) => {
      const seg = document.getElementById(id);
      if (seg) {
        seg.addEventListener("click", (e) => {
          e.stopPropagation();
          const card = document.getElementById("guidedTourCard");
          if (card) {
            card.classList.remove("attention-shake");
            void card.offsetWidth; // force DOM reflow to re-trigger keyframes
            card.classList.add("attention-shake");
            setTimeout(() => {
              if (card) card.classList.remove("attention-shake");
            }, 450);
          }
        });
      }
    });

    if (demoBtn) {
      demoBtn.addEventListener("click", () => {
        if (App.Settings && typeof App.Settings.switchProfile === "function") {
          App.Settings.switchProfile("demo");
          if (App.Utils && typeof App.Utils.showToast === "function") {
            const isEn = App.I18n && App.I18n.getCurrentLanguage() === "en";
            App.Utils.showToast(isEn ? "Switched to Demo Profile." : "Cambiado al Perfil de Ejemplo.");
          }
          renderStep(currentStep);
        }
      });
    }

    window.addEventListener("keydown", (e) => {
      if (!isActive) return;
      if (e.key === "Escape") endTour();
      else if (e.key === "ArrowRight") nextStep();
      else if (e.key === "ArrowLeft") prevStep();
    });

    // Captured passive scroll listener to keep spotlight/card synchronous with scrolling in any container
    window.addEventListener("scroll", handleScrollOrResize, { capture: true, passive: true });
    window.addEventListener("resize", handleScrollOrResize, { passive: true });

    return overlay;
  }

  function start(initialStep = 0) {
    startTour(initialStep);
  }

  function startTour(initialStep = 0) {
    try {
      if (typeof localStorage !== "undefined" && typeof localStorage.getItem === "function") {
        savedInitialView = localStorage.getItem("log_calendar_active_view") || "calendar";
      }
    } catch (e) {
      savedInitialView = "calendar";
    }

    isActive = true;
    currentStep = Math.max(0, Math.min(STEPS.length - 1, initialStep));

    document.body.classList.add("tour-active");
    const dock = document.querySelector(".liquid-glass-dock");
    if (dock) dock.style.display = "none";

    const overlay = ensureTourDOM();
    overlay.classList.add("active");

    renderStep(currentStep);
  }

  function endTour() {
    isActive = false;
    markTourCompleted();

    document.body.classList.remove("tour-active");
    const dock = document.querySelector(".liquid-glass-dock");
    if (dock) dock.style.display = "";

    clearTargetHighlight();
    const overlay = document.getElementById("guidedTourOverlay");
    if (overlay) {
      overlay.classList.remove("active");
    }

    if (rafId) {
      if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(rafId);
      else clearTimeout(rafId);
      rafId = null;
    }
  }

  function nextStep() {
    if (!isActive) return;
    if (currentStep < STEPS.length - 1) {
      currentStep++;
      renderStep(currentStep);
    } else {
      endTour();
    }
  }

  function prevStep() {
    if (!isActive) return;
    if (currentStep > 0) {
      currentStep--;
      renderStep(currentStep);
    }
  }

  function renderStep(index) {
    const step = STEPS[index];
    if (!step) return;

    // Switch view and subTab smoothly
    if (App.Tracker && typeof App.Tracker.switchView === "function") {
      App.Tracker.switchView(step.view, step.subTab);
    }

    const t = (key) => (App.I18n && typeof App.I18n.t === "function" ? App.I18n.t(key) : key);
    const isEn = App.I18n && typeof App.I18n.getCurrentLanguage === "function" && App.I18n.getCurrentLanguage() === "en";

    // Texts & Badges
    const badgeEl = document.getElementById("guidedTourStepBadge");
    const titleEl = document.getElementById("guidedTourTitle");
    const descEl = document.getElementById("guidedTourDesc");
    const prevBtn = document.getElementById("guidedTourPrevBtn");
    const nextBtn = document.getElementById("guidedTourNextBtn");
    const skipBtn = document.getElementById("guidedTourSkipBtn");
    const dotsContainer = document.getElementById("guidedTourDots");

    if (badgeEl) {
      badgeEl.textContent = isEn ? `Step ${index + 1} of ${STEPS.length}` : `Paso ${index + 1} de ${STEPS.length}`;
    }
    if (titleEl) titleEl.textContent = t(step.titleKey);
    if (descEl) descEl.innerHTML = t(step.descKey);

    if (skipBtn) {
      skipBtn.textContent = isEn ? "Skip" : "Saltar";
      skipBtn.title = isEn ? "Skip tour" : "Saltar tutorial";
    }

    if (prevBtn) {
      prevBtn.textContent = isEn ? "Previous" : "Anterior";
      prevBtn.disabled = index === 0;
      prevBtn.style.opacity = index === 0 ? "0.4" : "1";
      prevBtn.style.pointerEvents = index === 0 ? "none" : "auto";
    }

    if (nextBtn) {
      if (index === STEPS.length - 1) {
        nextBtn.textContent = isEn ? "Got it! Finish ✓" : "¡Entendido! Finalizar ✓";
      } else {
        nextBtn.textContent = isEn ? "Next →" : "Siguiente →";
      }
    }

    // Dots navigation
    if (dotsContainer) {
      dotsContainer.innerHTML = "";
      STEPS.forEach((_, sIdx) => {
        const dot = document.createElement("span");
        dot.className = "guided-tour-dot" + (sIdx === index ? " active" : "");
        dot.title = isEn ? `Go to step ${sIdx + 1}` : `Ir al paso ${sIdx + 1}`;
        dot.setAttribute("role", "button");
        dot.setAttribute("aria-label", isEn ? `Step ${sIdx + 1}` : `Paso ${sIdx + 1}`);
        dot.addEventListener("click", () => {
          currentStep = sIdx;
          renderStep(currentStep);
        });
        dotsContainer.appendChild(dot);
      });
    }

    // Immediate positioning
    positionSpotlightAndCard();

    // Smooth tracking across view transition animations (up to 400ms)
    const scheduleFn = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (cb) => setTimeout(cb, 16);
    const startT = typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();
    function trackTransition() {
      if (!isActive) return;
      positionSpotlightAndCard();
      const now = typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();
      if (now - startT < 400) {
        scheduleFn(trackTransition);
      }
    }
    scheduleFn(trackTransition);

    // Final settled coordinate verification after smooth scroll finishes (e.g. settings scroll)
    setTimeout(() => {
      if (isActive) positionSpotlightAndCard();
    }, 800);
  }

  function updateBackdropSegments(top, left, width, height) {
    const topEl = document.getElementById("tourBackdropTop");
    const btmEl = document.getElementById("tourBackdropBottom");
    const leftEl = document.getElementById("tourBackdropLeft");
    const rightEl = document.getElementById("tourBackdropRight");

    if (!topEl || !btmEl || !leftEl || !rightEl) return;

    if (width === 0 || height === 0) {
      topEl.style.cssText = "top:0; left:0; width:100vw; height:100vh; display:block;";
      btmEl.style.display = "none";
      leftEl.style.display = "none";
      rightEl.style.display = "none";
      return;
    }

    const t = Math.max(0, Math.round(top));
    const l = Math.max(0, Math.round(left));
    const w = Math.max(0, Math.round(width));
    const h = Math.max(0, Math.round(height));

    topEl.style.cssText = `top:0; left:0; width:100vw; height:${t}px; display:block;`;
    btmEl.style.cssText = `top:${t + h}px; left:0; width:100vw; height:calc(100vh - ${t + h}px); display:block;`;
    leftEl.style.cssText = `top:${t}px; left:0; width:${l}px; height:${h}px; display:block;`;
    rightEl.style.cssText = `top:${t}px; left:${l + w}px; width:calc(100vw - ${l + w}px); height:${h}px; display:block;`;
  }

  function positionSpotlightAndCard() {
    const step = STEPS[currentStep];
    if (!step) return;

    const spotlight = document.getElementById("guidedTourSpotlight");
    const card = document.getElementById("guidedTourCard");
    if (!spotlight || !card) return;

    let targetEl = document.querySelector(step.targetSelector);
    if (!targetEl || targetEl.offsetParent === null) {
      if (step.fallbackSelector) {
        targetEl = document.querySelector(step.fallbackSelector);
      }
    }

    const vw = typeof window !== "undefined" && window.innerWidth ? window.innerWidth : 1280;
    const vh = typeof window !== "undefined" && window.innerHeight ? window.innerHeight : 800;

    if (targetEl) {
      setTargetHighlight(targetEl);

      // Ensure element is visible if scrolled out of view
      if (typeof targetEl.scrollIntoView === "function") {
        const rawRect = targetEl.getBoundingClientRect ? targetEl.getBoundingClientRect() : null;
        if (rawRect && (rawRect.top < -50 || rawRect.bottom > vh + 100)) {
          targetEl.scrollIntoView({ behavior: "auto", block: "nearest", inline: "nearest" });
        }
      }

      const rect = (targetEl.getBoundingClientRect && targetEl.getBoundingClientRect()) || {
        top: 100,
        left: 100,
        width: 300,
        height: 200,
        right: 400,
        bottom: 300
      };

      const pad = 8;
      const top = Math.max(0, rect.top - pad);
      const left = Math.max(0, rect.left - pad);
      const width = Math.min(vw - left, Math.max(0, rect.width + pad * 2));
      const height = Math.min(vh - top, Math.max(0, rect.height + pad * 2));

      updateBackdropSegments(top, left, width, height);

      spotlight.style.display = "block";
      spotlight.style.top = `${Math.round(top)}px`;
      spotlight.style.left = `${Math.round(left)}px`;
      spotlight.style.width = `${Math.round(width)}px`;
      spotlight.style.height = `${Math.round(height)}px`;

      // Check collision and viewport context
      const isMobile = vw <= 640;
      const occupiesEntireScreen = (width / vw > 0.78) && (height / vh > 0.78);

      // Mobile or entire-screen targets dock at top/bottom HUD
      if (isMobile || occupiesEntireScreen) {
        card.classList.add("hud-docked");

        // Collision avoidance: if target occupies bottom half of screen, dock at top HUD
        const targetCoversBottom = top + height > vh - 220;
        const targetLeavesTopSpace = top >= 200;

        if (targetCoversBottom && targetLeavesTopSpace) {
          card.classList.add("hud-top");
          card.classList.remove("hud-bottom");
          card.style.transform = "none";
          card.style.top = isMobile ? "12px" : "20px";
          card.style.bottom = "auto";
          card.style.left = isMobile ? "12px" : "50%";
          card.style.right = isMobile ? "12px" : "auto";
          if (!isMobile) {
            card.style.transform = "translateX(-50%)";
            card.style.width = `${Math.min(460, vw - 40)}px`;
          } else {
            card.style.width = "auto";
          }
        } else {
          card.classList.add("hud-bottom");
          card.classList.remove("hud-top");
          card.style.transform = "none";
          card.style.top = "auto";
          card.style.bottom = isMobile ? "12px" : "20px";
          card.style.left = isMobile ? "12px" : "50%";
          card.style.right = isMobile ? "12px" : "auto";
          if (!isMobile) {
            card.style.transform = "translateX(-50%)";
            card.style.width = `${Math.min(460, vw - 40)}px`;
          } else {
            card.style.width = "auto";
          }
        }
      } else {
        // Standard Desktop Floating Card Positioning with Anti-Collision Guarantee
        card.classList.remove("hud-docked", "hud-bottom", "hud-top");
        card.style.transform = "none";
        card.style.bottom = "auto";
        card.style.right = "auto";

        const cardWidth = Math.min(390, Math.max(280, vw - 32));
        card.style.width = `${cardWidth}px`;
        const cardHeight = Math.max(180, card.offsetHeight || 220);

        const gap = 16;
        const spaceRight = vw - (left + width);
        const spaceLeft = left;
        const spaceBottom = vh - (top + height);
        const spaceTop = top;

        let chosenSide = null;
        const preferred = step.preferredSide || "bottom";

        if (preferred === "left" && spaceLeft >= cardWidth + gap) chosenSide = "left";
        else if (preferred === "right" && spaceRight >= cardWidth + gap) chosenSide = "right";
        else if (preferred === "bottom" && spaceBottom >= cardHeight + gap) chosenSide = "bottom";
        else if (preferred === "top" && spaceTop >= cardHeight + gap) chosenSide = "top";

        if (!chosenSide) {
          const sides = [
            { side: "left", space: spaceLeft, needed: cardWidth + gap },
            { side: "right", space: spaceRight, needed: cardWidth + gap },
            { side: "bottom", space: spaceBottom, needed: cardHeight + gap },
            { side: "top", space: spaceTop, needed: cardHeight + gap }
          ];
          const fitting = sides.filter((s) => s.space >= s.needed);
          if (fitting.length > 0) {
            fitting.sort((a, b) => b.space - a.space);
            chosenSide = fitting[0].side;
          } else {
            sides.sort((a, b) => b.space - a.space);
            chosenSide = sides[0].side;
          }
        }

        let cTop, cLeft;
        if (chosenSide === "left") {
          cLeft = left - cardWidth - gap;
          cTop = Math.max(20, Math.min(vh - cardHeight - 20, top + 20));
        } else if (chosenSide === "right") {
          cLeft = left + width + gap;
          cTop = Math.max(20, Math.min(vh - cardHeight - 20, top + 20));
        } else if (chosenSide === "top") {
          cTop = top - cardHeight - gap;
          cLeft = Math.max(16, Math.min(vw - cardWidth - 16, left + width / 2 - cardWidth / 2));
        } else {
          cTop = top + height + gap;
          cLeft = Math.max(16, Math.min(vw - cardWidth - 16, left + width / 2 - cardWidth / 2));
        }

        // Strict physical bounding
        cLeft = Math.max(16, Math.min(vw - cardWidth - 16, cLeft));
        cTop = Math.max(16, Math.min(vh - cardHeight - 16, cTop));

        // Anti-collision guard: verify and ensure card NEVER intersects target spotlight
        const cardBox = { left: cLeft, top: cTop, right: cLeft + cardWidth, bottom: cTop + cardHeight };
        const targetBox = { left: left, top: top, right: left + width, bottom: top + height };
        const hasOverlap = !(cardBox.right <= targetBox.left || cardBox.left >= targetBox.right || cardBox.bottom <= targetBox.top || cardBox.top >= targetBox.bottom);

        if (hasOverlap) {
          if (chosenSide === "left") {
            cLeft = Math.max(16, left - cardWidth - gap);
          } else if (chosenSide === "right") {
            cLeft = Math.min(vw - cardWidth - 16, left + width + gap);
          } else if (chosenSide === "top") {
            cTop = Math.max(16, top - cardHeight - gap);
          } else {
            cTop = Math.min(vh - cardHeight - 16, top + height + gap);
          }
        }

        card.style.top = `${Math.round(cTop)}px`;
        card.style.left = `${Math.round(cLeft)}px`;
      }
    } else {
      clearTargetHighlight();
      updateBackdropSegments(0, 0, 0, 0);
      spotlight.style.display = "none";

      card.classList.remove("hud-docked", "hud-bottom", "hud-top");
      const cardWidth = Math.min(440, vw - 32);
      card.style.width = `${cardWidth}px`;
      card.style.bottom = "auto";
      card.style.right = "auto";
      card.style.top = "50%";
      card.style.left = "50%";
      card.style.transform = "translate(-50%, -50%)";
    }
  }

  // Public API with aliases and getters
  Object.defineProperties(window.App.Tutorial, {
    start: { get: () => start, set: (v) => start = v, enumerable: true },
    startTour: { get: () => startTour, set: (v) => startTour = v, enumerable: true },
    endTour: { get: () => endTour, set: (v) => endTour = v, enumerable: true },
    nextStep: { get: () => nextStep, set: (v) => nextStep = v, enumerable: true },
    prevStep: { get: () => prevStep, set: (v) => prevStep = v, enumerable: true },
    isCompleted: { get: () => isCompleted, set: (v) => isCompleted = v, enumerable: true },
    STEPS: { get: () => STEPS, enumerable: true }
  });
})();
