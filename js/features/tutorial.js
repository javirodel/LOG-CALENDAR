(() => {
  window.App = window.App || {};
  window.App.Tutorial = window.App.Tutorial || {};

  const TOUR_COMPLETED_KEY = "log_calendar_tour_completed";
  const TOUR_PROMPT_DISMISSED_KEY = "log_calendar_tour_prompt_dismissed";
  const TOUR_PROMPT_SNOOZED_KEY = "log_calendar_tour_prompt_snoozed";

  let currentStep = 0;
  let isActive = false;
  let savedInitialView = "calendar";
  let preDemoProfileId = null;
  let lastFocusedEl = null;
  let welcomeBound = false;
  let rafId = null;

  // 6 Practical & Concise Pedagogical Steps
  const STEPS = [
    {
      id: "calendar_overview",
      view: "calendar",
      subTab: null,
      targetSelector: "#months",
      fallbackSelector: ".calendar-pane",
      preferredSide: "right",
      titleKey: "tutorial.step1Title",
      descKey: "tutorial.step1Desc",
      tipsKey: "tutorial.step1Tips"
    },
    {
      id: "day_panel",
      view: "calendar",
      subTab: null,
      targetSelector: "#dayPanel",
      fallbackSelector: ".calendar-workspace",
      preferredSide: "left",
      titleKey: "tutorial.step2Title",
      descKey: "tutorial.step2Desc",
      tipsKey: "tutorial.step2Tips"
    },
    {
      id: "subjects_customization",
      view: "profile",
      subTab: "subjects",
      targetSelector: "#settingsSecSubjects",
      fallbackSelector: "#profileSettingsSection",
      preferredSide: "bottom",
      titleKey: "tutorial.step3Title",
      descKey: "tutorial.step3Desc",
      tipsKey: "tutorial.step3Tips"
    },
    {
      id: "habit_tracker",
      view: "checklist",
      subTab: null,
      targetSelector: ".matrix-card",
      fallbackSelector: "#paneChecklistMain",
      preferredSide: "bottom",
      titleKey: "tutorial.step4Title",
      descKey: "tutorial.step4Desc",
      tipsKey: "tutorial.step4Tips"
    },
    {
      id: "profile_analytics",
      view: "profile",
      subTab: "stats",
      targetSelector: "#profileStatsSection",
      fallbackSelector: "#paneProfileMain",
      preferredSide: "bottom",
      titleKey: "tutorial.step5Title",
      descKey: "tutorial.step5Desc",
      tipsKey: "tutorial.step5Tips",
      showDemoAction: true
    },
    {
      id: "settings_storage",
      view: "profile",
      subTab: "storage",
      targetSelector: "#settingsSecStorage",
      fallbackSelector: "#profileSettingsSection",
      preferredSide: "bottom",
      titleKey: "tutorial.step6Title",
      descKey: "tutorial.step6Desc",
      tipsKey: "tutorial.step6Tips",
      calloutTitleKey: "tutorial.step6WarningTitle",
      calloutBodyKey: "tutorial.step6Warning"
    }
  ];

  let highlightedEl = null;

  function translate(key) {
    if (App.I18n && typeof App.I18n.t === "function") {
      return App.I18n.t(key);
    }
    return key;
  }

  function isEnglish() {
    return Boolean(App.I18n && typeof App.I18n.getCurrentLanguage === "function" && App.I18n.getCurrentLanguage() === "en");
  }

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

  function persistStateQuietly() {
    try {
      if (window.App?.Storage && typeof window.App.Storage.saveState === "function") {
        window.App.Storage.saveState();
      } else if (window.App?.Storage && typeof window.App.Storage.persist === "function") {
        window.App.Storage.persist();
      }
    } catch (e) {
      // Ignore storage persistence warnings
    }
  }

  function markTourCompleted() {
    try {
      if (typeof localStorage !== "undefined" && typeof localStorage.setItem === "function") {
        localStorage.setItem(TOUR_COMPLETED_KEY, "true");
      }
      if (window.App?.State?.state?.settings) {
        window.App.State.state.settings.tutorialCompleted = true;
      }
      persistStateQuietly();
    } catch (e) {
      // LocalStorage or state persistence warning
    }
  }

  function isCompleted() {
    try {
      if (typeof localStorage !== "undefined" && typeof localStorage.getItem === "function") {
        if (localStorage.getItem(TOUR_COMPLETED_KEY) === "true") return true;
      }
      if (window.App?.State?.state?.settings?.tutorialCompleted === true) return true;
    } catch (e) {
      // Ignore
    }
    return false;
  }

  function isPromptDismissed() {
    try {
      if (typeof localStorage !== "undefined" && typeof localStorage.getItem === "function") {
        if (localStorage.getItem(TOUR_PROMPT_DISMISSED_KEY) === "true") return true;
      }
      if (window.App?.State?.state?.settings?.tutorialPromptDismissed === true) return true;
    } catch (e) {
      // Ignore
    }
    return false;
  }

  function isPromptSnoozed() {
    try {
      if (typeof sessionStorage !== "undefined" && typeof sessionStorage.getItem === "function") {
        return sessionStorage.getItem(TOUR_PROMPT_SNOOZED_KEY) === "true";
      }
    } catch (e) {
      // Ignore
    }
    return false;
  }

  function shouldShowWelcomePrompt() {
    return !isActive && !isCompleted() && !isPromptDismissed() && !isPromptSnoozed();
  }

  function renderWelcomePrompt() {
    const banner = document.getElementById("onboardingTutorialBanner");
    if (!banner) return;
    banner.hidden = !shouldShowWelcomePrompt();
  }

  function dismissWelcomePrompt(permanent = true) {
    try {
      if (permanent) {
        if (typeof localStorage !== "undefined" && typeof localStorage.setItem === "function") {
          localStorage.setItem(TOUR_PROMPT_DISMISSED_KEY, "true");
        }
        if (window.App?.State?.state?.settings) {
          window.App.State.state.settings.tutorialPromptDismissed = true;
        }
        persistStateQuietly();
      } else if (typeof sessionStorage !== "undefined" && typeof sessionStorage.setItem === "function") {
        sessionStorage.setItem(TOUR_PROMPT_SNOOZED_KEY, "true");
      }
    } catch (e) {
      // Ignore storage warnings
    }

    renderWelcomePrompt();

    if (permanent && App.Utils && typeof App.Utils.showToast === "function") {
      const msg = translate("tutorial.welcomeDismissedToast");
      App.Utils.showToast(msg && msg !== "tutorial.welcomeDismissedToast"
        ? msg
        : (isEnglish()
          ? "Banner hidden. You can reopen the tutorial anytime in Profile → Settings."
          : "Aviso oculto. Siempre puedes abrir el tutorial desde Perfil → Ajustes."));
    }
  }

  function resetWelcomePrompt() {
    try {
      if (typeof localStorage !== "undefined" && typeof localStorage.removeItem === "function") {
        localStorage.removeItem(TOUR_PROMPT_DISMISSED_KEY);
        localStorage.removeItem(TOUR_COMPLETED_KEY);
      }
      if (typeof sessionStorage !== "undefined" && typeof sessionStorage.removeItem === "function") {
        sessionStorage.removeItem(TOUR_PROMPT_SNOOZED_KEY);
      }
      if (window.App?.State?.state?.settings) {
        window.App.State.state.settings.tutorialPromptDismissed = false;
        window.App.State.state.settings.tutorialCompleted = false;
      }
      persistStateQuietly();
    } catch (e) {
      // Ignore
    }
    renderWelcomePrompt();
  }

  function initWelcomePrompt() {
    if (!welcomeBound) {
      welcomeBound = true;
      const startBtn = document.getElementById("onboardingStartTourBtn");
      const neverBtn = document.getElementById("onboardingNeverShowBtn");
      const dismissNowBtn = document.getElementById("onboardingDismissNowBtn");

      if (startBtn) {
        startBtn.addEventListener("click", () => {
          startTour(0);
        });
      }
      if (neverBtn) {
        neverBtn.addEventListener("click", () => {
          dismissWelcomePrompt(true);
        });
      }
      if (dismissNowBtn) {
        dismissNowBtn.addEventListener("click", () => {
          dismissWelcomePrompt(false);
        });
      }
    }
    renderWelcomePrompt();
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

  function isEditableTarget(el) {
    if (!el) return false;
    const tag = String(el.tagName || "").toUpperCase();
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || Boolean(el.isContentEditable);
  }

  function ensureTourDOM() {
    let overlay = document.getElementById("guidedTourOverlay");
    if (overlay) return overlay;

    overlay = document.createElement("div");
    overlay.id = "guidedTourOverlay";
    overlay.className = "guided-tour-overlay";
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-labelledby", "guidedTourTitle");
    overlay.setAttribute("aria-describedby", "guidedTourDesc");

    overlay.innerHTML = `
      <div class="guided-tour-backdrop-segment tour-backdrop-top" id="tourBackdropTop"></div>
      <div class="guided-tour-backdrop-segment tour-backdrop-bottom" id="tourBackdropBottom"></div>
      <div class="guided-tour-backdrop-segment tour-backdrop-left" id="tourBackdropLeft"></div>
      <div class="guided-tour-backdrop-segment tour-backdrop-right" id="tourBackdropRight"></div>
      <div class="guided-tour-spotlight" id="guidedTourSpotlight"></div>
      <div class="guided-tour-card" id="guidedTourCard" role="region" aria-live="polite" tabindex="-1">
        <div class="guided-tour-progress" aria-hidden="true">
          <div class="guided-tour-progress-fill" id="guidedTourProgressFill"></div>
        </div>
        <div class="guided-tour-header">
          <div class="guided-tour-step-badge" id="guidedTourStepBadge">Paso 1 de 6</div>
          <div class="guided-tour-header-actions">
            <button type="button" class="guided-tour-skip-btn" id="guidedTourSkipBtn">Saltar</button>
            <button type="button" class="guided-tour-close-btn" id="guidedTourCloseBtn" aria-label="Cerrar tutorial">✕</button>
          </div>
        </div>
        <div class="guided-tour-body">
          <h3 class="guided-tour-title" id="guidedTourTitle">Título</h3>
          <p class="guided-tour-desc" id="guidedTourDesc">Descripción del paso...</p>
          <div class="guided-tour-callout" id="guidedTourCallout" hidden>
            <strong class="guided-tour-callout-title" id="guidedTourCalloutTitle"></strong>
            <p class="guided-tour-callout-body" id="guidedTourCalloutBody"></p>
          </div>
          <ul class="guided-tour-tips" id="guidedTourTips"></ul>
          <div id="guidedTourActionBox" class="guided-tour-action-box" style="display: none;">
            <button type="button" class="ghost-button guided-tour-demo-btn" id="guidedTourSwitchDemoBtn">
              👤 Probar Perfil de Ejemplo ahora
            </button>
          </div>
        </div>
        <div class="guided-tour-footer">
          <div class="guided-tour-dots" id="guidedTourDots"></div>
          <div class="guided-tour-buttons">
            <button type="button" class="ghost-button guided-tour-btn" id="guidedTourPrevBtn">Anterior</button>
            <button type="button" class="primary-button guided-tour-btn" id="guidedTourNextBtn">Siguiente →</button>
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

    // Backdrop clicks gently pulse the card to draw attention without accidental exit
    ["tourBackdropTop", "tourBackdropBottom", "tourBackdropLeft", "tourBackdropRight"].forEach((id) => {
      const seg = document.getElementById(id);
      if (seg) {
        seg.addEventListener("click", (e) => {
          e.stopPropagation();
          const card = document.getElementById("guidedTourCard");
          if (card) {
            card.classList.remove("attention-shake");
            void card.offsetWidth;
            card.classList.add("attention-shake");
            setTimeout(() => {
              if (card) card.classList.remove("attention-shake");
            }, 450);
          }
        });
      }
    });

    if (demoBtn) {
      demoBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!App.Storage || typeof App.Storage.switchProfile !== "function") return;
        const activeId = typeof App.Storage.getActiveProfileId === "function"
          ? App.Storage.getActiveProfileId()
          : "default";

        if (activeId === "demo") {
          const fallbackList = typeof App.Storage.getProfilesList === "function"
            ? App.Storage.getProfilesList()
            : [];
          const restoreId = (preDemoProfileId && preDemoProfileId !== "demo" && fallbackList.some(p => p.id === preDemoProfileId))
            ? preDemoProfileId
            : (fallbackList.find(p => p.id !== "demo")?.id || "default");

          App.Storage.switchProfile(restoreId);
          if (App.Utils && typeof App.Utils.showToast === "function") {
            const backMsg = translate("tutorial.switchedBackToast");
            App.Utils.showToast(backMsg && backMsg !== "tutorial.switchedBackToast"
              ? backMsg
              : (isEnglish() ? "Returned to your previous profile." : "Has vuelto a tu perfil anterior."));
          }
        } else {
          preDemoProfileId = activeId;
          App.Storage.switchProfile("demo");
          if (App.Utils && typeof App.Utils.showToast === "function") {
            const demoMsg = translate("tutorial.switchedToDemoToast");
            App.Utils.showToast(demoMsg && demoMsg !== "tutorial.switchedToDemoToast"
              ? demoMsg
              : (isEnglish() ? "Switched to Demo Profile." : "Cambiado al Perfil de Ejemplo (Demo)."));
          }
        }
        renderStep(currentStep);
      });
    }

    window.addEventListener("keydown", (e) => {
      if (!isActive) return;
      if (e.key === "Escape") {
        endTour();
        return;
      }
      const focused = e.target || document.activeElement;
      if (isEditableTarget(focused)) return;
      if (e.key === "ArrowRight") nextStep();
      else if (e.key === "ArrowLeft") prevStep();
    });

    window.addEventListener("scroll", handleScrollOrResize, { capture: true, passive: true });
    window.addEventListener("resize", handleScrollOrResize, { passive: true });

    return overlay;
  }

  function start(initialStep = 0) {
    startTour(initialStep);
  }

  function startTour(initialStep = 0) {
    try {
      lastFocusedEl = document.activeElement || null;
    } catch (e) {
      lastFocusedEl = null;
    }

    try {
      if (typeof localStorage !== "undefined" && typeof localStorage.getItem === "function") {
        savedInitialView = localStorage.getItem("log_calendar_active_view") || "calendar";
      }
    } catch (e) {
      savedInitialView = "calendar";
    }

    isActive = true;
    currentStep = Math.max(0, Math.min(STEPS.length - 1, initialStep));

    const banner = document.getElementById("onboardingTutorialBanner");
    if (banner) banner.hidden = true;

    document.body.classList.add("tour-active");
    const dock = document.querySelector(".liquid-glass-dock");
    if (dock) dock.style.display = "none";

    const overlay = ensureTourDOM();
    overlay.classList.add("active");

    renderStep(currentStep);

    const nextBtn = document.getElementById("guidedTourNextBtn");
    const cardEl = document.getElementById("guidedTourCard");
    if (nextBtn && typeof nextBtn.focus === "function") {
      nextBtn.focus();
    } else if (cardEl && typeof cardEl.focus === "function") {
      cardEl.focus();
    }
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

    renderWelcomePrompt();

    if ((savedInitialView === "calendar" || savedInitialView === "checklist")
      && App.Tracker && typeof App.Tracker.switchView === "function") {
      App.Tracker.switchView(savedInitialView);
    }

    try {
      const rootEl = document.documentElement;
      const inDom = !rootEl || typeof rootEl.contains !== "function" || rootEl.contains(lastFocusedEl);
      if (lastFocusedEl && inDom && lastFocusedEl !== document.body && typeof lastFocusedEl.focus === "function") {
        lastFocusedEl.focus();
      }
    } catch (e) {
      // Ignore focus restore errors in restricted contexts
    }
    lastFocusedEl = null;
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

  function resolveStepTarget(step) {
    if (!step) return null;
    let targetEl = document.querySelector(step.targetSelector);
    if (!targetEl || targetEl.offsetParent === null) {
      if (step.fallbackSelector) {
        targetEl = document.querySelector(step.fallbackSelector);
      }
    }
    return targetEl;
  }

  function scrollTargetIntoView(targetEl) {
    if (!targetEl || typeof targetEl.scrollIntoView !== "function") return;
    const vh = typeof window !== "undefined" && window.innerHeight ? window.innerHeight : 800;
    const rawRect = targetEl.getBoundingClientRect ? targetEl.getBoundingClientRect() : null;
    if (!rawRect || rawRect.top < 16 || rawRect.bottom > vh - 16) {
      targetEl.scrollIntoView({ behavior: "auto", block: "nearest", inline: "nearest" });
    }
  }

  function renderStep(index) {
    const step = STEPS[index];
    if (!step) return;

    if (App.Tracker && typeof App.Tracker.switchView === "function") {
      App.Tracker.switchView(step.view, step.subTab);
    }

    const isEn = isEnglish();

    const badgeEl = document.getElementById("guidedTourStepBadge");
    const titleEl = document.getElementById("guidedTourTitle");
    const descEl = document.getElementById("guidedTourDesc");
    const progressFill = document.getElementById("guidedTourProgressFill");
    const calloutBox = document.getElementById("guidedTourCallout");
    const calloutTitle = document.getElementById("guidedTourCalloutTitle");
    const calloutBody = document.getElementById("guidedTourCalloutBody");
    const tipsList = document.getElementById("guidedTourTips");
    const actionBox = document.getElementById("guidedTourActionBox");
    const demoBtn = document.getElementById("guidedTourSwitchDemoBtn");
    const prevBtn = document.getElementById("guidedTourPrevBtn");
    const nextBtn = document.getElementById("guidedTourNextBtn");
    const skipBtn = document.getElementById("guidedTourSkipBtn");
    const closeBtn = document.getElementById("guidedTourCloseBtn");
    const dotsContainer = document.getElementById("guidedTourDots");

    if (badgeEl) {
      const stepCountTpl = translate("tutorial.stepCount");
      badgeEl.textContent = stepCountTpl && stepCountTpl !== "tutorial.stepCount"
        ? stepCountTpl.replace("{current}", String(index + 1)).replace("{total}", String(STEPS.length))
        : (isEn ? `Step ${index + 1} of ${STEPS.length}` : `Paso ${index + 1} de ${STEPS.length}`);
    }

    if (progressFill) {
      const pct = Math.round(((index + 1) / STEPS.length) * 100);
      progressFill.style.width = `${pct}%`;
    }

    if (titleEl) titleEl.textContent = translate(step.titleKey);
    if (descEl) descEl.innerHTML = translate(step.descKey);

    if (calloutBox) {
      const warningText = step.calloutBodyKey ? translate(step.calloutBodyKey) : "";
      const hasCallout = Boolean(step.calloutBodyKey && warningText && warningText !== step.calloutBodyKey);
      calloutBox.hidden = !hasCallout;
      if (hasCallout) {
        if (calloutTitle) calloutTitle.textContent = step.calloutTitleKey ? translate(step.calloutTitleKey) : "";
        if (calloutBody) calloutBody.innerHTML = warningText;
      }
    }

    if (tipsList) {
      tipsList.innerHTML = "";
      const rawTips = step.tipsKey ? translate(step.tipsKey) : null;
      if (Array.isArray(rawTips) && rawTips.length > 0) {
        tipsList.hidden = false;
        rawTips.forEach((tipHtml) => {
          const li = document.createElement("li");
          li.innerHTML = tipHtml;
          tipsList.appendChild(li);
        });
      } else {
        tipsList.hidden = true;
      }
    }

    if (actionBox && demoBtn) {
      const canSwitch = Boolean(step.showDemoAction && App.Storage && typeof App.Storage.switchProfile === "function");
      actionBox.style.display = canSwitch ? "flex" : "none";
      if (canSwitch) {
        const activeId = typeof App.Storage.getActiveProfileId === "function"
          ? App.Storage.getActiveProfileId()
          : "default";
        if (activeId === "demo") {
          const backText = translate("tutorial.backToProfileBtn");
          demoBtn.textContent = backText && backText !== "tutorial.backToProfileBtn"
            ? backText
            : (isEn ? "↩ Back to my previous profile" : "↩ Volver a mi perfil anterior");
        } else {
          const tryText = translate("tutorial.switchDemoBtn");
          demoBtn.textContent = tryText && tryText !== "tutorial.switchDemoBtn"
            ? tryText
            : (isEn ? "👤 Try Demo Profile now" : "👤 Probar Perfil de Ejemplo ahora");
        }
      }
    }

    if (closeBtn) {
      const closeLabel = translate("tutorial.closeAria");
      closeBtn.setAttribute("aria-label", closeLabel && closeLabel !== "tutorial.closeAria"
        ? closeLabel
        : (isEn ? "Close tutorial" : "Cerrar tutorial"));
    }

    if (skipBtn) {
      const skipText = translate("tutorial.skipBtn");
      skipBtn.textContent = skipText && skipText !== "tutorial.skipBtn" ? skipText : (isEn ? "Skip" : "Saltar");
      skipBtn.title = isEn ? "Skip tour" : "Saltar tutorial";
    }

    if (prevBtn) {
      const prevText = translate("tutorial.prevBtn");
      prevBtn.textContent = prevText && prevText !== "tutorial.prevBtn" ? prevText : (isEn ? "Previous" : "Anterior");
      prevBtn.disabled = index === 0;
      prevBtn.style.opacity = index === 0 ? "0.4" : "1";
      prevBtn.style.pointerEvents = index === 0 ? "none" : "auto";
    }

    if (nextBtn) {
      if (index === STEPS.length - 1) {
        const finText = translate("tutorial.finishBtn");
        nextBtn.textContent = finText && finText !== "tutorial.finishBtn" ? finText : (isEn ? "Got it! Finish ✓" : "¡Entendido! Finalizar ✓");
      } else {
        const nxtText = translate("tutorial.nextBtn");
        nextBtn.textContent = nxtText && nxtText !== "tutorial.nextBtn" ? nxtText : (isEn ? "Next →" : "Siguiente →");
      }
    }

    // Semantic <button> dots navigation
    if (dotsContainer) {
      dotsContainer.innerHTML = "";
      STEPS.forEach((_, sIdx) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "guided-tour-dot" + (sIdx === index ? " active" : "");
        dot.title = isEn ? `Go to step ${sIdx + 1}` : `Ir al paso ${sIdx + 1}`;
        dot.setAttribute("aria-label", isEn ? `Step ${sIdx + 1}` : `Paso ${sIdx + 1}`);
        if (sIdx === index) {
          dot.setAttribute("aria-current", "step");
        }
        dot.addEventListener("click", (e) => {
          e.stopPropagation();
          currentStep = sIdx;
          renderStep(currentStep);
        });
        dotsContainer.appendChild(dot);
      });
    }

    // Scroll target into view once per step change (not inside resize/scroll handler)
    const initialTarget = resolveStepTarget(step);
    scrollTargetIntoView(initialTarget);

    positionSpotlightAndCard();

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

    setTimeout(() => {
      if (isActive) {
        scrollTargetIntoView(resolveStepTarget(STEPS[currentStep]));
        positionSpotlightAndCard();
      }
    }, 350);
  }

  function refreshIfActive() {
    if (isActive) {
      renderStep(currentStep);
    }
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

  function dockCardAsHud(card, vw, vh, targetTop, targetHeight) {
    const isMobile = vw <= 640;
    card.classList.add("hud-docked");

    const targetCoversBottom = targetTop + targetHeight > vh - 220;
    const targetLeavesTopSpace = targetTop >= 200;
    const dockTop = isMobile
      ? (targetCoversBottom && targetLeavesTopSpace)
      : (targetCoversBottom && (targetLeavesTopSpace || targetTop > vh * 0.35));

    if (dockTop) {
      card.classList.add("hud-top");
      card.classList.remove("hud-bottom");
      card.style.top = isMobile ? "12px" : "20px";
      card.style.bottom = "auto";
    } else {
      card.classList.add("hud-bottom");
      card.classList.remove("hud-top");
      card.style.top = "auto";
      card.style.bottom = isMobile ? "12px" : "20px";
    }

    if (isMobile) {
      card.style.left = "12px";
      card.style.right = "12px";
      card.style.width = "auto";
      card.style.transform = "none";
    } else {
      const hudWidth = Math.min(540, vw - 40);
      card.style.left = `${Math.round((vw - hudWidth) / 2)}px`;
      card.style.right = "auto";
      card.style.width = `${hudWidth}px`;
      card.style.transform = "none";
    }
  }

  function positionSpotlightAndCard() {
    const step = STEPS[currentStep];
    if (!step) return;

    const spotlight = document.getElementById("guidedTourSpotlight");
    const card = document.getElementById("guidedTourCard");
    if (!spotlight || !card) return;

    const targetEl = resolveStepTarget(step);
    const vw = typeof window !== "undefined" && window.innerWidth ? window.innerWidth : 1280;
    const vh = typeof window !== "undefined" && window.innerHeight ? window.innerHeight : 800;

    if (targetEl) {
      setTargetHighlight(targetEl);

      const rect = (targetEl.getBoundingClientRect && targetEl.getBoundingClientRect()) || {
        top: 100,
        left: 100,
        width: 300,
        height: 200,
        right: 400,
        bottom: 300
      };

      const pad = 8;
      const rawLeft = rect.left - pad;
      const rawTop = rect.top - pad;
      const rawRight = (rect.right ?? (rect.left + rect.width)) + pad;
      const rawBottom = (rect.bottom ?? (rect.top + rect.height)) + pad;

      const left = Math.max(0, Math.min(vw, rawLeft));
      const top = Math.max(0, Math.min(vh, rawTop));
      const right = Math.max(left, Math.min(vw, rawRight));
      const bottom = Math.max(top, Math.min(vh, rawBottom));
      const width = right - left;
      const height = bottom - top;

      updateBackdropSegments(top, left, width, height);

      spotlight.style.display = width > 0 && height > 0 ? "block" : "none";
      spotlight.style.top = `${Math.round(top)}px`;
      spotlight.style.left = `${Math.round(left)}px`;
      spotlight.style.width = `${Math.round(width)}px`;
      spotlight.style.height = `${Math.round(height)}px`;

      const isMobile = vw <= 640;
      const occupiesEntireScreen = (width / vw > 0.78) && (height / vh > 0.78);

      if (isMobile || occupiesEntireScreen) {
        dockCardAsHud(card, vw, vh, top, height);
        return;
      }

      card.classList.remove("hud-docked", "hud-bottom", "hud-top");
      card.style.transform = "none";
      card.style.bottom = "auto";
      card.style.right = "auto";

      const cardWidth = Math.min(430, Math.max(280, vw - 32));
      card.style.width = `${cardWidth}px`;
      const cardHeight = Math.max(200, card.offsetHeight || 260);

      const gap = 16;
      const spaceRight = vw - right;
      const spaceLeft = left;
      const spaceBottom = vh - bottom;
      const spaceTop = top;

      const sideMeta = [
        { side: "left", space: spaceLeft, needed: cardWidth + gap },
        { side: "right", space: spaceRight, needed: cardWidth + gap },
        { side: "bottom", space: spaceBottom, needed: cardHeight + gap },
        { side: "top", space: spaceTop, needed: cardHeight + gap }
      ];

      let chosenSide = null;
      const preferred = step.preferredSide || "bottom";
      const prefObj = sideMeta.find(s => s.side === preferred);
      if (prefObj && prefObj.space >= prefObj.needed) {
        chosenSide = preferred;
      } else {
        const fitting = sideMeta.filter(s => s.space >= s.needed);
        if (fitting.length > 0) {
          fitting.sort((a, b) => b.space - a.space);
          chosenSide = fitting[0].side;
        }
      }

      if (!chosenSide) {
        // No side fits cleanly outside the target spotlight: dock as HUD instead of overlapping
        dockCardAsHud(card, vw, vh, top, height);
        return;
      }

      let cTop;
      let cLeft;
      if (chosenSide === "left") {
        cLeft = left - cardWidth - gap;
        cTop = Math.max(16, Math.min(vh - cardHeight - 16, top + 12));
      } else if (chosenSide === "right") {
        cLeft = right + gap;
        cTop = Math.max(16, Math.min(vh - cardHeight - 16, top + 12));
      } else if (chosenSide === "top") {
        cTop = top - cardHeight - gap;
        cLeft = Math.max(16, Math.min(vw - cardWidth - 16, left + width / 2 - cardWidth / 2));
      } else {
        cTop = bottom + gap;
        cLeft = Math.max(16, Math.min(vw - cardWidth - 16, left + width / 2 - cardWidth / 2));
      }

      cLeft = Math.max(16, Math.min(vw - cardWidth - 16, cLeft));
      cTop = Math.max(16, Math.min(vh - cardHeight - 16, cTop));

      card.style.top = `${Math.round(cTop)}px`;
      card.style.left = `${Math.round(cLeft)}px`;
    } else {
      clearTargetHighlight();
      updateBackdropSegments(0, 0, 0, 0);
      spotlight.style.display = "none";

      card.classList.remove("hud-docked", "hud-bottom", "hud-top");
      const cardWidth = Math.min(460, vw - 32);
      card.style.width = `${cardWidth}px`;
      card.style.bottom = "auto";
      card.style.right = "auto";
      card.style.top = "50%";
      card.style.left = "50%";
      card.style.transform = "translate(-50%, -50%)";
    }
  }

  Object.defineProperties(window.App.Tutorial, {
    start: { get: () => start, set: (v) => start = v, enumerable: true },
    startTour: { get: () => startTour, set: (v) => startTour = v, enumerable: true },
    endTour: { get: () => endTour, set: (v) => endTour = v, enumerable: true },
    nextStep: { get: () => nextStep, set: (v) => nextStep = v, enumerable: true },
    prevStep: { get: () => prevStep, set: (v) => prevStep = v, enumerable: true },
    isCompleted: { get: () => isCompleted, set: (v) => isCompleted = v, enumerable: true },
    isPromptDismissed: { get: () => isPromptDismissed, set: (v) => isPromptDismissed = v, enumerable: true },
    shouldShowWelcomePrompt: { get: () => shouldShowWelcomePrompt, set: (v) => shouldShowWelcomePrompt = v, enumerable: true },
    renderWelcomePrompt: { get: () => renderWelcomePrompt, set: (v) => renderWelcomePrompt = v, enumerable: true },
    dismissWelcomePrompt: { get: () => dismissWelcomePrompt, set: (v) => dismissWelcomePrompt = v, enumerable: true },
    resetWelcomePrompt: { get: () => resetWelcomePrompt, set: (v) => resetWelcomePrompt = v, enumerable: true },
    initWelcomePrompt: { get: () => initWelcomePrompt, set: (v) => initWelcomePrompt = v, enumerable: true },
    refreshIfActive: { get: () => refreshIfActive, set: (v) => refreshIfActive = v, enumerable: true },
    STEPS: { get: () => STEPS, enumerable: true }
  });
})();
