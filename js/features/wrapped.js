/**
 * js/features/wrapped.js
 * 
 * LOG Calendar - Monthly Wrapped Experience (Spotify Wrapped Style)
 * - Monthly data aggregation: Study hours, subject dominance, habits, peak days, and archetypes.
 * - 5-day novelty banner window in Profile (days 1-5 of the month for the completed previous month).
 * - Permanent Wrapped Archive / Storage to review any past month's report at any time.
 * - Interactive, story-driven modal with progress indicators, keyboard nav, and audio feedback.
 */

(() => {
  window.App = window.App || {};
  window.App.Wrapped = window.App.Wrapped || {};

  let currentWrappedData = null;
  let currentSlideIndex = 0;
  const TOTAL_SLIDES = 7;
  let keydownHandler = null;

  /**
   * Calculates comprehensive monthly stats for a given YYYY-MM key.
   */
  function calculateMonthlyWrapped(monthKey) {
    if (!monthKey || !monthKey.includes("-")) {
      const todayKey = App.Utils?.getTodayDateKey ? App.Utils.getTodayDateKey() : "2026-11-01";
      monthKey = todayKey.slice(0, 7);
    }

    const [yStr, mStr] = monthKey.split("-");
    const year = parseInt(yStr, 10);
    const monthIndex = parseInt(mStr, 10) - 1;
    const firstDate = new Date(year, monthIndex, 1);
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const monthLabel = App.Utils?.getMonthLabel ? App.Utils.getMonthLabel(firstDate) : `${monthKey}`;

    // 1. CALENDAR & STUDY DATA
    const daysState = App.State?.state?.days || {};
    const configuredSubjects = App.State?.subjects || App.Constants?.DEFAULT_SUBJECTS || [];
    const configuredTracks = App.State?.EXTRA_TRACKS || App.Constants?.DEFAULT_EXTRA_TRACKS || [];

    const subjectHoursMap = {};
    configuredSubjects.forEach(s => { subjectHoursMap[s.name] = 0; });
    const trackHoursMap = {};
    configuredTracks.forEach(t => { trackHoursMap[t.key] = 0; });

    let totalStudyHours = 0;
    let totalExtraHours = 0;
    let activeDays = 0;
    let maxDayHours = 0;
    let bestDay = { dateKey: null, dayNumber: null, totalHours: 0, studyHours: 0, extraHours: 0, formattedDate: "" };

    for (let d = 1; d <= daysInMonth; d++) {
      const dayDate = new Date(year, monthIndex, d);
      const dateKey = App.Utils?.toDateKey ? App.Utils.toDateKey(dayDate) : `${monthKey}-${String(d).padStart(2, "0")}`;
      const day = daysState[dateKey] || { subjects: {}, extra: {} };

      let dayStudy = 0;
      let dayExtra = 0;

      if (day.subjects) {
        for (const [subjName, hours] of Object.entries(day.subjects)) {
          const h = Number(hours) || 0;
          if (h > 0) {
            subjectHoursMap[subjName] = (subjectHoursMap[subjName] || 0) + h;
            dayStudy += h;
          }
        }
      }

      if (day.extra) {
        for (const [trackKey, hours] of Object.entries(day.extra)) {
          const h = Number(hours) || 0;
          if (h > 0) {
            trackHoursMap[trackKey] = (trackHoursMap[trackKey] || 0) + h;
            dayExtra += h;
          }
        }
      }

      const dayTotal = dayStudy + dayExtra;
      totalStudyHours += dayStudy;
      totalExtraHours += dayExtra;

      if (dayTotal > 0) {
        activeDays++;
        if (dayTotal > maxDayHours) {
          maxDayHours = dayTotal;
          bestDay = {
            dateKey,
            dayNumber: d,
            totalHours: Math.round(dayTotal * 100) / 100,
            studyHours: Math.round(dayStudy * 100) / 100,
            extraHours: Math.round(dayExtra * 100) / 100,
            formattedDate: App.Utils?.formatDateLong ? App.Utils.formatDateLong(dateKey) : `${d} de ${monthLabel}`
          };
        }
      }
    }

    const totalHours = Math.round((totalStudyHours + totalExtraHours) * 100) / 100;
    totalStudyHours = Math.round(totalStudyHours * 100) / 100;
    totalExtraHours = Math.round(totalExtraHours * 100) / 100;

    // Subject Ranking
    const subjectBreakdown = Object.entries(subjectHoursMap)
      .map(([name, hours]) => {
        const found = configuredSubjects.find(s => s.name === name);
        return {
          name,
          hours: Math.round(hours * 100) / 100,
          color: found?.color || "#3b82f6",
          percent: totalStudyHours > 0 ? Math.round((hours / totalStudyHours) * 100) : 0
        };
      })
      .filter(item => item.hours > 0)
      .sort((a, b) => b.hours - a.hours);

    const dominantSubject = subjectBreakdown.length > 0 ? subjectBreakdown[0] : null;

    // Extra Tracks Ranking
    const extraBreakdown = Object.entries(trackHoursMap)
      .map(([key, hours]) => {
        const found = configuredTracks.find(t => t.key === key);
        return {
          key,
          label: found?.label || key,
          hours: Math.round(hours * 100) / 100,
          color: found?.color || "#10b981"
        };
      })
      .filter(item => item.hours > 0)
      .sort((a, b) => b.hours - a.hours);

    // 2. ROUTINE TRACKER & HABITS DATA
    const routineTracker = App.State?.state?.routineTracker || {};
    const configuredHabits = routineTracker.habits || [];
    const monthlyChecks = routineTracker.monthlyChecks?.[monthKey] || {};

    let totalHabitChecks = 0;
    const habitCounts = configuredHabits.map(habit => {
      const checks = monthlyChecks[habit.id];
      let count = 0;
      if (Array.isArray(checks)) {
        count = checks.length;
      } else if (checks && typeof checks === "object") {
        count = Object.values(checks).filter(Boolean).length;
      }
      totalHabitChecks += count;
      return {
        id: habit.id,
        name: habit.name || "Hábito",
        emoji: habit.emoji || "✨",
        count,
        percent: daysInMonth > 0 ? Math.round((count / daysInMonth) * 100) : 0
      };
    }).sort((a, b) => b.count - a.count);

    const topHabit = habitCounts.length > 0 && habitCounts[0].count > 0 ? habitCounts[0] : null;
    const totalPossibleChecks = configuredHabits.length * daysInMonth;
    const habitComplianceRate = totalPossibleChecks > 0 ? Math.min(100, Math.round((totalHabitChecks / totalPossibleChecks) * 100)) : 0;

    // 3. ARCHETYPE CALCULATION
    const archetype = determineArchetype({
      totalHours,
      totalStudyHours,
      totalExtraHours,
      activeDays,
      daysInMonth,
      dominantSubject,
      topHabit,
      habitComplianceRate
    });

    const hasData = totalHours > 0 || totalHabitChecks > 0;
    const avgDailyPace = activeDays > 0 ? Math.round((totalHours / activeDays) * 10) / 10 : 0;

    return {
      monthKey,
      year,
      monthIndex,
      monthLabel,
      daysInMonth,
      totalHours,
      totalStudyHours,
      totalExtraHours,
      activeDays,
      avgDailyPace,
      bestDay,
      subjectBreakdown,
      dominantSubject,
      extraBreakdown,
      habitCounts,
      topHabit,
      totalHabitChecks,
      habitComplianceRate,
      archetype,
      hasData
    };
  }

  /**
   * Evaluates user growth pattern into a distinct personality archetype.
   */
  function determineArchetype({ totalStudyHours, totalExtraHours, activeDays, dominantSubject, topHabit, habitComplianceRate }) {
    if (totalStudyHours >= 35 && activeDays >= 16) {
      return {
        title: App.I18n?.text("Máquina de Enfoque", "Focus Machine"),
        badge: "⚡",
        color: "#8b5cf6",
        gradient: "linear-gradient(135deg, #7c3aed 0%, #ec4899 100%)",
        desc: App.I18n?.text(
          "Foco de titanio y cero dispersión. Has transformado el esfuerzo diario en tu estado natural.",
          "Titanium focus with zero excuses. You turned daily deep work into your natural state."
        )
      };
    }

    if (totalExtraHours >= 12 && totalStudyHours >= 12) {
      return {
        title: App.I18n?.text("El Arquitecto del Equilibrio", "Balance Architect"),
        badge: "⚖️",
        color: "#10b981",
        gradient: "linear-gradient(135deg, #059669 0%, #06b6d4 100%)",
        desc: App.I18n?.text(
          "Cerebro despierto y vida activa en sincronía. Dominas tus estudios sin descuidar tu salud ni tus hábitos.",
          "Sharp mind and active body in complete harmony. You master study hours without sacrificing personal habits."
        )
      };
    }

    if (dominantSubject && dominantSubject.percent >= 55 && totalStudyHours >= 10) {
      return {
        title: App.I18n?.text("Maestría Láser", "Laser Mastery"),
        badge: "🎯",
        color: dominantSubject.color || "#3b82f6",
        gradient: "linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)",
        desc: App.I18n?.text(
          `Objetivo claro y directo: has consagrado este mes a conquistar ${dominantSubject.name}.`,
          `Direct laser focus: this month was dedicated to mastering ${dominantSubject.name}.`
        )
      };
    }

    if (topHabit && topHabit.count >= 18) {
      return {
        title: App.I18n?.text("Guardián de la Rutina", "Routine Guardian"),
        badge: "🧱",
        color: "#f59e0b",
        gradient: "linear-gradient(135deg, #d97706 0%, #ef4444 100%)",
        desc: App.I18n?.text(
          `Imparable con ${topHabit.emoji} ${topHabit.name}. Construyendo tus objetivos paso a paso, ladrillo a ladrillo.`,
          `Unstoppable consistency with ${topHabit.emoji} ${topHabit.name}. Building your future step by step, brick by brick.`
        )
      };
    }

    if (activeDays >= 12) {
      return {
        title: App.I18n?.text("El Maratoniano Constante", "Consistent Marathoner"),
        badge: "🏃",
        color: "#ec4899",
        gradient: "linear-gradient(135deg, #db2777 0%, #f97316 100%)",
        desc: App.I18n?.text(
          "Aparecer semana tras semana es el verdadero superpoder. Tu constancia habla más alto que cualquier racha.",
          "Showing up day in and day out is the real superpower. Consistency outshines any short burst."
        )
      };
    }

    return {
      title: App.I18n?.text("Modo Crecimiento", "Growth Mode"),
      badge: "🌱",
      color: "#14b8a6",
      gradient: "linear-gradient(135deg, #0d9488 0%, #3b82f6 100%)",
      desc: App.I18n?.text(
        "Cada hora registrada y cada hábito marcado suman. Una sólida base para elevar tu rendimiento el próximo mes.",
        "Every hour logged and habit completed counts. A strong foundation to elevate your performance next month."
      )
    };
  }

  /**
   * Finds all past months that have recorded activity (sorted descending).
   */
  function getAvailableMonths() {
    const monthsSet = new Set();
    const daysState = App.State?.state?.days || {};
    const monthlyChecks = App.State?.state?.routineTracker?.monthlyChecks || {};

    Object.keys(daysState).forEach(key => {
      if (typeof key === "string" && key.length >= 7) {
        monthsSet.add(key.slice(0, 7));
      }
    });

    Object.keys(monthlyChecks).forEach(mKey => {
      if (typeof mKey === "string" && mKey.length === 7) {
        monthsSet.add(mKey);
      }
    });

    const todayKey = App.Utils?.getTodayDateKey ? App.Utils.getTodayDateKey() : "2026-11-01";
    const currentMonthKey = todayKey.slice(0, 7);

    return Array.from(monthsSet)
      .filter(m => m <= currentMonthKey)
      .sort((a, b) => b.localeCompare(a));
  }

  /**
   * Checks whether the 5-day novelty window is active for the completed previous month.
   */
  function isNoveltyWindowActive(referenceDateKey = null) {
    const todayKey = referenceDateKey || (App.Utils?.getTodayDateKey ? App.Utils.getTodayDateKey() : "2026-11-01");
    const today = App.Utils?.parseKey ? App.Utils.parseKey(todayKey) : new Date();
    const dayOfMonth = today.getDate();

    // Available during first 5 days of month
    if (dayOfMonth > 5) return { active: false };

    // Target is previous month
    const prevDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const prevMonthKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;

    // Has user dismissed this month's banner in session?
    const dismissedKey = `log_wrapped_banner_dismissed_${prevMonthKey}`;
    try {
      if (sessionStorage.getItem(dismissedKey) === "1") {
        return { active: false, monthKey: prevMonthKey };
      }
    } catch (e) {}

    const wrappedData = calculateMonthlyWrapped(prevMonthKey);
    if (!wrappedData.hasData) {
      return { active: false, monthKey: prevMonthKey };
    }

    return {
      active: true,
      monthKey: prevMonthKey,
      monthLabel: wrappedData.monthLabel,
      wrappedData
    };
  }

  /**
   * Renders the novelty banner inside Profile (if within days 1-5).
   */
  function renderNoveltyBanner() {
    const bannerEl = document.getElementById("profileMonthlyWrappedBanner");
    if (!bannerEl) return;

    const novelty = isNoveltyWindowActive();
    if (!novelty.active) {
      bannerEl.style.display = "none";
      bannerEl.innerHTML = "";
      return;
    }

    const { monthKey, monthLabel, wrappedData } = novelty;
    bannerEl.style.display = "flex";
    bannerEl.innerHTML = `
      <div class="wrapped-banner-glow"></div>
      <div class="wrapped-banner-left">
        <div class="wrapped-banner-badge-row">
          <span class="wrapped-pill-tag">✨ ${App.I18n?.text("NOVEDAD DEL MES", "MONTHLY HIGHLIGHT")}</span>
          <span class="wrapped-pill-timer">⏳ ${App.I18n?.text("Disponible hasta el día 5", "Available until day 5")}</span>
        </div>
        <h3 class="wrapped-banner-title">
          ${App.I18n?.text(`¡Tu Wrapped de ${monthLabel} está listo!`, `Your ${monthLabel} Wrapped is ready!`)}
        </h3>
        <p class="wrapped-banner-sub">
          ${App.I18n?.text(
            `Descubre tus ${wrappedData.totalHours}h registradas, tu materia estrella y tu arquetipo mensual.`,
            `Explore your ${wrappedData.totalHours}h logged, top subject, and monthly archetype.`
          )}
        </p>
      </div>
      <div class="wrapped-banner-right">
        <button type="button" class="wrapped-banner-cta-btn" id="openNoveltyWrappedBtn">
          <span>${App.I18n?.text("Ver mi Wrapped", "View my Wrapped")}</span>
          <span class="wrapped-btn-arrow">🎉</span>
        </button>
        <button type="button" class="wrapped-banner-dismiss-btn" id="dismissNoveltyWrappedBtn" title="${App.I18n?.text("Ocultar aviso de novedad", "Dismiss novelty")}">&times;</button>
      </div>
    `;

    const openBtn = document.getElementById("openNoveltyWrappedBtn");
    if (openBtn) {
      openBtn.addEventListener("click", () => openWrapped(monthKey));
    }

    const dismissBtn = document.getElementById("dismissNoveltyWrappedBtn");
    if (dismissBtn) {
      dismissBtn.addEventListener("click", () => {
        try {
          sessionStorage.setItem(`log_wrapped_banner_dismissed_${monthKey}`, "1");
        } catch (e) {}
        bannerEl.style.display = "none";
      });
    }
  }

  /**
   * Renders the historical archive of all past Wrapped reports in Profile.
   */
  function renderWrappedArchive() {
    const container = document.getElementById("wrappedArchiveContainer");
    if (!container) return;

    const availableMonths = getAvailableMonths();
    const todayKey = App.Utils?.getTodayDateKey ? App.Utils.getTodayDateKey() : "2026-11-01";
    const currentMonthKey = todayKey.slice(0, 7);

    // Completed months (prior to current month)
    const completedMonths = availableMonths.filter(m => m < currentMonthKey);
    const hasCurrentMonth = availableMonths.includes(currentMonthKey);

    let html = `
      <div class="wrapped-archive-header">
        <div>
          <span class="archive-eyebrow">✨ ${App.I18n?.text("MEMORIA DE RENDIMIENTO", "PERFORMANCE ARCHIVE")}</span>
          <h3 class="archive-title">${App.I18n?.text("Historial de Wrappeds Mensuales", "Monthly Wrapped Archive")}</h3>
          <p class="archive-subtitle">
            ${App.I18n?.text(
              "Revive el informe de tus meses anteriores siempre que quieras con el diseño visual completo.",
              "Revisit reports from previous months anytime with the full visual experience."
            )}
          </p>
        </div>
      </div>
    `;

    if (completedMonths.length === 0 && !hasCurrentMonth) {
      html += `
        <div class="wrapped-empty-state">
          <div class="empty-icon">🎁</div>
          <h4>${App.I18n?.text("Sin informes mensuales completados aún", "No completed monthly reports yet")}</h4>
          <p>${App.I18n?.text("Al finalizar tu primer mes con horas o hábitos registrados, aquí se generará tu primer Wrapped automático.", "Once you complete your first month with study hours or habits, your first Wrapped report will appear here.")}</p>
        </div>
      `;
      container.innerHTML = html;
      return;
    }

    html += `<div class="wrapped-cards-grid">`;

    // Render current in-progress month card as sneak peek
    if (hasCurrentMonth) {
      const curData = calculateMonthlyWrapped(currentMonthKey);
      html += renderArchiveCard(curData, true);
    }

    // Render completed past months
    completedMonths.forEach(mKey => {
      const data = calculateMonthlyWrapped(mKey);
      html += renderArchiveCard(data, false);
    });

    html += `</div>`;
    container.innerHTML = html;

    // Bind click events on archive cards
    container.querySelectorAll("[data-open-wrapped-month]").forEach(btn => {
      btn.addEventListener("click", () => {
        const mKey = btn.getAttribute("data-open-wrapped-month");
        if (mKey) openWrapped(mKey);
      });
    });
  }

  function renderArchiveCard(data, isCurrentInProgress = false) {
    const badgeLabel = isCurrentInProgress
      ? App.I18n?.text("En progreso", "In progress")
      : App.I18n?.text("Mes completado", "Completed");

    const dominantSubjText = data.dominantSubject
      ? `<span class="stat-tag" style="--subj-color: ${data.dominantSubject.color};"><span class="color-dot"></span>${data.dominantSubject.name} (${data.dominantSubject.hours}h)</span>`
      : `<span class="stat-tag muted">${App.I18n?.text("Sin estudio", "No study")}</span>`;

    const habitText = data.topHabit
      ? `<span class="stat-tag habit-tag">${data.topHabit.emoji} ${data.topHabit.name} (${data.topHabit.count}d)</span>`
      : `<span class="stat-tag muted">${App.I18n?.text("Sin hábitos", "No habits")}</span>`;

    return `
      <article class="wrapped-archive-card ${isCurrentInProgress ? "in-progress" : ""}">
        <div class="card-glass-header">
          <div>
            <span class="card-status-pill">${badgeLabel}</span>
            <h4 class="card-month-title">${data.monthLabel}</h4>
          </div>
          <div class="card-archetype-mini" style="--arch-color: ${data.archetype.color}">
            <span class="arch-emoji">${data.archetype.badge}</span>
            <span class="arch-name">${data.archetype.title}</span>
          </div>
        </div>

        <div class="card-metrics-row">
          <div class="metric-mini-box">
            <span class="metric-num">${data.totalHours}h</span>
            <span class="metric-lbl">${App.I18n?.text("Total registrado", "Total logged")}</span>
          </div>
          <div class="metric-mini-box">
            <span class="metric-num">${data.activeDays}</span>
            <span class="metric-lbl">${App.I18n?.text("Días activos", "Active days")}</span>
          </div>
          <div class="metric-mini-box">
            <span class="metric-num">${data.totalHabitChecks}</span>
            <span class="metric-lbl">${App.I18n?.text("Hábitos cumplidos", "Habits done")}</span>
          </div>
        </div>

        <div class="card-highlights">
          <div class="highlight-item">
            <span class="hl-label">${App.I18n?.text("Materia estrella:", "Top subject:")}</span>
            ${dominantSubjText}
          </div>
          <div class="highlight-item">
            <span class="hl-label">${App.I18n?.text("Hábito estrella:", "Top habit:")}</span>
            ${habitText}
          </div>
        </div>

        <div class="card-footer">
          <button type="button" class="wrapped-play-btn" data-open-wrapped-month="${data.monthKey}">
            <span>${isCurrentInProgress ? App.I18n?.text("Ver Wrapped provisional", "View preview Wrapped") : App.I18n?.text("Revivir Wrapped completo", "Replay Wrapped")}</span>
            <span class="btn-play-icon">▶</span>
          </button>
        </div>
      </article>
    `;
  }

  /**
   * Opens the interactive Spotify Wrapped story presentation modal.
   */
  function openWrapped(monthKey) {
    currentWrappedData = calculateMonthlyWrapped(monthKey);
    currentSlideIndex = 0;

    const modal = document.getElementById("monthlyWrappedModal");
    if (!modal) return;

    modal.style.display = "flex";
    document.body.classList.add("wrapped-modal-open");

    const headerMonth = document.getElementById("wrappedHeaderMonth");
    if (headerMonth) headerMonth.textContent = currentWrappedData.monthLabel;

    renderProgressBar();
    renderSlide(currentSlideIndex);

    // Audio feedback if enabled
    if (App.Sound && typeof App.Sound.playClick === "function") {
      App.Sound.playClick();
    }

    // Keyboard navigation
    if (keydownHandler) window.removeEventListener("keydown", keydownHandler);
    keydownHandler = (e) => {
      if (e.key === "Escape") closeWrapped();
      else if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") nextSlide();
      else if (e.key === "ArrowLeft") prevSlide();
    };
    window.addEventListener("keydown", keydownHandler);
  }

  function closeWrapped() {
    const modal = document.getElementById("monthlyWrappedModal");
    if (modal) modal.style.display = "none";
    document.body.classList.remove("wrapped-modal-open");
    if (keydownHandler) {
      window.removeEventListener("keydown", keydownHandler);
      keydownHandler = null;
    }
  }

  function nextSlide() {
    if (currentSlideIndex < TOTAL_SLIDES - 1) {
      goToSlide(currentSlideIndex + 1);
    } else {
      closeWrapped();
    }
  }

  function prevSlide() {
    if (currentSlideIndex > 0) {
      goToSlide(currentSlideIndex - 1);
    }
  }

  function goToSlide(index) {
    if (index < 0 || index >= TOTAL_SLIDES) return;
    currentSlideIndex = index;
    renderProgressBar();
    renderSlide(currentSlideIndex);

    if (App.Sound && typeof App.Sound.playClick === "function") {
      App.Sound.playClick();
    }
  }

  function renderProgressBar() {
    const barEl = document.getElementById("wrappedProgressBar");
    if (!barEl) return;

    let html = "";
    for (let i = 0; i < TOTAL_SLIDES; i++) {
      const isPast = i < currentSlideIndex;
      const isCurrent = i === currentSlideIndex;
      const fillWidth = isPast ? "100%" : (isCurrent ? "100%" : "0%");
      html += `
        <div class="wrapped-bar-segment" data-segment-index="${i}" title="Slide ${i + 1}">
          <div class="wrapped-bar-fill" style="width: ${fillWidth};"></div>
        </div>
      `;
    }
    barEl.innerHTML = html;

    // Allow clicking on segments to jump directly
    barEl.querySelectorAll(".wrapped-bar-segment").forEach(seg => {
      seg.addEventListener("click", () => {
        const idx = parseInt(seg.getAttribute("data-segment-index"), 10);
        if (!isNaN(idx)) goToSlide(idx);
      });
    });

    const counterEl = document.getElementById("wrappedSlideCounter");
    if (counterEl) counterEl.textContent = `${currentSlideIndex + 1} / ${TOTAL_SLIDES}`;
  }

  function renderSlide(index) {
    const stageEl = document.getElementById("wrappedSlideStage");
    if (!stageEl || !currentWrappedData) return;

    const d = currentWrappedData;
    let slideHtml = "";

    switch (index) {
      case 0: // INTRO / PORTADA
        slideHtml = `
          <div class="wrapped-slide-content slide-intro" style="--theme-grad: linear-gradient(145deg, #1e1b4b 0%, #312e81 40%, #0f172a 100%);">
            <div class="slide-tag-pill">✨ ${App.I18n?.text("INFORME DE RENDIMIENTO", "PERFORMANCE WRAPPED")}</div>
            <h1 class="slide-mega-title">TU MES EN NÚMEROS</h1>
            <p class="slide-month-badge">${d.monthLabel}</p>
            <p class="slide-quote-tagline">
              ${App.I18n?.text(
                "Tus horas, tus hábitos y cada pequeña victoria que sumaste día a día.",
                "Your hours, your habits, and every single step you conquered day by day."
              )}
            </p>

            <div class="intro-stats-strip">
              <div class="intro-stat-pill">
                <span class="stat-val">${d.totalHours}h</span>
                <span class="stat-lbl">${App.I18n?.text("Totales", "Total")}</span>
              </div>
              <div class="intro-stat-pill">
                <span class="stat-val">${d.activeDays}</span>
                <span class="stat-lbl">${App.I18n?.text("Días activos", "Active days")}</span>
              </div>
              <div class="intro-stat-pill">
                <span class="stat-val">${d.totalHabitChecks}</span>
                <span class="stat-lbl">${App.I18n?.text("Hábitos", "Habits")}</span>
              </div>
            </div>

            <button type="button" class="slide-action-btn primary" id="slideStartBtn">
              ${App.I18n?.text("Empezar recorrido →", "Start journey →")}
            </button>
          </div>
        `;
        break;

      case 1: // RITMO DE ESTUDIO
        slideHtml = `
          <div class="wrapped-slide-content slide-study" style="--theme-grad: linear-gradient(145deg, #064e3b 0%, #047857 50%, #0f172a 100%);">
            <div class="slide-tag-pill">📚 ${App.I18n?.text("ENFOQUE & ESTUDIO", "FOCUS & STUDY")}</div>
            <p class="slide-context-subtitle">${App.I18n?.text("Horas dedicadas a tu desarrollo", "Hours dedicated to your growth")}</p>
            <div class="slide-big-number">${d.totalStudyHours}<span class="unit">h</span></div>
            <p class="slide-emphasis-lead">${App.I18n?.text("de estudio concentrado este mes.", "of pure focused study this month.")}</p>

            <div class="slide-details-grid">
              <div class="detail-card">
                <span class="card-icon">📅</span>
                <div class="card-text">
                  <strong>${d.activeDays} ${App.I18n?.text("de", "of")} ${d.daysInMonth} ${App.I18n?.text("días", "days")}</strong>
                  <small>${App.I18n?.text("diste el 100% con registros", "had recorded activity")}</small>
                </div>
              </div>
              <div class="detail-card">
                <span class="card-icon">⚡</span>
                <div class="card-text">
                  <strong>${d.avgDailyPace} h / día</strong>
                  <small>${App.I18n?.text("promedio en jornadas activas", "average on active days")}</small>
                </div>
              </div>
              ${d.totalExtraHours > 0 ? `
              <div class="detail-card">
                <span class="card-icon">🏃</span>
                <div class="card-text">
                  <strong>${d.totalExtraHours} h adicionales</strong>
                  <small>${App.I18n?.text("en deporte, hobbies y proyectos", "in sports, hobbies & tracks")}</small>
                </div>
              </div>` : ""}
            </div>

            <p class="slide-authentic-quote">
              ${App.I18n?.text(
                "Aparecer con regularidad es donde ocurre la verdadera magia. Tu constancia habla sola.",
                "Showing up consistently is where the real magic happens. Your dedication speaks for itself."
              )}
            </p>
          </div>
        `;
        break;

      case 2: // MATERIA ESTRELLA
        const topSubj = d.dominantSubject;
        slideHtml = `
          <div class="wrapped-slide-content slide-subject" style="--theme-grad: linear-gradient(145deg, #1e3a8a 0%, #2563eb 50%, #0f172a 100%);">
            <div class="slide-tag-pill">🏆 ${App.I18n?.text("MATERIA ESTRELLA", "TOP SUBJECT")}</div>
            <p class="slide-context-subtitle">${App.I18n?.text("La que más horas se llevó de tu atención", "The one that captured most of your time")}</p>
            
            ${topSubj ? `
              <div class="subject-hero-card" style="--accent-border: ${topSubj.color};">
                <span class="subject-crown">👑 #1 MÁS ESTUDIADA</span>
                <h2 class="subject-hero-name">${topSubj.name}</h2>
                <div class="subject-hero-hours">${topSubj.hours} <span class="unit">horas</span></div>
                <div class="subject-percentage-pill">${topSubj.percent}% ${App.I18n?.text("de todo tu estudio", "of all your study")}</div>
              </div>

              ${d.subjectBreakdown.length > 1 ? `
                <div class="other-subjects-list">
                  <span class="other-sub-title">${App.I18n?.text("También dedicaste tiempo a:", "You also spent time on:")}</span>
                  ${d.subjectBreakdown.slice(1, 4).map((s, idx) => `
                    <div class="other-subj-row">
                      <span class="subj-rank">#${idx + 2}</span>
                      <span class="subj-color-dot" style="background:${s.color}"></span>
                      <span class="subj-name">${s.name}</span>
                      <span class="subj-hrs">${s.hours}h</span>
                    </div>
                  `).join("")}
                </div>
              ` : ""}
            ` : `
              <div class="subject-hero-card empty">
                <p>${App.I18n?.text("No se registraron materias individuales este mes, pero sí tiempo de hábitos y actividades.", "No individual subjects recorded this month, but habits and activities were tracked.")}</p>
              </div>
            `}

            <p class="slide-authentic-quote">
              ${App.I18n?.text(
                "Cuando encuentras el ritmo con un objetivo claro, los avances dejan de ser casualidad.",
                "When you find your rhythm with a clear target, progress ceases to be accidental."
              )}
            </p>
          </div>
        `;
        break;

      case 3: // HÁBITOS DE HIERRO
        const topH = d.topHabit;
        slideHtml = `
          <div class="wrapped-slide-content slide-habits" style="--theme-grad: linear-gradient(145deg, #78350f 0%, #b45309 50%, #0f172a 100%);">
            <div class="slide-tag-pill">📋 ${App.I18n?.text("ROUTINE TRACKER", "ROUTINE TRACKER")}</div>
            <p class="slide-context-subtitle">${App.I18n?.text("Las pequeñas victorias que construyen tu día", "The small daily wins building your future")}</p>
            <div class="slide-big-number">${d.totalHabitChecks}<span class="unit">✓</span></div>
            <p class="slide-emphasis-lead">${App.I18n?.text("hábitos cumplidos a lo largo del mes.", "habits accomplished across the month.")}</p>

            ${topH ? `
              <div class="habit-hero-card">
                <span class="habit-emoji-badge">${topH.emoji}</span>
                <div class="habit-info">
                  <span class="habit-tagline">${App.I18n?.text("Tu hábito más invencible", "Your most consistent habit")}</span>
                  <strong class="habit-name">${topH.name}</strong>
                  <div class="habit-count-row">
                    <span>${topH.count} ${App.I18n?.text("días cumplidos", "days completed")}</span>
                    <span class="dot-sep">•</span>
                    <span class="habit-pct">${topH.percent}% ${App.I18n?.text("del mes", "of month")}</span>
                  </div>
                </div>
              </div>
            ` : `
              <div class="habit-hero-card empty">
                <p>${App.I18n?.text("Crea tus hábitos en el Tracker para desbloquear tu hábito estrella en el próximo Wrapped.", "Create habits in the Tracker to unlock your star habit in the next Wrapped.")}</p>
              </div>
            `}

            <div class="habit-compliance-box">
              <div class="compliance-row">
                <span>${App.I18n?.text("Efectividad global de la rutina", "Overall routine effectiveness")}</span>
                <strong>${d.habitComplianceRate}%</strong>
              </div>
              <div class="compliance-bar-bg">
                <div class="compliance-bar-fill" style="width: ${d.habitComplianceRate}%;"></div>
              </div>
            </div>

            <p class="slide-authentic-quote">
              ${App.I18n?.text(
                "La motivación te hace empezar; la rutina te hace continuar. Este hábito fue tu ancla.",
                "Motivation gets you started; routine keeps you going. This habit was your anchor."
              )}
            </p>
          </div>
        `;
        break;

      case 4: // DÍA RÉCORD
        const best = d.bestDay;
        slideHtml = `
          <div class="wrapped-slide-content slide-bestday" style="--theme-grad: linear-gradient(145deg, #701a75 0%, #a21caf 50%, #0f172a 100%);">
            <div class="slide-tag-pill">🚀 ${App.I18n?.text("JORNADA CUMBRE", "PEAK DAY")}</div>
            <p class="slide-context-subtitle">${App.I18n?.text("Tu día de máxima productividad del mes", "Your highest productivity day of the month")}</p>

            ${best.totalHours > 0 ? `
              <div class="bestday-card">
                <span class="bestday-calendar-icon">📅</span>
                <span class="bestday-date">${best.formattedDate}</span>
                <div class="bestday-hours">${best.totalHours} <span class="unit">horas</span></div>
                <div class="bestday-breakdown">
                  <span>📚 ${best.studyHours}h ${App.I18n?.text("estudio", "study")}</span>
                  ${best.extraHours > 0 ? `<span>· 🏃 ${best.extraHours}h ${App.I18n?.text("actividades", "activities")}</span>` : ""}
                </div>
              </div>
            ` : `
              <div class="bestday-card empty">
                <p>${App.I18n?.text("Registra horas en tu calendario para descubrir tu día cumbre.", "Log hours in your calendar to reveal your peak productivity day.")}</p>
              </div>
            `}

            <div class="quote-card-container">
              <p class="bestday-quote">
                ${App.I18n?.text(
                  "“Ese día estuviste en zona de flujo total. Nada te distrajo y los resultados hablaron por sí solos.”",
                  "“On that day, you entered total flow. Zero distractions and pure progress.”"
                )}
              </p>
            </div>
          </div>
        `;
        break;

      case 5: // ARQUETIPO DE CRECIMIENTO
        const arch = d.archetype;
        slideHtml = `
          <div class="wrapped-slide-content slide-archetype" style="--theme-grad: ${arch.gradient};">
            <div class="slide-tag-pill">🧬 ${App.I18n?.text("TU ADN DEL MES", "YOUR MONTHLY DNA")}</div>
            <p class="slide-context-subtitle">${App.I18n?.text("Tu arquetipo según tus datos reales", "Your archetype based on real data")}</p>

            <div class="archetype-hero-box">
              <div class="arch-badge-circle">${arch.badge}</div>
              <h2 class="arch-hero-title">${arch.title}</h2>
              <p class="arch-hero-desc">“${arch.desc}”</p>
            </div>

            <div class="archetype-dna-tags">
              <span class="dna-tag">⚡ ${d.totalHours}h ${App.I18n?.text("registradas", "logged")}</span>
              <span class="dna-tag">🎯 ${d.activeDays} ${App.I18n?.text("días de constancia", "days of consistency")}</span>
              <span class="dna-tag">✅ ${d.totalHabitChecks} ${App.I18n?.text("hábitos cumplidos", "habits completed")}</span>
            </div>

            <p class="slide-authentic-quote">
              ${App.I18n?.text(
                "Sin clichés ni fórmulas mágicas: esto es lo que has construido con tu propio esfuerzo este mes.",
                "No clichés, no shortcuts: this is what you genuinely built through your own effort."
              )}
            </p>
          </div>
        `;
        break;

      case 6: // RESUMEN COMPARTIBLE FINAL
        const pTitle = App.State?.state?.settings?.profile?.title || "Principal";
        slideHtml = `
          <div class="wrapped-slide-content slide-summary" style="--theme-grad: linear-gradient(145deg, #09090b 0%, #18181b 60%, #000000 100%);">
            <div class="spotify-poster-card">
              <div class="poster-top-bar">
                <span class="poster-logo">LOG OF GROWTH</span>
                <span class="poster-month">${d.monthLabel}</span>
              </div>

              <div class="poster-archetype-row">
                <span class="poster-arch-emoji">${d.archetype.badge}</span>
                <div>
                  <span class="poster-arch-lbl">${App.I18n?.text("ARQUETIPO", "ARCHETYPE")}</span>
                  <h3 class="poster-arch-title">${d.archetype.title}</h3>
                </div>
              </div>

              <div class="poster-grid-stats">
                <div class="pstat-box">
                  <span class="pstat-val">${d.totalHours}h</span>
                  <span class="pstat-lbl">${App.I18n?.text("Horas Totales", "Total Hours")}</span>
                </div>
                <div class="pstat-box">
                  <span class="pstat-val">${d.activeDays}</span>
                  <span class="pstat-lbl">${App.I18n?.text("Días Activos", "Active Days")}</span>
                </div>
                <div class="pstat-box">
                  <span class="pstat-val">${d.dominantSubject ? d.dominantSubject.name : "—"}</span>
                  <span class="pstat-lbl">${App.I18n?.text("Materia Top", "Top Subject")}</span>
                </div>
                <div class="pstat-box">
                  <span class="pstat-val">${d.topHabit ? `${d.topHabit.emoji} ${d.topHabit.name}` : `${d.totalHabitChecks} checks`}</span>
                  <span class="pstat-lbl">${App.I18n?.text("Hábito Estrella", "Star Habit")}</span>
                </div>
              </div>

              <div class="poster-footer">
                <span>👤 ${pTitle}</span>
                <span class="poster-tagline">“Datos reales, crecimiento continuo.”</span>
              </div>
            </div>

            <div class="summary-actions-row">
              <button type="button" class="slide-action-btn secondary" id="wrappedReplayBtn">
                ↺ ${App.I18n?.text("Volver a ver", "Watch again")}
              </button>
              <button type="button" class="slide-action-btn primary" id="wrappedFinishBtn">
                ✓ ${App.I18n?.text("Cerrar Wrapped", "Close Wrapped")}
              </button>
            </div>
          </div>
        `;
        break;
    }

    stageEl.innerHTML = slideHtml;

    // Slide specific buttons
    const startBtn = document.getElementById("slideStartBtn");
    if (startBtn) startBtn.addEventListener("click", nextSlide);

    const replayBtn = document.getElementById("wrappedReplayBtn");
    if (replayBtn) replayBtn.addEventListener("click", () => goToSlide(0));

    const finishBtn = document.getElementById("wrappedFinishBtn");
    if (finishBtn) finishBtn.addEventListener("click", closeWrapped);

    // Update bottom nav buttons
    const prevBtn = document.getElementById("wrappedPrevBtn");
    const nextBtn = document.getElementById("wrappedNextBtn");
    if (prevBtn) {
      prevBtn.style.visibility = index === 0 ? "hidden" : "visible";
    }
    if (nextBtn) {
      nextBtn.textContent = index === TOTAL_SLIDES - 1
        ? App.I18n?.text("Finalizar ✓", "Finish ✓")
        : App.I18n?.text("Siguiente ›", "Next ›");
    }
  }

  function initWrappedEvents() {
    const closeBtn = document.getElementById("wrappedCloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeWrapped);

    const prevBtn = document.getElementById("wrappedPrevBtn");
    if (prevBtn) prevBtn.addEventListener("click", prevSlide);

    const nextBtn = document.getElementById("wrappedNextBtn");
    if (nextBtn) nextBtn.addEventListener("click", nextSlide);

    // Click left half to go back, right half to go forward on slide stage
    const stageEl = document.getElementById("wrappedSlideStage");
    if (stageEl) {
      stageEl.addEventListener("click", (e) => {
        // Ignore clicks on buttons or interactive links
        if (e.target.closest("button") || e.target.closest("a")) return;
        const rect = stageEl.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        if (clickX < rect.width * 0.35) {
          prevSlide();
        } else if (clickX > rect.width * 0.65) {
          nextSlide();
        }
      });
    }
  }

  // Auto initialize on DOMContentLoaded or immediate
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initWrappedEvents);
  } else {
    initWrappedEvents();
  }

  Object.defineProperties(window.App.Wrapped, {
    calculateMonthlyWrapped: { get: () => calculateMonthlyWrapped, enumerable: true },
    getAvailableMonths: { get: () => getAvailableMonths, enumerable: true },
    isNoveltyWindowActive: { get: () => isNoveltyWindowActive, enumerable: true },
    renderNoveltyBanner: { get: () => renderNoveltyBanner, enumerable: true },
    renderWrappedArchive: { get: () => renderWrappedArchive, enumerable: true },
    openWrapped: { get: () => openWrapped, enumerable: true },
    closeWrapped: { get: () => closeWrapped, enumerable: true },
    nextSlide: { get: () => nextSlide, enumerable: true },
    prevSlide: { get: () => prevSlide, enumerable: true },
    goToSlide: { get: () => goToSlide, enumerable: true }
  });
})();
