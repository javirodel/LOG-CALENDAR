(() => {
  window.App = window.App || {};
  window.App.Stats = window.App.Stats || {};



function scheduleStatsRender() {
  clearTimeout(App.State.statsRenderTimer);
  App.State.statsRenderTimer = setTimeout(renderStats, 300);
}

function renderStats() {
  const { currentPeriod, isVacation, activeSubjects, activeTracks } = getActiveStatsContext();
  const keys = getStatsRangeKeys();
  

  const totalsBySubject = Object.fromEntries(App.State.subjects.map((subject) => [subject.name, 0]));
  const totalsByTrack = Object.fromEntries(App.State.EXTRA_TRACKS.map((track) => [track.key, 0]));

  let totalHours = 0;
  let totalStudy = 0;
  let totalTracks = 0;
  let weightedLoad = 0;
  let activeDays = 0;
  let best = { key: null, total: 0 };
  let ratedDays = 0;
  let totalRating = 0;

  for (const key of keys) {
    const day = App.DayPanel.ensureDay(key);
    let studyTotal = 0;
    let trackTotal = 0;

    for (const track of activeTracks) {
      const h = day.extra[track.key] || 0;
      totalsByTrack[track.key] += h;
      trackTotal += h;
    }

    for (const subject of activeSubjects) {
      const subjectHours = day.subjects[subject.name] || 0;
      totalsBySubject[subject.name] += subjectHours;
      studyTotal += subjectHours;
      weightedLoad += subjectHours * App.Tasks.getSubjectDifficulty(subject.name);
    }

    const dayTotal = studyTotal + trackTotal;
    totalHours += dayTotal;
    totalStudy += studyTotal;
    totalTracks += trackTotal;

    if (dayTotal > 0) activeDays++;
    
    const relevantTotal = activeSubjects.length === 0 ? trackTotal : studyTotal;
    if (relevantTotal > best.total) best = { key, total: relevantTotal };

    const rating = day.rating || 0;
    if (rating > 0) {
      ratedDays++;
      totalRating += rating;
    }
  }

  const lastKeyOfPeriod = keys[keys.length - 1] || App.Utils.getTodayDateKey();
  const isHobbyMode = isVacation || (currentPeriod && activeSubjects.length === 0);
  const currentStreak = calculateCurrentStreak(keys, lastKeyOfPeriod, isHobbyMode);
  const averageRating = ratedDays > 0 ? totalRating / ratedDays : 0;
  const elapsedDays = Math.max(1, keys.length);
  const isEn = App.I18n?.getCurrentLanguage?.() === "en";

  App.Constants.grandTotalEl.textContent = App.Utils.formatTime(totalHours);
  App.Constants.avgPerDayEl.textContent = App.Utils.formatTime(totalHours / elapsedDays);
  App.Constants.avgActiveDayEl.textContent = activeDays ? App.Utils.formatTime(totalHours / activeDays) : "0 h";
  App.Constants.bestDayEl.textContent = best.key ? `${App.Utils.formatShortDate(best.key)} (${App.Utils.formatTime(best.total)})` : "-";
  App.Constants.streakEl.textContent = `${currentStreak} ${isEn ? "days" : "días"}`;

  let topSubject = null;
  let topTrack = null;

  if (isHobbyMode) {
    // Periodo sin asignaturas (ej. vacaciones / solo hobbies)
    const hobPluralLower = (App.State.state?.settings?.hobbiesLabelPlural || (isEn ? "hobbies" : "hobbies")).toLowerCase();
    if (App.Constants.grandTotalLabel) App.Constants.grandTotalLabel.textContent = `total ${hobPluralLower}`;
    if (App.Constants.weightedLoadLabel) App.Constants.weightedLoadLabel.textContent = isEn ? "linked hobbies" : "hobbies vinculados";
    App.Constants.weightedLoadEl.textContent = `${activeTracks.length}`;
    if (App.Constants.avgPerDayLabel) App.Constants.avgPerDayLabel.textContent = isEn ? "daily average (hobbies)" : "media diaria (hobbies)";
    if (App.Constants.avgActiveDayLabel) App.Constants.avgActiveDayLabel.textContent = isEn ? "active days average" : "media en días activos";
    if (App.Constants.bestDayLabel) App.Constants.bestDayLabel.textContent = isEn ? "best hobby day" : "mejor día de hobbies";
    if (App.Constants.streakLabel) App.Constants.streakLabel.textContent = isEn ? "hobby day streak" : "racha de días con hobbies";
    if (App.Constants.studyFocusLabel) App.Constants.studyFocusLabel.textContent = isEn ? "primary focus" : "foco principal";
    if (App.Constants.hobbyFocusLabel) App.Constants.hobbyFocusLabel.textContent = isEn ? "secondary focus" : "foco secundario";
    if (App.Constants.topSubjectLabel) App.Constants.topSubjectLabel.textContent = isEn ? "primary hobby" : "hobby principal";
    if (App.Constants.topTrackLabel) App.Constants.topTrackLabel.textContent = isEn ? "second hobby" : "segundo hobby";

    const sortedTracks = activeTracks
      .map((track) => ({ label: track.label, total: totalsByTrack[track.key] }))
      .sort((a, b) => b.total - a.total);
    const t1 = sortedTracks[0];
    const t2 = sortedTracks[1];

    App.Constants.topSubjectEl.textContent = t1 && t1.total > 0 ? `${t1.label} (${App.Utils.formatTime(t1.total)})` : "-";
    App.Constants.topTrackEl.textContent = t2 && t2.total > 0 ? `${t2.label} (${App.Utils.formatTime(t2.total)})` : "-";
    
    App.Constants.studyFocusEl.textContent = totalHours && t1 ? `${App.Utils.formatNumber((t1.total / totalHours) * 100)}%` : "0%";
    App.Constants.hobbyFocusEl.textContent = totalHours && t2 ? `${App.Utils.formatNumber((t2.total / totalHours) * 100)}%` : "0%";
    topSubject = t1 ? { name: t1.label, total: t1.total } : null;
    topTrack = t2 ? { label: t2.label, total: t2.total } : null;
  } else {
    // Periodo normal (estudio o mixto)
    if (App.Constants.grandTotalLabel) App.Constants.grandTotalLabel.textContent = App.I18n?.t("stats.grandTotalLabel") || "total global";
    if (App.Constants.weightedLoadLabel) App.Constants.weightedLoadLabel.textContent = App.I18n?.t("stats.weightedLoadLabel") || "carga ponderada";
    App.Constants.weightedLoadEl.textContent = App.Utils.getTimeEntryMode() === "hours-minutes" ? App.Utils.formatTime(weightedLoad) : `${App.Utils.formatNumber(weightedLoad)}`;
    if (App.Constants.avgPerDayLabel) App.Constants.avgPerDayLabel.textContent = App.I18n?.t("stats.avgPerDayLabel") || "media diaria";
    if (App.Constants.avgActiveDayLabel) App.Constants.avgActiveDayLabel.textContent = App.I18n?.t("stats.avgActiveDayLabel") || "media en días activos";
    if (App.Constants.bestDayLabel) App.Constants.bestDayLabel.textContent = App.I18n?.t("stats.bestDayLabel") || "mejor día académico";
    if (App.Constants.streakLabel) App.Constants.streakLabel.textContent = App.I18n?.t("stats.streakLabel") || "racha de días seguidos con estudio";
    if (App.Constants.studyFocusLabel) App.Constants.studyFocusLabel.textContent = App.I18n?.t("stats.studyFocusLabel") || "foco en estudio";
    if (App.Constants.hobbyFocusLabel) App.Constants.hobbyFocusLabel.textContent = App.I18n?.t("stats.hobbyFocusLabel") || "foco en hobbies";
    if (App.Constants.topSubjectLabel) App.Constants.topSubjectLabel.textContent = App.I18n?.t("stats.topSubjectLabel") || "asignatura dominante";
    if (App.Constants.topTrackLabel) App.Constants.topTrackLabel.textContent = App.I18n?.t("stats.topTrackLabel") || "hobby dominante";

    topSubject = activeSubjects
      .map((subject) => ({ name: subject.name, total: totalsBySubject[subject.name] }))
      .sort((a, b) => b.total - a.total)[0];
    topTrack = activeTracks
      .map((track) => ({ label: track.label, total: totalsByTrack[track.key], activeDays: App.Tracker.countActiveTrackDays(keys, track.key) }))
      .sort((a, b) => b.total - a.total || b.activeDays - a.activeDays)[0];

    App.Constants.topSubjectEl.textContent = topSubject && topSubject.total > 0 ? `${topSubject.name} (${App.Utils.formatTime(topSubject.total)})` : "-";
    App.Constants.topTrackEl.textContent = topTrack && topTrack.total > 0 ? `${topTrack.label} (${App.Utils.formatTime(topTrack.total)})` : "-";
    App.Constants.studyFocusEl.textContent = totalHours ? `${App.Utils.formatNumber((totalStudy / totalHours) * 100)}%` : "0%";
    App.Constants.hobbyFocusEl.textContent = totalHours ? `${App.Utils.formatNumber((totalTracks / totalHours) * 100)}%` : "0%";
  }

  if (ratedDays > 0) {
    const full = Math.round(averageRating);
    App.Constants.avgRatingEl.textContent = `${"★".repeat(full)}${"☆".repeat(5 - full)}  ${App.Utils.formatNumber(averageRating)}`;
  } else {
    App.Constants.avgRatingEl.textContent = "—";
  }

  App.State.latestStats = {
    keys,
    rangeStart: keys[0] || null,
    rangeEnd: keys[keys.length - 1] || null,
    elapsedDays,
    totalsBySubject,
    totalsByTrack,
    totalHours,
    totalStudy,
    totalTracks,
    weightedLoad,
    activeDays,
    inactiveDays: elapsedDays - activeDays,
    best,
    ratedDays,
    averageRating,
    topSubject,
    topTrack,
    currentStreak,
    activeSubjects,
    activeTracks,
    isHobbyMode: Boolean(isHobbyMode)
  };

  renderSubjectRiskMetric(activeSubjects, totalsBySubject, keys);

  if (isHobbyMode || activeSubjects.length === 0) {
    if (App.Constants.subjectChartPanel) App.Constants.subjectChartPanel.hidden = true;
    if (App.Constants.hobbyFrequencyPanel) App.Constants.hobbyFrequencyPanel.hidden = false;
    renderHobbyFrequencyChart(keys, activeTracks, totalsByTrack);
  } else {
    if (App.Constants.subjectChartPanel) App.Constants.subjectChartPanel.hidden = false;
    if (App.Constants.hobbyFrequencyPanel) App.Constants.hobbyFrequencyPanel.hidden = true;
    renderSubjectChart(totalsBySubject, activeSubjects);
  }
  renderRatingsChart(keys);
  renderBalanceChart(totalStudy, totalsByTrack, totalHours, activeTracks, activeSubjects.length > 0 && !isHobbyMode);
}

function renderSubjectRiskMetric(activeSubjects, totalsBySubject, statsKeys) {
  const valueEl = document.getElementById("subjectRiskMetricValue");
  const metaEl = document.getElementById("subjectRiskMetricMeta");
  if (!valueEl) return;

  const isEn = App.I18n?.getCurrentLanguage?.() === "en";
  if (!activeSubjects.length) {
    valueEl.textContent = "—";
    if (metaEl) metaEl.textContent = isEn ? "No subjects to evaluate" : "Sin asignaturas que evaluar";
    return;
  }

  const subjectRanking = activeSubjects.map((subject) => ({
    name: subject.name,
    total: totalsBySubject[subject.name] || 0,
    difficulty: App.Tasks.getSubjectDifficulty(subject.name)
  }));
  const riskRanking = buildSubjectRiskRanking(subjectRanking, statsKeys);
  const highestRisk = riskRanking[0];
  valueEl.textContent = highestRisk
    ? highestRisk.name
    : (isEn ? "No subject currently stands out" : "Ninguna asignatura destaca ahora");
  if (metaEl) {
    metaEl.textContent = highestRisk
      ? highestRisk.riskReason
      : (isEn ? "No current risk signal" : "Sin señales de riesgo actuales");
  }
}

let currentActiveMetricId = "consistency";
let currentMetricModalTab = "diagnosis";

function switchMetricModalTab(tabKey) {
  currentMetricModalTab = tabKey;
  const contentEl = document.getElementById("metricDetailsContent");
  if (!contentEl) return;
  const tabBtns = contentEl.querySelectorAll(".metric-tab-btn");
  tabBtns.forEach(btn => {
    const isThis = btn.getAttribute("data-metric-tab") === tabKey;
    btn.classList.toggle("active", isThis);
    btn.setAttribute("aria-selected", isThis ? "true" : "false");
    btn.setAttribute("tabindex", isThis ? "0" : "-1");
  });
  const paneDiag = contentEl.querySelector("#metricPaneDiagnosis");
  const paneForm = contentEl.querySelector("#metricPaneFormula");
  const paneBreak = contentEl.querySelector("#metricPaneBreakdown");
  if (paneDiag) { paneDiag.hidden = tabKey !== "diagnosis"; paneDiag.style.display = tabKey === "diagnosis" ? "block" : "none"; }
  if (paneForm) { paneForm.hidden = tabKey !== "formula"; paneForm.style.display = tabKey === "formula" ? "block" : "none"; }
  if (paneBreak) { paneBreak.hidden = tabKey !== "breakdown"; paneBreak.style.display = tabKey === "breakdown" ? "block" : "none"; }
}

function buildMetricQuickFacts(items = []) {
  if (!items.length) return "";
  return `<div class="metric-quick-facts">${items.map(it => `
    <div class="metric-fact-chip">
      <span class="metric-fact-label">${App.Utils.escapeHtml(String(it.label))}</span>
      <strong class="metric-fact-value">${App.Utils.escapeHtml(String(it.value))}</strong>
    </div>`).join("")}</div>`;
}

function buildRecentDayDots(history14d, predicateFn, titleFn) {
  return history14d.map(day => {
    const cls = predicateFn(day);
    return `
      <div class="metric-history-day ${day.isToday ? "today-ring" : ""}" title="${App.Utils.escapeHtml(titleFn(day))}">
        <span class="history-weekday">${day.weekday}</span>
        <span class="history-dot ${cls} ${day.isToday ? "dot-today" : ""}"></span>
        <span class="history-date">${day.shortDate}</span>
      </div>
    `;
  }).join("");
}

function buildTrackerMetricConfig(normalizedId, tp, isEn, tm) {
  const trackerHistoryDots = (tp.consistency.history14d || []).map(day => {
    const cls = day.ratio >= 75 ? "dot-met" : (day.doneCount > 0 ? "dot-amber" : "dot-missed");
    return `
      <div class="metric-history-day ${day.isToday ? "today-ring" : ""}" title="${day.dateKey}: ${day.doneCount}/${day.totalHabits} (${day.ratio}%)">
        <span class="history-weekday">${day.weekday}</span>
        <span class="history-dot ${cls} ${day.isToday ? "dot-today" : ""}"></span>
        <span class="history-date">${day.shortDate}</span>
      </div>
    `;
  }).join("");

  const habitTableHtml = tp.consistency.habits.length ? `
    <div class="metric-breakdown-table">
      <div class="breakdown-header">
        <span>${isEn ? "Habit" : "Hábito"}</span>
        <span>${isEn ? "Month" : "Mes"}</span>
        <span>${isEn ? "Streak" : "Racha"}</span>
        <span>${isEn ? "Pace" : "Ritmo"}</span>
      </div>
      ${tp.consistency.habits.map(h => `
        <div class="breakdown-row">
          <span class="breakdown-row-name">${h.icon} ${App.Utils.escapeHtml(h.name)}</span>
          <span>${h.totalChecks}/${h.goal}</span>
          <span><strong>${h.streak}d</strong></span>
          <span class="${h.adherence >= 70 ? "text-green" : (h.adherence >= 45 ? "text-amber" : "text-red")} font-bold">${h.adherence}%</span>
        </div>
      `).join("")}
    </div>
  ` : `<div class="empty-state">${isEn ? "Add habits in the Tracker tab to see per-habit analytics." : "Añade hábitos en el Tracker para ver su desglose aquí."}</div>`;

  if (normalizedId === "tracker-consistency") {
    const tc = tp.consistency;
    const isSolid = tc.avgStreak >= 5;
    const isActive = tc.avgStreak >= 1;
    const topHabit = [...tc.habits].sort((a, b) => b.streak - a.streak)[0];
    return {
      title: tm("trackerConsistency.title", "Constancia y Racha de Hábitos"),
      eyebrow: tm("trackerConsistency.eyebrow", "TRACKER · CONTINUIDAD"),
      icon: "🔥",
      value: tc.avgStreak,
      unit: isEn ? "days avg" : "días media",
      statusText: isSolid ? tm("trackerConsistency.statusOptimal", "Racha Sólida") : (isActive ? tm("trackerConsistency.statusGood", "En Consolidación") : tm("trackerConsistency.statusBroken", "Sin Racha Activa")),
      statusClass: isSolid ? "badge-green" : (isActive ? "badge-amber" : "badge-red"),
      benchmarkText: isEn ? `Best habit: ${tc.maxStreak}d` : `Mejor hábito: ${tc.maxStreak}d`,
      diagnosis: `
        <p class="metric-diag-lead">${isEn
          ? `Across your ${tc.habits.length} habits, the current average unbroken streak is <strong>${tc.avgStreak} days</strong> (longest active: <strong>${tc.maxStreak} days</strong>).`
          : `Entre tus ${tc.habits.length} hábitos activos, llevas una racha media de <strong>${tc.avgStreak} días seguidos</strong> (máxima activa: <strong>${tc.maxStreak} días</strong>).`}</p>
        ${buildMetricQuickFacts([
          { label: isEn ? "Avg streak" : "Racha media", value: `${tc.avgStreak}d` },
          { label: isEn ? "Top active" : "Mayor activa", value: topHabit ? `${topHabit.icon} ${topHabit.streak}d` : "—" },
          { label: isEn ? "Active habits" : "Hábitos", value: `${tc.habits.length}` }
        ])}
        <div class="metric-diag-callout">
          <div class="callout-icon">${isSolid ? "🔥" : (isActive ? "🛡️" : "⚡")}</div>
          <div>
            <strong>${isSolid ? (isEn ? "Strong daily momentum" : "Inercia diaria consolidada") : (isActive ? (isEn ? "Keep yesterday's chains alive" : "Cadenas en construcción") : (isEn ? "Time to spark day 1" : "Listo para empezar racha"))}</strong>
            <p>${isEn
              ? "Unchecked habits today do not break yesterday's streak until midnight, so completing one quick check preserves continuity."
              : "Si aún no has marcado hoy, tu racha de ayer sigue protegida hasta el cierre del día."}</p>
          </div>
        </div>
      `,
      formulaCode: tm("trackerConsistency.formula", "Racha_Media = Σ Racha_Actual(Hábito_i) / Total_Hábitos"),
      formulaParams: isEn
        ? `• With your data: sum of active streaks across ${tc.habits.length} habits ÷ ${Math.max(1, tc.habits.length)} = ${tc.avgStreak} days\n• Counts consecutive days across month boundaries`
        : `• Con tus datos: suma de rachas actuales entre ${tc.habits.length} hábitos ÷ ${Math.max(1, tc.habits.length)} = ${tc.avgStreak} días\n• Continúa entre cambios de mes sin reiniciarse el día 1`,
      historyHtml: trackerHistoryDots,
      breakdownHtml: habitTableHtml,
      tips: [
        { title: isEn ? "Never miss twice" : "Nunca falles 2 días seguidos", desc: isEn ? "Missing once is normal life; completing a 2-minute version the next day stops a lapse from resetting your routine." : "Fallar un día aislado no rompe tu progreso; hacer una versión de 2 minutos al día siguiente evita abandonar el hábito." },
        { title: isEn ? "Anchor to existing habits" : "Usa tu hábito fuerte como ancla", desc: topHabit ? (isEn ? `Trigger weaker habits right after "${topHabit.name}" (${topHabit.streak}d streak).` : `Engancha tu hábito más flojo justo después de "${topHabit.name}" (${topHabit.streak}d seguidos).`) : (isEn ? "Pair new habits right after breakfast or brushing teeth." : "Asocia cada hábito nuevo a una acción fija del día.") }
      ]
    };
  }

  if (normalizedId === "tracker-velocity") {
    const tv = tp.rhythm;
    const isOpt = tv.ratio >= 80;
    const isOk = tv.ratio >= 55;
    const diff = tv.targetWeekly - tv.weekChecks;
    return {
      title: tm("trackerVelocity.title", "Ritmo Semanal de Hábitos"),
      eyebrow: tm("trackerVelocity.eyebrow", "TRACKER · ÚLTIMOS 7 DÍAS"),
      icon: "⚡",
      value: tv.weekChecks,
      unit: isEn ? "checks / 7d" : "checks / 7d",
      statusText: isOpt ? tm("trackerVelocity.statusOptimal", "Ritmo Impecable") : (isOk ? tm("trackerVelocity.statusSustainable", "Ritmo Adecuado") : tm("trackerVelocity.statusLagging", "Por Debajo de Meta")),
      statusClass: isOpt ? "badge-green" : (isOk ? "badge-cyan" : "badge-amber"),
      benchmarkText: isEn ? `Target: ${tv.targetWeekly}/wk (${tv.ratio}%)` : `Objetivo: ${tv.targetWeekly}/sem (${tv.ratio}%)`,
      diagnosis: `
        <p class="metric-diag-lead">${isEn
          ? `Over the last 7 days you logged <strong>${tv.weekChecks} checks</strong> out of your weekly proportional target of <strong>${tv.targetWeekly} checks</strong> (${tv.ratio}%).`
          : `En los últimos 7 días completaste <strong>${tv.weekChecks} checks</strong> frente a un objetivo semanal proporcional de <strong>${tv.targetWeekly} checks</strong> (${tv.ratio}%).`}</p>
        ${buildMetricQuickFacts([
          { label: isEn ? "Last 7 days" : "Últimos 7 días", value: `${tv.weekChecks}` },
          { label: isEn ? "Weekly target" : "Meta semanal", value: `${tv.targetWeekly}` },
          { label: isEn ? "Difference" : "Diferencia", value: diff <= 0 ? `+${Math.abs(diff)}` : `-${diff}` }
        ])}
        <div class="metric-diag-callout">
          <div class="callout-icon">${isOpt ? "🚀" : (isOk ? "📈" : "🎯")}</div>
          <div>
            <strong>${isOpt ? (isEn ? "On or ahead of weekly pace" : "Cumpliendo tu ritmo semanal") : (isEn ? `${diff} checks short of weekly target` : `Te faltan ${diff} checks para la meta semanal`)}</strong>
            <p>${isOpt
              ? (isEn ? "Your weekly habit load fits comfortably within your current schedule." : "Tu carga semanal de hábitos encaja bien con tu rutina actual.")
              : (isEn ? "If any habit is slipping every week, lower its monthly goal in the Tracker instead of forcing unrealistic targets." : "Si algún hábito queda siempre atrás, ajusta su meta mensual en el Tracker a una cifra realista.")}</p>
          </div>
        </div>
      `,
      formulaCode: tm("trackerVelocity.formula", "Ritmo_7d = Σ Checks(últimos 7 días) / Σ Meta_Semanal(Hábito_i) × 100"),
      formulaParams: isEn
        ? `• With your data: ${tv.weekChecks} ÷ ${Math.max(1, tv.targetWeekly)} × 100 = ${tv.ratio}%\n• Weekly target scales automatically from each habit's monthly goal`
        : `• Con tus datos: ${tv.weekChecks} ÷ ${Math.max(1, tv.targetWeekly)} × 100 = ${tv.ratio}%\n• La meta semanal se ajusta automáticamente según el objetivo mensual de cada hábito`,
      historyHtml: trackerHistoryDots,
      breakdownHtml: habitTableHtml,
      tips: [
        { title: isEn ? "Recalibrate monthly goals" : "Calibra objetivos irreales", desc: isEn ? "Click the goal column in the Tracker matrix for any habit that feels overwhelming." : "Edita el objetivo mensual directamente en la tabla del Tracker si algún hábito es demasiado exigente." },
        { title: isEn ? "Weekend mini-goal" : "Versión ligera de fin de semana", desc: isEn ? "Keep weekends realistic: check off shorter versions instead of skipping completely." : "En días ocupados haz una versión reducida para no perder la cadencia semanal." }
      ]
    };
  }

  if (normalizedId === "tracker-balance") {
    const tb = tp.balance;
    const isBalanced = tb.score >= 75;
    const habits = tb.habits || [];
    const sorted = [...habits].sort((a, b) => b.totalChecks - a.totalChecks);
    const topH = sorted[0];
    const lowH = sorted.length > 1 ? sorted[sorted.length - 1] : null;
    return {
      title: tm("trackerBalance.title", "Balance y Salud de Rutinas"),
      eyebrow: tm("trackerBalance.eyebrow", "TRACKER · EQUILIBRIO"),
      icon: "⚖️",
      value: tb.score,
      unit: "/ 100",
      statusText: isBalanced ? tm("trackerBalance.statusOptimal", "Reparto Equilibrado") : tm("trackerBalance.statusModerate", "Reparto Desigual"),
      statusClass: isBalanced ? "badge-green" : (tb.score >= 50 ? "badge-cyan" : "badge-amber"),
      benchmarkText: `${tb.totalChecks} checks · ${tb.activeHabitsCount} ${isEn ? "habits" : "hábitos"}`,
      diagnosis: `
        <p class="metric-diag-lead">${isEn
          ? `Your checks this month score <strong>${tb.score}/100</strong> for evenness across your ${tb.activeHabitsCount} habits (${tb.totalChecks} total checks).`
          : `Tus marcas de este mes tienen un equilibrio de <strong>${tb.score}/100</strong> entre tus ${tb.activeHabitsCount} hábitos (${tb.totalChecks} checks totales).`}</p>
        ${buildMetricQuickFacts([
          { label: isEn ? "Most logged" : "Más cumplido", value: topH ? `${topH.icon} ${topH.totalChecks}d` : "—" },
          { label: isEn ? "Least logged" : "Más rezagado", value: lowH ? `${lowH.icon} ${lowH.totalChecks}d` : "—" },
          { label: isEn ? "Harmony" : "Equilibrio", value: `${tb.score}/100` }
        ])}
        <div class="metric-diag-callout">
          <div class="callout-icon">${isBalanced ? "✨" : "🔍"}</div>
          <div>
            <strong>${isBalanced ? (isEn ? "No single habit is stealing all attention" : "Todas tus áreas avanzan en paralelo") : (lowH ? (isEn ? `"${lowH.name}" is lagging behind "${topH.name}"` : `"${lowH.name}" se está quedando atrás frente a "${topH.name}"`) : (isEn ? "Log habits to measure balance" : "Empieza a marcar hábitos para medir equilibrio"))}</strong>
            <p>${isEn
              ? "A high score means your physical, study, and personal habits are growing together rather than concentrating in just one routine."
              : "Una puntuación alta indica que cuidas todas tus áreas sin centrarte solo en 1 hábito fácil."}</p>
          </div>
        </div>
      `,
      formulaCode: tm("trackerBalance.formula", "Balance = 100 - Σ |%Peso(Hábito_i) - (100 / N)| / 2"),
      formulaParams: isEn
        ? `• With ${tb.activeHabitsCount} habits, ideal even share = ${tb.activeHabitsCount ? Math.round(100 / tb.activeHabitsCount) : 0}% each\n• Score drops when 1-2 habits take all checks while others stay near 0`
        : `• Con ${tb.activeHabitsCount} hábitos, el reparto uniforme ideal es ~${tb.activeHabitsCount ? Math.round(100 / tb.activeHabitsCount) : 0}% por hábito\n• Baja si marcas siempre los mismos y dejas otros a 0`,
      historyHtml: trackerHistoryDots,
      breakdownHtml: habitTableHtml,
      tips: [
        lowH && topH && lowH.id !== topH.id
          ? { title: isEn ? `Boost "${lowH.name}"` : `Refuerza "${lowH.name}"`, desc: isEn ? `Currently ${lowH.totalChecks} checks vs ${topH.totalChecks} for "${topH.name}". Schedule it at an easier time.` : `Lleva ${lowH.totalChecks} marcas frente a ${topH.totalChecks} de "${topH.name}". Muévelo a un momento con menos pereza.` }
          : { title: isEn ? "Keep 3–5 core habits" : "Mantén 3–5 hábitos clave", desc: isEn ? "Fewer, higher-value habits produce much steadier progress than a crowded tracker." : "Es mejor consolidar 3–5 hábitos esenciales que saturar la tabla con 10." }
      ]
    };
  }

  // tracker-radar
  const tr = tp.radar;
  const topHabit = tr.topAtRisk ? tr.topAtRisk.name : (isEn ? "None" : "Ninguno");
  return {
    title: tm("trackerRadar.title", "Radar de Hábitos en Riesgo"),
    eyebrow: tm("trackerRadar.eyebrow", "TRACKER · ALERTA TEMPRANA"),
    icon: "🛡️",
    value: tr.neglectedCount,
    unit: isEn ? (tr.neglectedCount === 1 ? "at risk" : "at risk") : (tr.neglectedCount === 1 ? "en riesgo" : "en riesgo"),
    statusText: tr.neglectedCount === 0 ? tm("trackerRadar.statusLow", "Todos los Hábitos Fuertes") : tm("trackerRadar.statusHigh", "Atención Necesaria"),
    statusClass: tr.neglectedCount === 0 ? "badge-green" : (tr.neglectedCount === 1 ? "badge-amber" : "badge-red"),
    benchmarkText: isEn ? `Priority: ${topHabit}` : `Prioritario: ${topHabit}`,
    diagnosis: `
      <p class="metric-diag-lead">${tr.neglectedCount > 0
        ? (isEn
            ? `<strong>${tr.neglectedCount} ${tr.neglectedCount === 1 ? "habit needs" : "habits need"} attention</strong> (pace adherence under 45% for elapsed days this month or 3+ days inactive).`
            : `<strong>${tr.neglectedCount} ${tr.neglectedCount === 1 ? "hábito requiere" : "hábitos requieren"} atención</strong> (ritmo mensual < 45% para los días transcurridos o ≥ 3 días sin marcar).`)
        : (isEn
            ? "All active habits are keeping up with your monthly pace — zero abandonment risk detected."
            : "Todos tus hábitos van al ritmo esperado del mes — sin riesgo de abandono detectado.")}</p>
      <div class="metric-diag-callout">
        <div class="callout-icon">${tr.neglectedCount === 0 ? "✅" : "⚠️"}</div>
        <div>
          <strong>${tr.topAtRisk ? (isEn ? `First to rescue: ${tr.topAtRisk.icon} ${tr.topAtRisk.name}` : `Prioridad nº 1: ${tr.topAtRisk.icon} ${tr.topAtRisk.name}`) : (isEn ? "Everything on track" : "Todo al día")}</strong>
          <p>${tr.topAtRisk
            ? (isEn ? `Pace: ${tr.topAtRisk.adherence}% (${tr.topAtRisk.totalChecks}/${tr.topAtRisk.expectedSoFar} expected by today).` : `Ritmo actual: ${tr.topAtRisk.adherence}% (${tr.topAtRisk.totalChecks}/${tr.topAtRisk.expectedSoFar} esperados hasta hoy).`)
            : (isEn ? "Keep your daily triggers visible and avoid adding too many new habits at once." : "Mantén los recordatorios visibles sin sobrecargar tu lista.")}</p>
        </div>
      </div>
    `,
    formulaCode: tm("trackerRadar.formula", "En Riesgo = [Ritmo_Proporcional < 45%] ∨ [Sin racha y ≥ 3 días inactivo]"),
    formulaParams: isEn
      ? "• Pace adherence compares your checks so far against your goal proportional to today's date\n• Avoids false alarms during the first days of a new month"
      : "• Compara tus marcas con el objetivo proporcional a los días que ya han pasado del mes\n• Evita falsas alarmas al principio de mes",
    historyHtml: trackerHistoryDots,
    breakdownHtml: habitTableHtml,
    tips: tr.atRiskHabits.length ? [
      { title: isEn ? `Restart "${tr.atRiskHabits[0].name}" today` : `Reactiva "${tr.atRiskHabits[0].name}" hoy`, desc: isEn ? "Do a tiny 2-minute version right now so the streak returns to 1 day." : "Haz hoy una versión mínima de 2 minutos para romper la inactividad." },
      { title: isEn ? "Lower the monthly goal" : "Baja el objetivo mensual", desc: isEn ? "Adjust its goal to a sustainable number of days instead of keeping a target you routinely miss." : "Reduce los días objetivo en la tabla si ese hábito es demasiado exigente ahora mismo." }
    ] : [
      { title: isEn ? "Protect current rhythm" : "Protege tu ritmo actual", desc: isEn ? "Review weekly in Profile > Insights to catch slippage before a streak breaks." : "Echa un vistazo semanal aquí para detectar bajones antes de perder la racha." }
    ]
  };
}

function openMetricDetails(metricId, options = {}) {
  const modal = document.getElementById("metricDetailsModal");
  const titleEl = document.getElementById("metricDetailsTitle");
  const contentEl = document.getElementById("metricDetailsContent");
  if (!modal || !titleEl || !contentEl) return;

  currentActiveMetricId = metricId || "consistency";
  if (options.preferredTab) currentMetricModalTab = options.preferredTab;

  const isEn = App.I18n?.getCurrentLanguage?.() === "en";
  let stats = App.State.latestStats;
  if (!stats) {
    const ctx = getActiveStatsContext();
    const keys = getStatsRangeKeys();
    const totalsBySubject = Object.fromEntries((App.State.subjects || []).map(s => [s.name, 0]));
    const totalsByTrack = Object.fromEntries((App.State.EXTRA_TRACKS || []).map(t => [t.key, 0]));
    stats = {
      keys,
      rangeStart: keys[0] || null,
      rangeEnd: keys[keys.length - 1] || null,
      activeSubjects: ctx.activeSubjects || [],
      activeTracks: ctx.activeTracks || [],
      totalsBySubject,
      totalsByTrack,
      totalHours: 0,
      totalStudy: 0,
      totalTracks: 0,
      weightedLoad: 0,
      elapsedDays: Math.max(1, keys.length),
      activeDays: 0,
      inactiveDays: Math.max(1, keys.length),
      best: { key: null, total: 0 },
      currentStreak: 0,
      ratedDays: 0,
      averageRating: 0,
      topSubject: null,
      topTrack: null,
      isHobbyMode: ctx.isVacation || (ctx.currentPeriod && (ctx.activeSubjects || []).length === 0)
    };
  }

  const { currentPeriod, isVacation } = getActiveStatsContext();
  const isHobbyMode = Boolean(stats.isHobbyMode || isVacation || (currentPeriod && (stats.activeSubjects || []).length === 0));
  const dailyGoal = Number(App.State.state?.settings?.dailyGoal) || 0;

  // Normalize metric alias
  let normalizedId = metricId;
  if (metricId === "streak") normalizedId = "consistency";
  else if (metricId === "rhythm" || metricId === "weekly-bars") normalizedId = "velocity";
  else if (metricId === "diversification") normalizedId = "balance";
  else if (metricId === "subjectRisk" || metricId === "neglected" || metricId === "health" || metricId === "priorities") normalizedId = "radar";

  // Data packages
  const streakMetrics = calculateStreakMetrics(stats.keys, stats.rangeEnd || App.Utils.getTodayDateKey(), isHobbyMode);
  const velocity = calculateStudyVelocity(stats.keys, stats.activeSubjects, currentPeriod, stats.rangeEnd);
  const lifeBalance = calculateLifeBalance(stats.totalStudy, stats.totalsByTrack, stats.totalHours);
  const radar = calculateSubjectRadar(stats.activeSubjects, stats.totalsBySubject, stats.keys, stats.rangeEnd);
  const trackerPractical = calculateTrackerPracticalMetrics(App.State.state);

  const tm = (key, fallback) => App.I18n?.t ? App.I18n.t(`stats.metrics.${key}`, fallback) : fallback;
  const fmt = (h) => App.Utils.formatTime(h);
  const fmtNum = (n) => App.Utils.formatNumber(n);

  let metricConfig = null;

  // 1. Consistency / Streak
  if (normalizedId === "consistency") {
    const cData = streakMetrics;
    const isOptimal = cData.currentStreak >= 7;
    const isGood = cData.currentStreak >= 1;
    const statusText = isOptimal ? tm("consistency.statusOptimal", "Racha Activa Excelente") : (isGood ? tm("consistency.statusGood", "En Progreso") : tm("consistency.statusBroken", "Racha Reiniciada"));
    const statusClass = isOptimal ? "badge-green" : (isGood ? "badge-amber" : "badge-red");

    const historyDotsHtml = buildRecentDayDots(
      cData.history14d,
      day => (day.met ? "dot-met" : "dot-missed"),
      day => `${day.dateKey}: ${fmt(day.total)} (${day.met ? (isEn ? "Met" : "Cumplido") : (isEn ? "Below threshold" : "Bajo umbral")})`
    );

    const recentDaysBreakdownHtml = `
      <div class="metric-breakdown-table">
        <div class="breakdown-header">
          <span>${isEn ? "Date" : "Fecha"}</span>
          <span>${isEn ? "Time" : "Tiempo"}</span>
          <span>${isEn ? "Target" : "Umbral"}</span>
          <span>${isEn ? "Status" : "Estado"}</span>
        </div>
        ${cData.history14d.slice(-7).reverse().map(d => `
          <div class="breakdown-row">
            <span><strong>${d.dateKey}</strong> ${d.isToday ? `(${isEn ? "Today" : "Hoy"})` : ""}</span>
            <span>${fmt(d.total)}</span>
            <span>${fmt(d.threshold)}</span>
            <span class="${d.met ? "text-green" : "text-red"} font-bold">${d.met ? (isEn ? "✓ Met" : "✓ Cumplido") : (isEn ? "✗ Below" : "✗ Bajo")}</span>
          </div>
        `).join("")}
      </div>
    `;

    metricConfig = {
      title: tm("consistency.title", "Consistencia y Racha Real"),
      eyebrow: tm("consistency.eyebrow", "DISCIPLINA DIARIA"),
      icon: "🔥",
      value: cData.currentStreak,
      unit: isEn ? (cData.currentStreak === 1 ? "day" : "days") : (cData.currentStreak === 1 ? "día" : "días"),
      statusText,
      statusClass,
      benchmarkText: isEn ? `Record: ${cData.recordStreak}d (${cData.streakRatio}%)` : `Récord: ${cData.recordStreak}d (${cData.streakRatio}%)`,
      diagnosis: `
        <p class="metric-diag-lead">${isEn
          ? `Your streak counts consecutive days with at least <strong>${fmt(cData.threshold)}</strong> logged. Today stays protected while in progress if yesterday met the goal.`
          : `Tu racha cuenta los días seguidos alcanzando al menos <strong>${fmt(cData.threshold)}</strong>. Si ayer cumpliste, la jornada de hoy no la rompe mientras esté en curso.`}</p>
        ${buildMetricQuickFacts([
          { label: isEn ? "Current streak" : "Racha actual", value: `${cData.currentStreak}d` },
          { label: isEn ? "All-time record" : "Récord", value: `${cData.recordStreak}d` },
          { label: isEn ? "Daily minimum" : "Mínimo diario", value: fmt(cData.threshold) }
        ])}
        <div class="metric-diag-callout">
          <div class="callout-icon">${cData.todayMet ? "🎉" : (cData.currentStreak > 0 ? "🛡️" : "⚡")}</div>
          <div>
            <strong>${cData.todayMet ? (isEn ? "Today's threshold reached" : "Objetivo mínimo de hoy cumplido") : (cData.currentStreak > 0 ? (isEn ? "Streak safe while today is open" : "Racha protegida durante el día de hoy") : (isEn ? "No active streak right now" : "Sin racha activa ahora mismo"))}</strong>
            <p>${cData.todayMet
              ? (isEn ? `Logged enough today to keep your ${cData.currentStreak}-day run going.` : `Ya superaste el mínimo hoy para consolidar ${cData.currentStreak} días seguidos.`)
              : (cData.currentStreak > 0
                  ? (isEn ? `Yesterday met ${fmt(cData.threshold)}, so logging ${fmt(cData.threshold)} today extends it to ${cData.currentStreak + 1} days.` : `Ayer cumpliste ${fmt(cData.threshold)}; si llegas hoy también, subirás a ${cData.currentStreak + 1} días.`)
                  : (isEn ? `Log ${fmt(cData.threshold)} today to start a fresh streak.` : `Registra ${fmt(cData.threshold)} hoy para arrancar una nueva racha.`))}</p>
          </div>
        </div>
      `,
      formulaCode: isEn
        ? `Consecutive days where Daily Hours >= ${fmt(cData.threshold)}`
        : `Días consecutivos con Horas Diarias >= ${fmt(cData.threshold)}`,
      formulaParams: isEn
        ? `• Threshold used: ${fmt(cData.threshold)} (${dailyGoal > 0 ? "from your Daily Goal" : (isHobbyMode ? "0.1h hobby default" : "0.5h study default")})\n• Progress vs personal record: ${cData.currentStreak}/${Math.max(1, cData.recordStreak)} days (${cData.streakRatio}%)`
        : `• Umbral aplicado: ${fmt(cData.threshold)} (${dailyGoal > 0 ? "tu Meta Diaria" : (isHobbyMode ? "mínimo 6 min en hobbies" : "mínimo 30 min estudio")})\n• Frente a tu récord: ${cData.currentStreak} de ${cData.recordStreak} días (${cData.streakRatio}%)`,
      historyHtml: historyDotsHtml,
      breakdownHtml: recentDaysBreakdownHtml,
      tips: [
        { title: isEn ? "Use a minimum rescue floor" : "Aplica el 'día mínimo'", desc: isEn ? `On busy days, hit just ${fmt(cData.threshold)} to keep momentum instead of skipping completely.` : `En días complicados, asegura al menos ${fmt(cData.threshold)} para no cortar el hábito.` },
        { title: isEn ? "Adjust threshold if needed" : "Revisa si el mínimo encaja", desc: isEn ? "You can change Daily Goal in Settings if the streak bar feels too strict or too easy." : "Puedes ajustar tu Meta Diaria en Ajustes si el umbral diario te resulta demasiado alto o bajo." }
      ]
    };
  }

  // 2. Study Velocity & Pace
  else if (normalizedId === "velocity") {
    const v = velocity;
    const statusMap = {
      optimal: { label: tm("velocity.statusOptimal", "Ritmo Óptimo"), class: "badge-green" },
      sustainable: { label: tm("velocity.statusSustainable", "Ritmo Sostenible"), class: "badge-cyan" },
      lagging: { label: tm("velocity.statusLagging", "Ritmo Rezagado"), class: "badge-amber" },
      critical: { label: tm("velocity.statusCritical", "Déficit Crítico"), class: "badge-red" }
    };
    const st = statusMap[v.status] || statusMap.optimal;
    const dailyNeededDelta = Math.max(0, Math.round(((v.targetPace - v.velocityReal) / 7) * 100) / 100);

    const examsBreakdownHtml = v.upcomingExams.length ? `
      <div class="metric-breakdown-table">
        <div class="breakdown-header">
          <span>${isEn ? "Subject" : "Asignatura"}</span>
          <span>${isEn ? "Next Exam" : "Próximo Examen"}</span>
          <span>${isEn ? "Remaining" : "Faltante"}</span>
          <span>${isEn ? "Needed" : "Ritmo"}</span>
        </div>
        ${v.upcomingExams.map(ex => `
          <div class="breakdown-row">
            <span><strong>${App.Utils.escapeHtml(ex.subject)}</strong></span>
            <span>${App.Utils.escapeHtml(ex.examText)} (${ex.daysUntil}d)</span>
            <span>${fmt(ex.remainingHours)}</span>
            <span class="font-bold">${ex.weeklyPace} h/sem</span>
          </div>
        `).join("")}
      </div>
    ` : `<div class="empty-state">${isEn ? "No upcoming exams linked. Target pace comes directly from your daily/subject goals." : "Sin exámenes cercanos en calendario. El ritmo objetivo sale de tu meta diaria y objetivos por materia."}</div>`;

    const velocityDotsHtml = buildRecentDayDots(
      streakMetrics.history14d,
      d => (d.total >= (v.targetPace / 7) ? "dot-met" : (d.total > 0 ? "dot-amber" : "dot-missed")),
      d => `${d.dateKey}: ${fmt(d.total)}`
    );

    metricConfig = {
      title: tm("velocity.title", "Ritmo y Proyección hacia Objetivos"),
      eyebrow: tm("velocity.eyebrow", "VELOCIDAD ÚLTIMOS 7 DÍAS"),
      icon: "⚡",
      value: v.velocityReal,
      unit: isEn ? "h / 7d" : "h / 7d",
      statusText: st.label,
      statusClass: st.class,
      benchmarkText: `${isEn ? "Target" : "Objetivo"}: ${v.targetPace} h/sem (${v.paceRatio}%)`,
      diagnosis: `
        <p class="metric-diag-lead">${isEn
          ? `You studied <strong>${fmt(v.velocityReal)}</strong> in the last 7 days against a weekly target of <strong>${fmt(v.targetPace)}</strong> (${v.paceRatio}% of target).`
          : `Has estudiado <strong>${fmt(v.velocityReal)}</strong> en los últimos 7 días frente a un objetivo semanal de <strong>${fmt(v.targetPace)}</strong> (${v.paceRatio}%).`}</p>
        ${buildMetricQuickFacts([
          { label: isEn ? "Last 7 days" : "Últimos 7 días", value: fmt(v.velocityReal) },
          { label: isEn ? "Weekly target" : "Meta semanal", value: fmt(v.targetPace) },
          { label: isEn ? "Period projection" : "Proyección ciclo", value: fmt(v.projectedHours) }
        ])}
        <div class="metric-diag-callout">
          <div class="callout-icon">${v.paceRatio >= 100 ? "🚀" : (v.paceRatio >= 75 ? "📈" : "⚠️")}</div>
          <div>
            <strong>${v.paceRatio >= 100 ? (isEn ? "Pace ahead of target" : "Ritmo por encima de la meta") : (isEn ? `Need +${fmt(dailyNeededDelta)}/day to match target` : `Falta +${fmt(dailyNeededDelta)}/día para igualar meta`)}</strong>
            <p>${isEn
              ? `At this pace (${fmt(v.velocityReal / 7)}/day), you would finish the remaining ${v.daysRemaining} days with ${fmt(v.projectedHours)} total.`
              : `A este ritmo (${fmt(v.velocityReal / 7)}/día), en los ${v.daysRemaining} días restantes acumularías unas ${fmt(v.projectedHours)} totales.`}</p>
          </div>
        </div>
      `,
      formulaCode: isEn
        ? "Last 7d Study Hours ÷ Target Weekly Pace × 100\nProjection = Current Total + (7d Pace ÷ 7) × Days Left"
        : "Horas Estudio últimos 7d ÷ Ritmo Semanal Objetivo × 100\nProyección = Total Actual + (Ritmo 7d ÷ 7) × Días Restantes",
      formulaParams: isEn
        ? `• With your data: ${v.velocityReal}h ÷ ${v.targetPace}h × 100 = ${v.paceRatio}%\n• Target uses max(Daily Goal × 7, upcoming exam/goal pace)`
        : `• Con tus datos: ${v.velocityReal}h ÷ ${v.targetPace}h × 100 = ${v.paceRatio}%\n• La meta semanal usa max(Meta Diaria × 7, ritmo necesario para objetivos/exámenes)`,
      historyHtml: velocityDotsHtml,
      breakdownHtml: examsBreakdownHtml,
      tips: [
        v.paceRatio < 85
          ? { title: isEn ? `Add ${fmt(dailyNeededDelta)}/day this week` : `Suma ${fmt(dailyNeededDelta)} al día`, desc: isEn ? "Closing the weekly gap gradually avoids marathon cramming before deadlines." : "Repartir ese pequeño extra esta semana evita atracones antes de las fechas límite." }
          : { title: isEn ? "Sustain steady blocks" : "Protege tu cadencia actual", desc: isEn ? "Your recent 7-day pace meets or exceeds plan — focus on quality and rest." : "Tu ritmo actual cumple el plan; prioriza mantener bloques enfocados sin recortar descanso." },
        v.upcomingExams.length
          ? { title: isEn ? `Prioritize ${v.upcomingExams[0].subject}` : `Prioriza ${v.upcomingExams[0].subject}`, desc: isEn ? `Closest exam in ${v.upcomingExams[0].daysUntil} days (${v.upcomingExams[0].remainingHours}h remaining).` : `Tienes su examen en ${v.upcomingExams[0].daysUntil} días (${fmt(v.upcomingExams[0].remainingHours)} pendientes).` }
          : { title: isEn ? "Set exam events or subject targets" : "Marca exámenes o metas por materia", desc: isEn ? "Adding exam dates or subject hour targets makes weekly pace forecasts much sharper." : "Añadir fechas de examen u objetivos por asignatura afina automáticamente esta previsión." }
      ]
    };
  }

  // 3. Life Balance (LBI) & Study/Hobby Focus
  else if (normalizedId === "balance" || normalizedId === "studyFocus" || normalizedId === "hobbyFocus") {
    const lb = lifeBalance;
    const statusMap = {
      optimal: { label: tm("balance.statusOptimal", "Equilibrio Óptimo (Zona Dorada)"), class: "badge-green" },
      burnout_risk: { label: tm("balance.statusBurnout", "Exceso de Carga (Sin Recarga)"), class: "badge-red" },
      burnout: { label: tm("balance.statusBurnout", "Exceso de Carga (Sin Recarga)"), class: "badge-red" },
      low_activation: { label: tm("balance.statusLow", "Predominio de Hobbies"), class: "badge-amber" },
      low: { label: tm("balance.statusLow", "Predominio de Hobbies"), class: "badge-amber" },
      moderate: { label: tm("balance.statusModerate", "Foco con Descanso"), class: "badge-cyan" },
      empty: { label: isEn ? "No hours logged yet" : "Sin registros suficientes", class: "badge-amber" }
    };
    const st = statusMap[lb.status] || statusMap.moderate;
    const isBurnout = lb.status === "burnout_risk" || lb.status === "burnout";
    const isLow = lb.status === "low_activation" || lb.status === "low";
    const subPlural = App.State.state?.settings?.subjectsLabelPlural || (isEn ? "Study" : "Estudio");
    const hobPlural = App.State.state?.settings?.hobbiesLabelPlural || (isEn ? "Hobbies" : "Hobbies");

    const tracksRows = (stats.activeTracks || []).map(tr => {
      const h = stats.totalsByTrack?.[tr.key] || 0;
      const pct = stats.totalHours > 0 ? Math.round((h / stats.totalHours) * 1000) / 10 : 0;
      const activeD = App.Tracker?.countActiveTrackDays ? App.Tracker.countActiveTrackDays(stats.keys, tr.key) : 0;
      return `
        <div class="breakdown-row">
          <span class="breakdown-row-name"><span class="breakdown-dot" style="background:${App.Utils.escapeHtml(tr.color)}"></span>${App.Utils.escapeHtml(tr.label)}</span>
          <span>${fmt(h)}</span>
          <span>${activeD} ${isEn ? "days" : "días"}</span>
          <span><strong>${pct}%</strong></span>
        </div>
      `;
    }).join("");

    const tracksBreakdownHtml = `
      <div class="metric-breakdown-table">
        <div class="breakdown-header">
          <span>${isEn ? "Category" : "Bloque"}</span>
          <span>${isEn ? "Time" : "Tiempo"}</span>
          <span>${isEn ? "Share" : "Peso"}</span>
          <span>${isEn ? "Reference" : "Referencia"}</span>
        </div>
        <div class="breakdown-row">
          <span class="breakdown-row-name">📚 ${App.Utils.escapeHtml(subPlural)}</span>
          <span>${fmt(lb.studyHours)}</span>
          <span><strong>${lb.studyPct}%</strong></span>
          <span>~70%</span>
        </div>
        <div class="breakdown-row">
          <span class="breakdown-row-name">🏃 ${App.Utils.escapeHtml(hobPlural)}</span>
          <span>${fmt(lb.rechargeHours)}</span>
          <span><strong>${lb.rechargePct}%</strong></span>
          <span>~30%</span>
        </div>
        ${tracksRows ? `<div class="breakdown-header"><span>${App.Utils.escapeHtml(hobPlural)}</span><span>${isEn ? "Time" : "Tiempo"}</span><span>${isEn ? "Days" : "Días"}</span><span>%</span></div>${tracksRows}` : ""}
      </div>
    `;

    const balanceDotsHtml = buildRecentDayDots(
      streakMetrics.history14d,
      d => {
        const dayStudy = getStudyTotal(d.dateKey);
        const dayTrack = App.Tracker?.getTrackTotal?.(d.dateKey) || 0;
        const dayTot = dayStudy + dayTrack;
        if (dayTot <= 0) return "dot-missed";
        if (normalizedId === "hobbyFocus") return dayTrack > 0 ? "dot-met" : "dot-missed";
        const pct = (dayStudy / dayTot) * 100;
        return (pct >= 60 && pct <= 80) ? "dot-met" : (pct > 80 ? "dot-red" : "dot-cyan");
      },
      d => `${d.dateKey}: ${fmt(getStudyTotal(d.dateKey))} ${subPlural.toLowerCase()} · ${fmt(App.Tracker?.getTrackTotal?.(d.dateKey) || 0)} ${hobPlural.toLowerCase()}`
    );

    const isStudyCard = normalizedId === "studyFocus";
    const isHobbyCard = normalizedId === "hobbyFocus";
    let heroVal = lb.lbi;
    let heroUnit = "LBI / 100";
    let modalTitle = tm("balance.title", "Balance de Vida: Estudio vs Recarga");
    let modalEyebrow = tm("balance.eyebrow", "EQUILIBRIO ESTUDIO / RECARGA");
    let heroIcon = "⚖️";

    if (isStudyCard) {
      const topShare = isHobbyMode && stats.topSubject && stats.totalHours > 0
        ? Math.round((stats.topSubject.total / stats.totalHours) * 1000) / 10
        : lb.studyPct;
      heroVal = `${topShare}%`;
      heroUnit = isHobbyMode && stats.topSubject ? stats.topSubject.name : fmt(lb.studyHours);
      modalTitle = isHobbyMode ? (isEn ? "Primary Focus" : "Foco Principal") : (isEn ? "Study Focus Share" : "Foco en Estudio");
      modalEyebrow = isEn ? "TIME DISTRIBUTION" : "REPARTO DEL TIEMPO";
      heroIcon = "📚";
    } else if (isHobbyCard) {
      const secShare = isHobbyMode && stats.topTrack && stats.totalHours > 0
        ? Math.round((stats.topTrack.total / stats.totalHours) * 1000) / 10
        : lb.rechargePct;
      heroVal = `${secShare}%`;
      heroUnit = isHobbyMode && stats.topTrack ? stats.topTrack.label : fmt(lb.rechargeHours);
      modalTitle = isHobbyMode ? (isEn ? "Secondary Focus" : "Foco Secundario") : (isEn ? "Hobbies & Recharge Share" : "Foco en Hobbies");
      modalEyebrow = isEn ? "ACTIVE RECHARGE" : "DESCONEXIÓN Y OCIO";
      heroIcon = "🏃";
    }

    metricConfig = {
      title: modalTitle,
      eyebrow: modalEyebrow,
      icon: heroIcon,
      value: heroVal,
      unit: heroUnit,
      statusText: st.label,
      statusClass: st.class,
      benchmarkText: `${lb.studyPct}% / ${lb.rechargePct}% · LBI ${lb.lbi}/100`,
      diagnosis: `
        <p class="metric-diag-lead">${isEn
          ? `Of your <strong>${fmt(stats.totalHours)}</strong> logged, <strong>${lb.studyPct}%</strong> (${fmt(lb.studyHours)}) went to ${subPlural.toLowerCase()} and <strong>${lb.rechargePct}%</strong> (${fmt(lb.rechargeHours)}) to ${hobPlural.toLowerCase()}. The Life Balance Index (LBI) uses the 70/30 Golden Ratio as reference.`
          : `De tus <strong>${fmt(stats.totalHours)}</strong> registradas, el <strong>${lb.studyPct}%</strong> (${fmt(lb.studyHours)}) fue ${subPlural.toLowerCase()} y el <strong>${lb.rechargePct}%</strong> (${fmt(lb.rechargeHours)}) ${hobPlural.toLowerCase()}. El índice LBI toma como referencia el equilibrio 70/30.`}</p>
        ${buildMetricQuickFacts([
          { label: subPlural, value: `${fmt(lb.studyHours)} (${lb.studyPct}%)` },
          { label: hobPlural, value: `${fmt(lb.rechargeHours)} (${lb.rechargePct}%)` },
          { label: "LBI", value: `${lb.lbi}/100` }
        ])}
        <div class="metric-diag-callout">
          <div class="callout-icon">${lb.status === "optimal" ? "🌿" : (isBurnout ? "🔥" : "⚖️")}</div>
          <div>
            <strong>${st.label}</strong>
            <p>${lb.status === "optimal"
              ? (isEn ? "Great balance between focused study and personal recharge." : "Muy buen equilibrio entre bloques de estudio y tiempo de recarga.")
              : (isBurnout
                  ? (isEn ? "Almost all logged time is study with little tracked rest or hobbies. Adding recharge blocks prevents mental fatigue." : "Casi todo tu tiempo registrado es estudio sin apenas ocio o deporte registrado. Incluir pausas activas protege tu rendimiento.")
                  : (isLow
                      ? (isEn ? "Hobbies take up more than half of your logged time. Great if intentional/vacation; otherwise shift a block back to priority subjects." : "Los hobbies superan la mitad de tu tiempo total. Genial si estás en descanso; si estás en curso, refuerza tus bloques de estudio.")
                      : (isEn ? "Close to balanced. Keeping roughly 20–35% active leisure keeps weekly output sustainable." : "Estás cerca de la zona óptima (60–78% estudio / 22–40% recarga).")))}</p>
          </div>
        </div>
      `,
      formulaCode: isEn
        ? "LBI = max(0, min(100, round(100 - |%Study - 70| × 1.6)))\nGolden Ratio = 70% Study / 30% Active Recharge"
        : "LBI = max(0, min(100, round(100 - |%Estudio - 70| × 1.6)))\nProporción Áurea = 70% Estudio / 30% Recarga",
      formulaParams: isEn
        ? `• With your data: |${lb.studyPct}% - 70%| = ${Math.abs(lb.studyPct - 70)} pts deviation → LBI = ${lb.lbi}/100\n• Study Share = ${fmt(lb.studyHours)} ÷ ${fmt(stats.totalHours)} = ${lb.studyPct}%`
        : `• Con tus datos: |${lb.studyPct}% - 70%| = ${Math.abs(lb.studyPct - 70)} pts de desviación → LBI = ${lb.lbi}/100\n• Porcentaje = ${fmt(lb.studyHours)} ÷ ${fmt(stats.totalHours)} = ${lb.studyPct}%`,
      historyHtml: balanceDotsHtml,
      breakdownHtml: tracksBreakdownHtml,
      tips: isBurnout ? [
        { title: isEn ? "Log your recharge activities" : "Registra también tu tiempo de recarga", desc: isEn ? "If you already rest or train without logging it, tracking it gives a true picture of your work-rest ratio." : "Si haces deporte o descansas pero no lo registras, anótalo para medir tu equilibrio real." },
        { title: isEn ? "Schedule 30 min off-screen" : "Reserva 30–45 min de desconexión", desc: isEn ? "A short walk or hobby session after heavy study helps consolidate memory." : "Un paseo o sesión de hobby tras estudiar ayuda a fijar lo aprendido y evita el agotamiento." }
      ] : [
        { title: isEn ? "Keep hobbies visible in your week" : "Mantén bloques de recarga semanales", desc: isEn ? "Sustaining ~20–35% personal time keeps study quality high over long semesters." : "Reservar entre un 20% y un 35% para ocio/deporte sostiene el ritmo en periodos largos." },
        { title: isEn ? "Protect deep focus blocks" : "Cuida los bloques sin distracciones", desc: isEn ? "Pair hobby time with completely phone-free study blocks so both feel restorative." : "Separa claramente cuándo estudias y cuándo descansas para rendir mejor en ambos." }
      ]
    };
  }

  // 4. Radar (At-Risk Subjects)
  else if (normalizedId === "radar") {
    const rad = radar;
    const statusMap = {
      low: { label: tm("radar.statusLow", "Todas las Materias al Día"), class: "badge-green" },
      medium: { label: tm("radar.statusMedium", "Atención Preventiva Recomendada"), class: "badge-amber" },
      high: { label: tm("radar.statusHigh", "Alerta Crítica en Asignaturas"), class: "badge-red" }
    };
    const st = statusMap[rad.overallRiskLevel] || statusMap.low;
    const topName = rad.topRiskSubject ? rad.topRiskSubject.name : (isEn ? "None" : "Ninguna");

    const radarBreakdownHtml = rad.ranking.length ? `
      <div class="metric-breakdown-table">
        <div class="breakdown-header">
          <span>${isEn ? "Subject" : "Asignatura"}</span>
          <span>${isEn ? "Idle" : "Sin ver"}</span>
          <span>${isEn ? "Logged / Target" : "Llevas / Meta"}</span>
          <span>${isEn ? "Risk" : "Riesgo"}</span>
        </div>
        ${rad.ranking.map(item => `
          <div class="breakdown-row">
            <div>
              <strong>${App.Utils.escapeHtml(item.name)}</strong>
              <small style="display:block; color:var(--muted); font-size:0.75rem;">${App.Utils.escapeHtml(item.riskReason)}</small>
            </div>
            <span>${item.daysSinceLastStudy !== null ? `${item.daysSinceLastStudy}d` : "—"}</span>
            <span>${fmt(item.total)} / ${fmt(item.targetHours)}</span>
            <span class="${item.score >= 50 ? "text-red" : (item.score >= 30 ? "text-amber" : "text-green")} font-bold">${Math.round(item.score)}/100</span>
          </div>
        `).join("")}
      </div>
    ` : `<div class="empty-state">${isEn ? "No subjects configured in current period." : "No hay asignaturas configuradas en el periodo actual."}</div>`;

    const radarDotsHtml = buildRecentDayDots(
      streakMetrics.history14d,
      d => {
        const activeCount = (stats.activeSubjects || []).filter(s => (Number(App.State.state.days[d.dateKey]?.subjects?.[s.name]) || 0) > 0).length;
        return activeCount >= 2 ? "dot-met" : (activeCount === 1 ? "dot-cyan" : "dot-missed");
      },
      d => {
        const activeCount = (stats.activeSubjects || []).filter(s => (Number(App.State.state.days[d.dateKey]?.subjects?.[s.name]) || 0) > 0).length;
        return `${d.dateKey}: ${activeCount} ${isEn ? "subjects" : "asignaturas"}`;
      }
    );

    metricConfig = {
      title: tm("radar.title", "Radar Preventivo de Materias en Riesgo"),
      eyebrow: tm("radar.eyebrow", "PREVENCIÓN TEMPRANA"),
      icon: "🛡️",
      value: rad.neglectedCount,
      unit: isEn ? (rad.neglectedCount === 1 ? "alert" : "alerts") : (rad.neglectedCount === 1 ? "alerta" : "alertas"),
      statusText: st.label,
      statusClass: st.class,
      benchmarkText: isEn ? `Priority: ${topName}` : `Prioridad: ${topName}`,
      diagnosis: `
        <p class="metric-diag-lead">${rad.neglectedCount > 0
          ? (isEn
              ? `<strong>${rad.neglectedCount} ${rad.neglectedCount === 1 ? "subject needs" : "subjects need"} attention</strong> based on days idle, upcoming exams, overdue tasks, and hour deficit.`
              : `Hay <strong>${rad.neglectedCount} ${rad.neglectedCount === 1 ? "asignatura en alerta" : "asignaturas en alerta"}</strong> por días sin estudiar, cercanía de exámenes, tareas atrasadas o falta de horas.`)
          : (isEn
              ? "All subjects in this period are being touched regularly and have no high-risk bottlenecks."
              : "Todas las asignaturas del periodo llevan un seguimiento regular sin atrasos críticos.")}</p>
        <div class="metric-diag-callout">
          <div class="callout-icon">${rad.neglectedCount > 0 ? "⚠️" : "🛡️"}</div>
          <div>
            <strong>${rad.topRiskSubject ? (isEn ? `Highest risk: ${rad.topRiskSubject.name} (${Math.round(rad.topRiskSubject.score)}/100)` : `Mayor riesgo: ${rad.topRiskSubject.name} (${Math.round(rad.topRiskSubject.score)}/100)`) : (isEn ? "All subjects balanced" : "Todo bajo control")}</strong>
            <p>${rad.topRiskSubject
              ? `${App.Utils.escapeHtml(rad.topRiskSubject.riskReason)} · ${rad.topRiskSubject.daysSinceLastStudy !== null ? (isEn ? `${rad.topRiskSubject.daysSinceLastStudy} days since last session.` : `Hace ${rad.topRiskSubject.daysSinceLastStudy} días desde tu última sesión.`) : (isEn ? "No hours logged yet." : "Aún sin horas registradas.")}`
              : (isEn ? "Keep rotating across your courses every week." : "Sigue rotando materias cada semana para mantenerlas al día.")}</p>
          </div>
        </div>
      `,
      formulaCode: isEn
        ? "Risk = Urgency(35%) + Hours Deficit(25%) + Days Idle(20%) + Overdue Tasks(12%) + Difficulty(8%)"
        : "Riesgo = Urgencia examen(35%) + Déficit horas(25%) + Días sin ver(20%) + Tareas(12%) + Dificultad(8%)",
      formulaParams: isEn
        ? "• Triggers alert when score ≥ 40/100 or 5+ days pass without touching a subject"
        : "• Salta alerta cuando el riesgo supera 40/100 o pasan ≥ 5 días sin estudiar la materia",
      historyHtml: radarDotsHtml,
      breakdownHtml: radarBreakdownHtml,
      tips: rad.topRiskSubject ? [
        { title: isEn ? `25-min touch on ${rad.topRiskSubject.name}` : `Sesión corta hoy en ${rad.topRiskSubject.name}`, desc: isEn ? "Even 25 minutes resets the forgetting curve and clears startup friction." : "Dedicarle solo 25 minutos hoy rompe la inercia y reactiva la memoria." },
        { title: isEn ? "Rotate 2+ subjects/day" : "Alterna al menos 2 materias", desc: isEn ? "Check the 14-day dots: days with 2+ subjects prevent other courses from going cold." : "En los últimos 14 días, combinar 2 materias distintas al día evita olvidos." }
      ] : [
        { title: isEn ? "Keep weekly rotation" : "Mantén la rotación semanal", desc: isEn ? "Touching every subject at least once a week keeps scores in the green zone." : "Ver cada materia al menos 1–2 veces por semana las mantiene fuera de riesgo." }
      ]
    };
  }

  // 5. Tracker metrics
  else if (normalizedId.startsWith("tracker-")) {
    metricConfig = buildTrackerMetricConfig(normalizedId, trackerPractical, isEn, tm);
  }

  // 6. Calendar Daily Averages: avgPerDay & avgActiveDay
  else if (normalizedId === "avgPerDay" || normalizedId === "avgActiveDay") {
    const isActiveOnly = normalizedId === "avgActiveDay";
    const denom = isActiveOnly ? Math.max(1, stats.activeDays) : Math.max(1, stats.elapsedDays);
    const valHours = isActiveOnly ? (stats.activeDays > 0 ? stats.totalHours / stats.activeDays : 0) : (stats.totalHours / stats.elapsedDays);
    const avgOverall = stats.totalHours / Math.max(1, stats.elapsedDays);
    const avgActive = stats.activeDays > 0 ? stats.totalHours / stats.activeDays : 0;
    const activePct = Math.round((stats.activeDays / Math.max(1, stats.elapsedDays)) * 100);
    const goalPct = dailyGoal > 0 ? Math.round((valHours / dailyGoal) * 100) : null;

    let statusText = isEn ? "No Data" : "Sin registros";
    let statusClass = "badge-amber";
    if (stats.totalHours > 0) {
      if (goalPct !== null) {
        statusText = goalPct >= 90 ? (isEn ? "Meets Daily Goal" : "Cumple Meta Diaria") : (goalPct >= 65 ? (isEn ? "Near Goal" : "Cerca de Meta") : (isEn ? "Below Goal" : "Bajo Meta Diaria"));
        statusClass = goalPct >= 90 ? "badge-green" : (goalPct >= 65 ? "badge-cyan" : "badge-amber");
      } else {
        statusText = activePct >= 70 ? (isEn ? "Steady Rhythm" : "Ritmo Constante") : (activePct >= 40 ? (isEn ? "Moderate Pace" : "Ritmo Intermitente") : (isEn ? "Sporadic Activity" : "Actividad Esporádica"));
        statusClass = activePct >= 70 ? "badge-green" : (activePct >= 40 ? "badge-cyan" : "badge-amber");
      }
    }

    const weekdayRows = getWeekdayStats(stats.keys);
    const weekdayTableHtml = `
      <div class="metric-breakdown-table">
        <div class="breakdown-header">
          <span>${isEn ? "Weekday" : "Día"}</span>
          <span>${isEn ? "Active" : "Activos"}</span>
          <span>${isEn ? "Total" : "Total"}</span>
          <span>${isEn ? "Avg / day" : "Media / día"}</span>
        </div>
        ${weekdayRows.map(w => `
          <div class="breakdown-row">
            <span><strong>${App.Utils.escapeHtml(w.label)}</strong></span>
            <span>${w.activeCount}/${w.dayCount}</span>
            <span>${fmt(w.total)}</span>
            <span class="font-bold">${fmt(isActiveOnly ? w.avgActive : w.avg)}</span>
          </div>
        `).join("")}
      </div>
    `;

    const historyDotsHtml = buildRecentDayDots(
      streakMetrics.history14d,
      d => {
        const ref = dailyGoal > 0 ? dailyGoal : Math.max(0.5, avgActive);
        return d.total >= ref ? "dot-met" : (d.total > 0 ? "dot-cyan" : "dot-missed");
      },
      d => `${d.dateKey}: ${fmt(d.total)}`
    );

    metricConfig = {
      title: isActiveOnly ? (isEn ? "Active-Day Average" : "Media por Día Activo") : (isEn ? "Overall Daily Average" : "Media Diaria del Periodo"),
      eyebrow: isActiveOnly ? (isEn ? "INTENSITY WHEN YOU WORK" : "INTENSIDAD EN DÍAS ACTIVOS") : (isEn ? "CALENDAR AVERAGE" : "PROMEDIO GENERAL"),
      icon: isActiveOnly ? "⚡" : "📅",
      value: fmt(valHours),
      unit: isActiveOnly ? (isEn ? "/ active day" : "/ día activo") : (isEn ? "/ calendar day" : "/ día"),
      statusText,
      statusClass,
      benchmarkText: `${stats.activeDays}/${stats.elapsedDays} ${isEn ? "active days" : "días activos"} (${activePct}%)`,
      diagnosis: `
        <p class="metric-diag-lead">${isActiveOnly
          ? (isEn
              ? `On the <strong>${stats.activeDays} days</strong> where you logged at least 1 minute, you averaged <strong>${fmt(avgActive)}</strong> per day (vs <strong>${fmt(avgOverall)}</strong> spread across all ${stats.elapsedDays} calendar days).`
              : `En los <strong>${stats.activeDays} días</strong> en que registraste actividad, tu media real fue de <strong>${fmt(avgActive)}</strong> diarios (frente a <strong>${fmt(avgOverall)}</strong> si repartimos las ${fmt(stats.totalHours)} entre todos los ${stats.elapsedDays} días del rango).`)
          : (isEn
              ? `Across the <strong>${stats.elapsedDays} days</strong> evaluated, you logged <strong>${fmt(stats.totalHours)}</strong> total — averaging <strong>${fmt(avgOverall)}/day</strong> overall, or <strong>${fmt(avgActive)}/day</strong> on your ${stats.activeDays} active days.`
              : `En los <strong>${stats.elapsedDays} días</strong> analizados sumas <strong>${fmt(stats.totalHours)}</strong>, lo que da <strong>${fmt(avgOverall)}/día</strong> contando descansos (${stats.inactiveDays} días a 0) o <strong>${fmt(avgActive)}/día</strong> en los ${stats.activeDays} días activos.`)}</p>
        ${buildMetricQuickFacts([
          { label: isEn ? "Total logged" : "Total acumulado", value: fmt(stats.totalHours) },
          { label: isEn ? "Active vs rest" : "Activos / 0h", value: `${stats.activeDays} / ${stats.inactiveDays}` },
          { label: isEn ? "Active-day avg" : "Media activo", value: fmt(avgActive) }
        ])}
        <div class="metric-diag-callout">
          <div class="callout-icon">${activePct >= 70 ? "📊" : "💡"}</div>
          <div>
            <strong>${dailyGoal > 0
              ? (isEn ? `${goalPct}% of your ${fmt(dailyGoal)} daily goal` : `${goalPct}% respecto a tu meta de ${fmt(dailyGoal)}/día`)
              : (isEn ? `Difference between averages: ${fmt(Math.max(0, avgActive - avgOverall))}` : `Brecha por días sin registro: ${fmt(Math.max(0, avgActive - avgOverall))}`)}</strong>
            <p>${stats.inactiveDays > stats.activeDays
              ? (isEn ? `You have more inactive days (${stats.inactiveDays}) than active days (${stats.activeDays}). Adding short 30–60 min sessions on quiet days boosts weekly totals faster than pushing harder on busy days.` : `Tienes más días a cero (${stats.inactiveDays}) que activos (${stats.activeDays}). Sumar sesiones cortas en días flojos sube tu media sin exigir maratones.`)
              : (isEn ? `Strong attendance (${activePct}% of days active). Focusing on session quality keeps this sustainable.` : `Muy buena frecuencia (${activePct}% de días con registro). Tu media refleja un hábito constante.`)}</p>
          </div>
        </div>
      `,
      formulaCode: isActiveOnly
        ? (isEn ? "Active Avg = Total Hours ÷ Days With > 0h" : "Media Activos = Horas Totales ÷ Días con > 0h")
        : (isEn ? "Daily Avg = Total Hours ÷ Total Days in Range" : "Media Diaria = Horas Totales ÷ Días Totales del Rango"),
      formulaParams: isEn
        ? `• With your data: ${fmt(stats.totalHours)} ÷ ${denom} ${isActiveOnly ? "active days" : "calendar days"} = ${fmt(valHours)}`
        : `• Con tus datos: ${fmt(stats.totalHours)} ÷ ${denom} ${isActiveOnly ? "días activos" : "días del periodo"} = ${fmt(valHours)}`,
      historyHtml: historyDotsHtml,
      breakdownHtml: weekdayTableHtml,
      tips: [
        avgActive > 6 && !isActiveOnly
          ? { title: isEn ? "Smooth out heavy spikes" : "Reparte mejor la carga semanal", desc: isEn ? `Active days average ${fmt(avgActive)} while ${stats.inactiveDays} days sit at zero. Spreading work protects retention.` : `Tus días activos rondan ${fmt(avgActive)} frente a ${stats.inactiveDays} días en blanco; repartir mejor reduce fatiga.` }
          : { title: isEn ? "Watch your weakest weekday" : "Refuerza tu día más flojo", desc: isEn ? "Check the weekday table above to see which day drags your weekly average down." : "Mira en la tabla qué día de la semana baja tu promedio y planifica ahí un bloque corto fijo." },
        dailyGoal <= 0
          ? { title: isEn ? "Set a daily goal reference" : "Fija una meta diaria orientativa", desc: isEn ? "Setting a daily target in Settings lets this metric evaluate automatically if you are on track." : "Si defines tu Meta Diaria en Ajustes, verás al instante si tu media está por encima o por debajo." }
          : { title: isEn ? "Aim for weekly average" : "Piensa en el promedio semanal", desc: isEn ? `Target ${fmt(dailyGoal * 7)} per week so one rest day doesn't feel like a setback.` : `Apunta a ${fmt(dailyGoal * 7)} semanales: así puedes descansar 1 día sin sentir que pierdes ritmo.` }
      ]
    };
  }

  // 7. Best Day
  else if (normalizedId === "bestDay") {
    const bestKey = stats.best?.key;
    const bestHrs = stats.best?.total || 0;
    const avgActive = stats.activeDays > 0 ? stats.totalHours / stats.activeDays : 0;
    const peakMult = avgActive > 0 ? Math.round((bestHrs / avgActive) * 10) / 10 : 0;

    // Top 5 peak days across keys (combining active subjects + tracks)
    const rankedDays = stats.keys.map(k => {
      const day = App.DayPanel.ensureDay(k);
      let sH = 0;
      let tH = 0;
      (stats.activeSubjects || []).forEach(s => { sH += day.subjects?.[s.name] || 0; });
      (stats.activeTracks || []).forEach(t => { tH += day.extra?.[t.key] || 0; });
      return { key: k, study: sH, tracks: tH, total: sH + tH, relevant: isHobbyMode ? tH : sH, rating: day.rating || 0 };
    }).filter(d => d.total > 0).sort((a, b) => b.relevant - a.relevant || b.total - a.total);

    const bestObj = rankedDays.find(d => d.key === bestKey) || rankedDays[0] || null;
    const top5Html = rankedDays.length ? `
      <div class="metric-breakdown-table">
        <div class="breakdown-header">
          <span>${isEn ? "Date" : "Fecha"}</span>
          <span>${isEn ? "Study" : "Estudio"}</span>
          <span>${isEn ? "Hobbies" : "Hobbies"}</span>
          <span>${isEn ? "Total" : "Total"}</span>
        </div>
        ${rankedDays.slice(0, 5).map(d => `
          <div class="breakdown-row">
            <span><strong>${App.Utils.formatShortDate(d.key)}</strong> ${d.rating > 0 ? `(${d.rating}★)` : ""}</span>
            <span>${fmt(d.study)}</span>
            <span>${fmt(d.tracks)}</span>
            <span class="font-bold">${fmt(d.total)}</span>
          </div>
        `).join("")}
      </div>
    ` : `<div class="empty-state">${isEn ? "No active days logged yet." : "Aún no hay días con tiempo registrado."}</div>`;

    const bestDotsHtml = buildRecentDayDots(
      streakMetrics.history14d,
      d => (bestHrs > 0 && d.total >= bestHrs * 0.75 ? "dot-met" : (d.total > 0 ? "dot-cyan" : "dot-missed")),
      d => `${d.dateKey}: ${fmt(d.total)}`
    );

    metricConfig = {
      title: isHobbyMode ? (isEn ? "Best Hobby Day" : "Mejor Día de Hobbies") : (isEn ? "Best Academic Day" : "Mejor Día Académico"),
      eyebrow: isEn ? "PEAK PERFORMANCE DAY" : "RÉCORD EN UNA JORNADA",
      icon: "🏆",
      value: bestKey ? fmt(bestHrs) : "—",
      unit: bestKey ? App.Utils.formatDateLong(bestKey) : "",
      statusText: peakMult >= 2.5 ? (isEn ? `${peakMult}× active avg` : `${peakMult}× tu media`) : (bestKey ? (isEn ? "Sustainable peak" : "Pico equilibrado") : (isEn ? "No logs" : "Sin datos")),
      statusClass: peakMult >= 3 ? "badge-amber" : (bestKey ? "badge-green" : "badge-amber"),
      benchmarkText: avgActive > 0 ? `${isEn ? "Active avg" : "Media activo"}: ${fmt(avgActive)}` : "",
      diagnosis: `
        <p class="metric-diag-lead">${bestKey
          ? (isEn
              ? `Your highest single-${isHobbyMode ? "hobby" : "study"} day was <strong>${App.Utils.formatDateLong(bestKey)}</strong> with <strong>${fmt(bestHrs)}</strong>${bestObj && !isHobbyMode && bestObj.tracks > 0 ? ` (plus ${fmt(bestObj.tracks)} in hobbies)` : ""}.`
              : `Tu día récord de ${isHobbyMode ? "hobbies" : "estudio"} fue el <strong>${App.Utils.formatDateLong(bestKey)}</strong> con <strong>${fmt(bestHrs)}</strong>${bestObj && !isHobbyMode && bestObj.tracks > 0 ? ` (más ${fmt(bestObj.tracks)} en hobbies)` : ""}.`)
          : (isEn ? "Log hours on any day to see your personal peak record here." : "Registra tiempo en algún día para descubrir tu jornada récord.")}</p>
        ${bestObj ? buildMetricQuickFacts([
          { label: isEn ? "Peak date" : "Fecha", value: App.Utils.formatShortDate(bestObj.key) },
          { label: isEn ? "vs Active avg" : "vs Media activo", value: avgActive > 0 ? `${peakMult}×` : "—" },
          { label: isEn ? "Mood rating" : "Valoración", value: bestObj.rating > 0 ? `${bestObj.rating}★` : "—" }
        ]) : ""}
        <div class="metric-diag-callout">
          <div class="callout-icon">${peakMult >= 3 ? "⚠️" : "🏆"}</div>
          <div>
            <strong>${peakMult >= 3 ? (isEn ? "Notice the spike vs normal days" : "Ojo con los picos extremos") : (isEn ? "Strong, repeatable capacity" : "Capacidad pico aprovechable")}</strong>
            <p>${peakMult >= 3
              ? (isEn ? `That peak is ${peakMult}× your typical active day (${fmt(avgActive)}). Great when intentional, risky if driven by last-minute deadlines.` : `Ese pico es ${peakMult} veces tu media en días activos (${fmt(avgActive)}). Útil en momentos puntuales, pero evita depender de atracones.`)
              : (isEn ? "Your top days sit close to your steady pace — a sign of healthy, repeatable focus." : "Tus mejores días no se disparan de forma extrema respecto a tu media, señal de un ritmo sano.")}</p>
          </div>
        </div>
      `,
      formulaCode: isHobbyMode
        ? (isEn ? "Best Day = max(Daily Hobby Hours across range)" : "Mejor Día = máximo de Horas de Hobbies en un día del rango")
        : (isEn ? "Best Day = max(Daily Study Hours across range)" : "Mejor Día = máximo de Horas de Estudio en un día del rango"),
      formulaParams: bestObj
        ? (isEn
            ? `• On ${bestObj.key}: Study ${fmt(bestObj.study)} + Hobbies ${fmt(bestObj.tracks)} = ${fmt(bestObj.total)} total`
            : `• En ${bestObj.key}: Estudio ${fmt(bestObj.study)} + Hobbies ${fmt(bestObj.tracks)} = ${fmt(bestObj.total)} totales`)
        : (isEn ? "• Waiting for your first logged day" : "• Sin días registrados en el rango"),
      historyHtml: bestDotsHtml,
      breakdownHtml: top5Html,
      tips: [
        { title: isEn ? "Check what helped that day" : "Repite lo que funcionó ese día", desc: isEn ? "Review your notes or weekday for the top 5 days above to spot when you focus best." : "Mira qué día de la semana suelen caer tus 5 mejores jornadas para reservar ahí tus bloques más exigentes." },
        { title: isEn ? "Protect next-day recovery" : "Cuida el día siguiente al pico", desc: isEn ? "After an unusually heavy day, lighter sessions keep your streak intact without exhaustion." : "Tras una jornada muy intensa, baja un poco el listón al día siguiente para no quemarte." }
      ]
    };
  }

  // 8. Top Subject / Top Track
  else if (normalizedId === "topSubject" || normalizedId === "topTrack") {
    const isSubjCard = normalizedId === "topSubject" && !isHobbyMode;
    const items = isSubjCard
      ? (stats.activeSubjects || []).map(s => {
          const h = stats.totalsBySubject?.[s.name] || 0;
          const activeD = stats.keys.filter(k => (App.DayPanel.ensureDay(k).subjects?.[s.name] || 0) > 0).length;
          const goal = Number(App.State.state?.settings?.subjectGoals?.[s.name]) || 0;
          return { key: s.name, label: s.name, color: s.color || "var(--accent)", total: h, activeDays: activeD, goal };
        }).sort((a, b) => b.total - a.total)
      : (stats.activeTracks || []).map(t => {
          const h = stats.totalsByTrack?.[t.key] || 0;
          const activeD = App.Tracker?.countActiveTrackDays ? App.Tracker.countActiveTrackDays(stats.keys, t.key) : 0;
          const goal = Number(App.State.state?.settings?.trackGoals?.[t.key]) || 0;
          return { key: t.key, label: t.label, color: t.color || "var(--accent)", total: h, activeDays: activeD, goal };
        }).sort((a, b) => b.total - a.total || b.activeDays - a.activeDays);

    const groupTotal = isSubjCard ? stats.totalStudy : stats.totalTracks;
    const targetItem = (normalizedId === "topTrack" && isHobbyMode) ? (items[1] || items[0]) : items[0];
    const topHours = targetItem ? targetItem.total : 0;
    const sharePct = groupTotal > 0 && targetItem ? Math.round((topHours / groupTotal) * 1000) / 10 : 0;
    const secondItem = items[1] || null;
    const isConcentrated = isSubjCard && items.length >= 3 && sharePct > 50;

    const itemDotsHtml = targetItem ? buildRecentDayDots(
      streakMetrics.history14d,
      d => {
        const day = App.DayPanel.ensureDay(d.dateKey);
        const h = isSubjCard ? (day.subjects?.[targetItem.key] || 0) : (day.extra?.[targetItem.key] || 0);
        return h >= 1 ? "dot-met" : (h > 0 ? "dot-cyan" : "dot-missed");
      },
      d => {
        const day = App.DayPanel.ensureDay(d.dateKey);
        const h = isSubjCard ? (day.subjects?.[targetItem.key] || 0) : (day.extra?.[targetItem.key] || 0);
        return `${d.dateKey}: ${fmt(h)} (${targetItem.label})`;
      }
    ) : "";

    const breakdownHtml = items.length ? `
      <div class="metric-breakdown-table">
        <div class="breakdown-header">
          <span>${isSubjCard ? (isEn ? "Subject" : "Asignatura") : (isEn ? "Activity" : "Actividad")}</span>
          <span>${isEn ? "Sessions" : "Días"}</span>
          <span>${isEn ? "Share" : "Peso"}</span>
          <span>${isEn ? "Total" : "Total"}</span>
        </div>
        ${items.map(it => {
          const pct = groupTotal > 0 ? Math.round((it.total / groupTotal) * 100) : 0;
          return `
            <div class="breakdown-row">
              <span class="breakdown-row-name"><span class="breakdown-dot" style="background:${App.Utils.escapeHtml(it.color)}"></span>${App.Utils.escapeHtml(it.label)}</span>
              <span>${it.activeDays}d</span>
              <span>${pct}%</span>
              <span class="font-bold">${fmt(it.total)}</span>
            </div>
          `;
        }).join("")}
      </div>
    ` : `<div class="empty-state">${isEn ? "No items configured in this period." : "No hay elementos configurados en el periodo actual."}</div>`;

    const avgSession = targetItem && targetItem.activeDays > 0 ? targetItem.total / targetItem.activeDays : 0;

    metricConfig = {
      title: isSubjCard
        ? (isEn ? "Top Subject" : "Asignatura Dominante")
        : (isHobbyMode && normalizedId === "topSubject" ? (isEn ? "Primary Hobby" : "Hobby Principal") : (isEn ? "Top Hobby" : "Hobby Dominante")),
      eyebrow: isEn ? "HIGHEST DEDICATION" : "MAYOR DEDICACIÓN ACUMULADA",
      icon: isSubjCard ? "📘" : "🎯",
      value: targetItem && targetItem.total > 0 ? fmt(targetItem.total) : "—",
      unit: targetItem && targetItem.total > 0 ? targetItem.label : "",
      statusText: !targetItem || targetItem.total === 0 ? (isEn ? "No logs" : "Sin registros") : (isConcentrated ? (isEn ? "High Concentration" : "Muy Concentrado") : (isEn ? "Healthy Lead" : "Liderazgo Sano")),
      statusClass: !targetItem || targetItem.total === 0 ? "badge-amber" : (isConcentrated ? "badge-amber" : "badge-green"),
      benchmarkText: targetItem ? `${sharePct}% · ${targetItem.activeDays} ${isEn ? "days" : "días"}` : "",
      diagnosis: `
        <p class="metric-diag-lead">${targetItem && targetItem.total > 0
          ? (isEn
              ? `<strong>${App.Utils.escapeHtml(targetItem.label)}</strong> leads with <strong>${fmt(targetItem.total)}</strong> (${sharePct}% of ${isSubjCard ? "study" : "hobby"} time) across <strong>${targetItem.activeDays} days</strong>.`
              : `<strong>${App.Utils.escapeHtml(targetItem.label)}</strong> lidera con <strong>${fmt(targetItem.total)}</strong> (${sharePct}% del total de ${isSubjCard ? "estudio" : "hobbies"}) repartidas en <strong>${targetItem.activeDays} días</strong>.`)
          : (isEn ? "Log hours in the day panel to rank your top subjects and hobbies." : "Registra horas en tus días para ver qué asignatura o hobby ocupa más tiempo.")}</p>
        ${targetItem && targetItem.total > 0 ? buildMetricQuickFacts([
          { label: isEn ? "Active days" : "Días activos", value: `${targetItem.activeDays}d` },
          { label: isEn ? "Avg session" : "Media/sesión", value: fmt(avgSession) },
          { label: isEn ? "Target goal" : "Objetivo", value: targetItem.goal > 0 ? `${fmt(targetItem.goal)} (${Math.min(100, Math.round((targetItem.total / targetItem.goal) * 100))}%)` : (isEn ? "Not set" : "Sin fijar") }
        ]) : ""}
        <div class="metric-diag-callout">
          <div class="callout-icon">${isConcentrated ? "⚠️" : "🏅"}</div>
          <div>
            <strong>${isConcentrated ? (isEn ? `Concentrating ${sharePct}% in one subject` : `Acumula el ${sharePct}% de todo tu estudio`) : (secondItem ? (isEn ? `Ahead of ${secondItem.label} by ${fmt(Math.max(0, targetItem.total - secondItem.total))}` : `Por delante de ${secondItem.label} (+${fmt(Math.max(0, targetItem.total - secondItem.total))})`) : (isEn ? "Leading area" : "Área principal"))}</strong>
            <p>${isConcentrated
              ? (isEn ? "Over half of your effort is going into a single subject. Check the breakdown to make sure bottom subjects aren't being starved." : "Más de la mitad de tu estudio va a una sola materia. Revisa la tabla para no descuidar las últimas.")
              : (isEn ? "Distribution across your top items looks steady." : "La ventaja respecto a tus demás actividades es razonable y equilibrada.")}</p>
          </div>
        </div>
      `,
      formulaCode: isEn ? "Share = Item Hours ÷ Category Total × 100" : "Peso = Horas Elemento ÷ Total Categoría × 100",
      formulaParams: targetItem
        ? (isEn
            ? `• With your data: ${fmt(targetItem.total)} ÷ ${fmt(Math.max(0.01, groupTotal))} = ${sharePct}%\n• Avg per active day: ${fmt(avgSession)}`
            : `• Con tus datos: ${fmt(targetItem.total)} ÷ ${fmt(Math.max(0.01, groupTotal))} = ${sharePct}%\n• Media por día con registro: ${fmt(avgSession)}`)
        : "",
      historyHtml: itemDotsHtml,
      breakdownHtml,
      tips: isConcentrated && items.length > 1 ? [
        { title: isEn ? `Rotate towards ${items[items.length - 1].label}` : `Dedica un bloque a ${items[items.length - 1].label}`, desc: isEn ? `It currently has ${fmt(items[items.length - 1].total)}. Adding one short block prevents buildup.` : `Solo lleva ${fmt(items[items.length - 1].total)}; un bloque de 30 min evita que se quede fría.` },
        { title: isEn ? "Set per-item hour goals" : "Usa objetivos por asignatura", desc: isEn ? "Setting hour targets in Settings turns raw hours into % progress." : "Definir metas de horas en Ajustes te permite saber si este peso es proporcional." }
      ] : [
        { title: isEn ? "Keep steady weekly contact" : "Mantén frecuencia regular", desc: isEn ? "Frequent shorter sessions beat occasional long blocks for both retention and fitness." : "Varias sesiones repartidas rinden más que concentrar todo en un solo día." }
      ]
    };
  }

  // 9. Average Rating
  else if (normalizedId === "avgRating") {
    const ratingBuckets = { 5: { count: 0, hours: 0 }, 4: { count: 0, hours: 0 }, 3: { count: 0, hours: 0 }, 2: { count: 0, hours: 0 }, 1: { count: 0, hours: 0 } };
    stats.keys.forEach(k => {
      const day = App.DayPanel.ensureDay(k);
      const r = Math.round(day.rating || 0);
      if (r >= 1 && r <= 5) {
        ratingBuckets[r].count++;
        ratingBuckets[r].hours += getDayTotal(k);
      }
    });
    const highCount = ratingBuckets[5].count + ratingBuckets[4].count;
    const highAvgH = highCount > 0 ? (ratingBuckets[5].hours + ratingBuckets[4].hours) / highCount : 0;
    const lowCount = ratingBuckets[2].count + ratingBuckets[1].count;
    const lowAvgH = lowCount > 0 ? (ratingBuckets[2].hours + ratingBuckets[1].hours) / lowCount : 0;
    const coveragePct = Math.round((stats.ratedDays / Math.max(1, stats.elapsedDays)) * 100);
    const avgVal = stats.ratedDays > 0 ? stats.averageRating.toFixed(1) : "—";

    const ratingDotsHtml = buildRecentDayDots(
      streakMetrics.history14d,
      d => {
        const r = App.DayPanel.ensureDay(d.dateKey).rating || 0;
        if (r >= 4) return "dot-met";
        if (r === 3) return "dot-cyan";
        if (r >= 1) return "dot-red";
        return "dot-missed";
      },
      d => {
        const r = App.DayPanel.ensureDay(d.dateKey).rating || 0;
        return r > 0 ? `${d.dateKey}: ${r}★ · ${fmt(d.total)}` : `${d.dateKey}: ${isEn ? "Unrated" : "Sin valorar"}`;
      }
    );

    const ratingBreakdownHtml = `
      <div class="metric-breakdown-table">
        <div class="breakdown-header">
          <span>${isEn ? "Rating" : "Valoración"}</span>
          <span>${isEn ? "Days" : "Días"}</span>
          <span>%</span>
          <span>${isEn ? "Avg Hours" : "Media Horas"}</span>
        </div>
        ${[5, 4, 3, 2, 1].map(star => {
          const b = ratingBuckets[star];
          const pct = stats.ratedDays > 0 ? Math.round((b.count / stats.ratedDays) * 100) : 0;
          const avgH = b.count > 0 ? b.hours / b.count : 0;
          return `
            <div class="breakdown-row">
              <span><strong>${"★".repeat(star)}${"☆".repeat(5 - star)}</strong></span>
              <span>${b.count}</span>
              <span>${pct}%</span>
              <span>${b.count > 0 ? fmt(avgH) : "—"}</span>
            </div>
          `;
        }).join("")}
      </div>
    `;

    const isFatiguePattern = highCount > 0 && lowCount > 0 && lowAvgH > highAvgH + 0.5;
    metricConfig = {
      title: isEn ? "Average Daily Rating" : "Valoración Media de Jornadas",
      eyebrow: isEn ? "SATISFACTION & ENERGY" : "BIENESTAR Y SENSACIONES",
      icon: "⭐",
      value: avgVal,
      unit: stats.ratedDays > 0 ? "★ / 5" : "",
      statusText: stats.ratedDays === 0 ? (isEn ? "No ratings" : "Sin valoraciones") : (stats.averageRating >= 3.8 ? (isEn ? "High Wellbeing" : "Alta Satisfacción") : (stats.averageRating >= 2.8 ? (isEn ? "Moderate Mood" : "Estado Moderado") : (isEn ? "Low Energy" : "Desgaste Detectado"))),
      statusClass: stats.ratedDays === 0 ? "badge-amber" : (stats.averageRating >= 3.8 ? "badge-green" : (stats.averageRating >= 2.8 ? "badge-cyan" : "badge-red")),
      benchmarkText: `${stats.ratedDays}/${stats.elapsedDays} ${isEn ? "days rated" : "días valorados"} (${coveragePct}%)`,
      diagnosis: `
        <p class="metric-diag-lead">${stats.ratedDays > 0
          ? (isEn
              ? `Across <strong>${stats.ratedDays} rated days</strong> (${coveragePct}% of range), your average rating is <strong>${avgVal}★</strong>. Days rated 4–5★ average <strong>${fmt(highAvgH)}</strong> logged.`
              : `En tus <strong>${stats.ratedDays} días valorados</strong> (${coveragePct}% del rango), tu media es de <strong>${avgVal}★</strong>. En jornadas de 4–5★ promedias <strong>${fmt(highAvgH)}</strong> registradas.`)
          : (isEn ? "Rate days with 1–5 stars in the day panel to correlate energy with study output." : "Valora tus días con estrellas (1★ a 5★) en el panel diario para cruzar tu energía con tus horas.")}</p>
        ${stats.ratedDays > 0 ? buildMetricQuickFacts([
          { label: "4–5★", value: `${highCount}d (${fmt(highAvgH)}/d)` },
          { label: "1–2★", value: `${lowCount}d (${lowCount > 0 ? fmt(lowAvgH) : "—"}/d)` },
          { label: isEn ? "Coverage" : "Cobertura", value: `${coveragePct}%` }
        ]) : ""}
        <div class="metric-diag-callout">
          <div class="callout-icon">${isFatiguePattern ? "🔋" : "✨"}</div>
          <div>
            <strong>${isFatiguePattern ? (isEn ? "More hours logged on low-mood days" : "Trabajas más en días de baja valoración") : (stats.ratedDays > 0 ? (isEn ? "Energy & output insight" : "Relación energía-rendimiento") : (isEn ? "Start rating your day" : "Empieza a valorar"))}</strong>
            <p>${isFatiguePattern
              ? (isEn ? `On 1–2★ days you log ${fmt(lowAvgH)} vs ${fmt(highAvgH)} on 4–5★ days — watch out for stress-driven exhaustion.` : `En días de 1–2★ registras ${fmt(lowAvgH)} frente a ${fmt(highAvgH)} en días de 4–5★: señal posible de estudiar bajo cansancio o estrés.`)
              : (stats.ratedDays > 0 ? (isEn ? "Rating consistently reveals which subjects or workloads drain or energize you." : "Seguir valorando cada día ayuda a detectar qué cargas te sientan mejor.") : (isEn ? "Takes 1 click at the end of the day." : "Solo lleva un clic en el panel del día."))}</p>
          </div>
        </div>
      `,
      formulaCode: isEn ? "Average Rating = Sum of Star Ratings ÷ Rated Days" : "Valoración Media = Suma de Estrellas ÷ Días Valorados",
      formulaParams: stats.ratedDays > 0
        ? (isEn ? `• With your data: ${stats.averageRating.toFixed(2)}★ across ${stats.ratedDays} rated days (${stats.elapsedDays - stats.ratedDays} unrated days excluded)` : `• Con tus datos: ${stats.averageRating.toFixed(2)}★ entre ${stats.ratedDays} días con estrella (los ${stats.elapsedDays - stats.ratedDays} días sin valorar no bajan la media)`)
        : "",
      historyHtml: ratingDotsHtml,
      breakdownHtml: ratingBreakdownHtml,
      tips: [
        coveragePct < 50
          ? { title: isEn ? "Rate more days" : "Valora más días seguidos", desc: isEn ? `Only ${coveragePct}% of days are rated. Rating right after logging hours improves pattern detection.` : `Solo has valorado el ${coveragePct}% de los días. Poner estrellas al acabar la jornada mejora este análisis.` }
          : { title: isEn ? "Protect 4–5★ conditions" : "Cuida lo que impulsa tus días 4–5★", desc: isEn ? "Check what habits or balance ratio appeared on your highest-rated days." : "Observa en qué días tienes 4–5★ y si coinciden con mejor descanso o hobbies." }
      ]
    };
  }

  // Fallback for any unexpected metric key
  else {
    metricConfig = {
      title: isEn ? "Metric Overview" : "Resumen de Estadística",
      eyebrow: isEn ? "CALENDAR SUMMARY" : "RESUMEN DEL PERIODO",
      icon: "📊",
      value: fmt(stats.totalHours),
      unit: "",
      statusText: `${stats.activeDays}/${stats.elapsedDays} ${isEn ? "active days" : "días activos"}`,
      statusClass: "badge-cyan",
      benchmarkText: `${fmt(stats.totalStudy)} / ${fmt(stats.totalTracks)}`,
      diagnosis: `<p class="metric-diag-lead">${isEn ? `Total recorded in this range: <strong>${fmt(stats.totalHours)}</strong> across ${stats.activeDays} active days of ${stats.elapsedDays}.` : `Total acumulado en este rango: <strong>${fmt(stats.totalHours)}</strong> repartidas en ${stats.activeDays} días activos de ${stats.elapsedDays}.`}</p>`,
      formulaCode: isEn ? "Total = Study Hours + Hobby Hours" : "Total = Horas Estudio + Horas Hobbies",
      formulaParams: `• ${fmt(stats.totalStudy)} + ${fmt(stats.totalTracks)} = ${fmt(stats.totalHours)}`,
      historyHtml: "",
      breakdownHtml: "",
      tips: [
        { title: isEn ? "Inspect individual cards" : "Explora cada indicador", desc: isEn ? "Click any metric card to view its specific calculation and breakdown." : "Pulsa cualquier tarjeta del resumen para ver su desglose exacto." }
      ]
    };
  }

  // Render into #metricDetailsTitle and #metricDetailsContent
  titleEl.textContent = metricConfig.title;

  const tabDiagLabel = tm("tabDiagnosis", "Resumen");
  const tabFormLabel = tm("tabFormula", "Cálculo y días");
  const tabBreakLabel = tm("tabBreakdown", "Desglose y acción");
  const isDotLegendTracker = normalizedId.startsWith("tracker-");
  const legendThirdLabel = isDotLegendTracker ? (isEn ? "Partial" : "Parcial") : tm("todayActive", "Hoy en curso");

  contentEl.innerHTML = `
    <!-- PINNED HERO HEADER -->
    <div class="metric-modal-hero">
      <div class="metric-modal-hero-left">
        <span class="metric-modal-icon">${metricConfig.icon}</span>
        <div>
          <span class="metric-modal-eyebrow">${App.Utils.escapeHtml(metricConfig.eyebrow)}</span>
          <div class="metric-modal-value-wrap">
            <span class="metric-modal-big-val">${App.Utils.escapeHtml(String(metricConfig.value))}</span>
            ${metricConfig.unit ? `<span class="metric-modal-unit">${App.Utils.escapeHtml(String(metricConfig.unit))}</span>` : ""}
          </div>
        </div>
      </div>
      <div class="metric-modal-hero-right">
        <span class="metric-status-badge ${metricConfig.statusClass}">${App.Utils.escapeHtml(metricConfig.statusText)}</span>
        ${metricConfig.benchmarkText ? `<span class="metric-benchmark-pill">${App.Utils.escapeHtml(metricConfig.benchmarkText)}</span>` : ""}
      </div>
    </div>

    <!-- PINNED 3-TAB SWITCHER -->
    <div class="metric-modal-tabs" role="tablist" aria-label="${isEn ? "Metric detail sections" : "Secciones de detalle"}">
      <button type="button" class="metric-tab-btn ${currentMetricModalTab === "diagnosis" ? "active" : ""}" data-metric-tab="diagnosis" role="tab" aria-selected="${currentMetricModalTab === "diagnosis"}" tabindex="${currentMetricModalTab === "diagnosis" ? "0" : "-1"}">
        📖 ${tabDiagLabel}
      </button>
      <button type="button" class="metric-tab-btn ${currentMetricModalTab === "formula" ? "active" : ""}" data-metric-tab="formula" role="tab" aria-selected="${currentMetricModalTab === "formula"}" tabindex="${currentMetricModalTab === "formula" ? "0" : "-1"}">
        🧮 ${tabFormLabel}
      </button>
      <button type="button" class="metric-tab-btn ${currentMetricModalTab === "breakdown" ? "active" : ""}" data-metric-tab="breakdown" role="tab" aria-selected="${currentMetricModalTab === "breakdown"}" tabindex="${currentMetricModalTab === "breakdown" ? "0" : "-1"}">
        📊 ${tabBreakLabel}
      </button>
    </div>

    <!-- SCROLLABLE BODY -->
    <div class="metric-modal-body">
      <div class="metric-tab-pane metric-modal-pane" id="metricPaneDiagnosis" role="tabpanel" ${currentMetricModalTab !== "diagnosis" ? "hidden style='display:none;'" : ""}>
        ${metricConfig.diagnosis}
      </div>

      <div class="metric-tab-pane metric-modal-pane" id="metricPaneFormula" role="tabpanel" ${currentMetricModalTab !== "formula" ? "hidden style='display:none;'" : ""}>
        <div class="metric-formula-box">
          <div class="metric-formula-header">
            <span class="metric-formula-tag">${tm("formulaHeading", "CÓMO SE CALCULA")}</span>
          </div>
          <pre class="metric-formula-code formula-math"><code>${App.Utils.escapeHtml(metricConfig.formulaCode)}</code></pre>
          ${metricConfig.formulaParams ? `
            <div class="metric-formula-params">
              <p>${App.Utils.escapeHtml(metricConfig.formulaParams).replace(/\n/g, "<br>")}</p>
            </div>
          ` : ""}
        </div>
        ${metricConfig.historyHtml ? `
          <div class="metric-history-container">
            <h4>${tm("historyHeading", "ÚLTIMOS 14 DÍAS")}</h4>
            <div class="metric-history-strip">
              ${metricConfig.historyHtml}
            </div>
            <div class="metric-history-legend">
              <span class="legend-item"><span class="history-dot dot-met"></span> ${tm("targetMet", "Objetivo cumplido")}</span>
              <span class="legend-item"><span class="history-dot dot-missed"></span> ${tm("targetMissed", "Bajo objetivo")}</span>
              <span class="legend-item"><span class="history-dot ${isDotLegendTracker ? "dot-amber" : "dot-today"}"></span> ${legendThirdLabel}</span>
            </div>
          </div>
        ` : ""}
      </div>

      <div class="metric-tab-pane metric-modal-pane" id="metricPaneBreakdown" role="tabpanel" ${currentMetricModalTab !== "breakdown" ? "hidden style='display:none;'" : ""}>
        ${metricConfig.breakdownHtml ? `
          <div class="metric-breakdown-container">
            <h4>${tm("breakdownHeading", "DESGLOSE")}</h4>
            ${metricConfig.breakdownHtml}
          </div>
        ` : ""}
        ${metricConfig.tips && metricConfig.tips.length ? `
          <div class="metric-tips-container">
            <h4>${tm("tipsHeading", "RECOMENDACIONES PRÁCTICAS")}</h4>
            <div class="metric-tips-list">
              ${metricConfig.tips.map((t, idx) => `
                <div class="metric-tip-card">
                  <span class="metric-tip-num">${idx + 1}</span>
                  <div>
                    <strong>${App.Utils.escapeHtml(t.title)}</strong>
                    <p>${App.Utils.escapeHtml(t.desc)}</p>
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}
      </div>
    </div>
  `;

  // Attach tab switching + keyboard navigation events
  const tabBtns = Array.from(contentEl.querySelectorAll(".metric-tab-btn"));
  tabBtns.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      const tab = btn.getAttribute("data-metric-tab");
      if (tab) switchMetricModalTab(tab);
    });
    btn.addEventListener("keydown", (e) => {
      let nextIdx = -1;
      if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabBtns.length;
      else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabBtns.length) % tabBtns.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = tabBtns.length - 1;
      if (nextIdx >= 0) {
        e.preventDefault();
        const nextBtn = tabBtns[nextIdx];
        const tab = nextBtn.getAttribute("data-metric-tab");
        if (tab) switchMetricModalTab(tab);
        nextBtn.focus();
      }
    });
  });

  switchMetricModalTab(currentMetricModalTab);
  modal.hidden = false;
}

function updateMetricDetailsIfOpen() {
  const modal = document.getElementById("metricDetailsModal");
  if (modal && !modal.hidden && currentActiveMetricId) {
    openMetricDetails(currentActiveMetricId, { preferredTab: currentMetricModalTab });
  }
}

function closeMetricDetails() {
  const modal = document.getElementById("metricDetailsModal");
  if (modal) modal.hidden = true;
}

function renderHobbyFrequencyChart(keys, activeTracks, totalsByTrack) {
  const container = App.Constants.hobbyFrequencyChart;
  if (!container) return;
  container.innerHTML = "";

  const ranking = activeTracks
    .map((track) => {
      const activeDays = App.Tracker.countActiveTrackDays(keys, track.key);
      const totalHours = totalsByTrack[track.key] || 0;
      const avgPerActiveDay = activeDays > 0 ? totalHours / activeDays : 0;
      return { ...track, activeDays, totalHours, avgPerActiveDay };
    })
    .sort((a, b) => b.activeDays - a.activeDays || b.totalHours - a.totalHours || a.label.localeCompare(b.label, "es-ES"));

  const maxDays = Math.max(1, ...ranking.map((t) => t.activeDays));

  if (ranking.length === 0) {
    container.innerHTML = `<div class="empty-state">${App.I18n?.text("No hay hobbies vinculados a este periodo.", "No hobbies are linked to this period.")}</div>`;
    return;
  }

  const isEn = App.I18n?.getCurrentLanguage?.() === "en";
  for (const [index, track] of ranking.entries()) {
    const row = document.createElement("div");
    row.className = "bar-row";
    const dayUnit = track.activeDays === 1 ? (isEn ? "day" : "día") : (isEn ? "days" : "días");
    const avgWord = isEn ? "Avg" : "Media";
    const perDayWord = isEn ? "day" : "día";
    row.innerHTML = `
      <span class="bar-label">
        <span class="bar-rank">#${index + 1}</span>
        <span class="bar-item-name">${App.Utils.escapeHtml(track.label)}</span>
        <small>${avgWord} ${App.Utils.formatTime(track.avgPerActiveDay)}/${perDayWord}</small>
      </span>
      <span class="bar-track">
        <span class="bar-fill" style="background:${App.Utils.escapeHtml(track.color)}; width:${(track.activeDays / maxDays) * 100}%"></span>
      </span>
      <span class="bar-value">${track.activeDays} ${dayUnit}</span>
    `;
    container.appendChild(row);
  }
}

function renderSubjectChart(totalsBySubject, activeSubjects = App.State.subjects) {
  App.Constants.subjectChartEl.innerHTML = "";
  const isEn = App.I18n?.getCurrentLanguage?.() === "en";
  const ranking = activeSubjects
    .map((subject) => ({ ...subject, total: totalsBySubject[subject.name] || 0 }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, isEn ? "en-US" : "es-ES"));
  const max = Math.max(1, ...ranking.map((subject) => subject.total));

  for (const [index, subject] of ranking.entries()) {
    const total = subject.total;
      const difficulty = App.Tasks.getSubjectDifficulty(subject.name);
      const row = document.createElement("div");
      row.className = "bar-row";
      row.innerHTML = `
      <span class="bar-label"><span class="bar-rank">#${index + 1}</span><span class="bar-item-name">${App.Utils.escapeHtml(subject.name)}</span><small>${isEn ? "Diff." : "Dif."} ${difficulty}</small></span>
      <span class="bar-track"><span class="bar-fill" style="background:${App.Utils.escapeHtml(subject.color)}; width:${(total / max) * 100}%"></span></span>
      <span class="bar-value">${App.Utils.formatTime(total)}</span>
    `;
    App.Constants.subjectChartEl.appendChild(row);
  }
}

function renderRatingsChart(keys) {
  App.Constants.ratingsChartEl.innerHTML = "";
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let maxCount = 0;

  for (const key of keys) {
    const rating = App.State.state.days[key]?.rating || 0;
    if (rating >= 1 && rating <= 5) {
      counts[rating]++;
    }
  }

  for (let i = 1; i <= 5; i++) {
    if (counts[i] > maxCount) {
      maxCount = counts[i];
    }
  }

  maxCount = Math.max(1, maxCount);

  // We can render this as horizontal bars for simplicity and clarity matching the rest, 
  // or a series of circular elements if we style it as circles. 
  // Given user asked for "circulitos", we can do a row of flex items where each is a circle or we can do bars with star icons.
  // The user said: "lo de los circulitos que dices puede estar bien".
  // Let's create small horizontal bars but with a nice style, or circles.
  // Actually, horizontal bars with the stars on the left and a track with a colored fill looks great.
  // Let's use the .bar-row style used in subject chart, but adapt it.
  
  const colors = ["#ef4444", "#f97316", "#eab308", "#84cc16", "#22c55e"];

  const isEn = App.I18n?.getCurrentLanguage?.() === "en";
  for (let i = 5; i >= 1; i--) {
    const count = counts[i];
    const row = document.createElement("div");
    row.className = "bar-row";
    const dayWord = count === 1 ? (isEn ? "day" : "día") : (isEn ? "days" : "días");
    row.innerHTML = `
      <span class="bar-label" style="display: flex; gap: 4px; color: ${App.Utils.escapeHtml(colors[i-1])}; font-size: 1.1rem; min-width: 80px;">${"★".repeat(i)}</span>
      <span class="bar-track"><span class="bar-fill" style="background:${App.Utils.escapeHtml(colors[i-1])}; width:${(count / maxCount) * 100}%"></span></span>
      <span class="bar-value">${count} ${dayWord}</span>
    `;
    App.Constants.ratingsChartEl.appendChild(row);
  }
}

function renderBalanceChart(totalStudy, totalsByTrack, totalHours, activeTracks = App.State.EXTRA_TRACKS, includeStudy = App.State.latestStats?.activeSubjects?.length > 0 && !App.State.latestStats?.isHobbyMode) {
  App.Constants.balanceChartEl.innerHTML = "";

  const subjectsColor = App.State.state.settings.subjectsColor || App.State.state.settings.profile?.accentColor || "#0f766e";

  const parts = [];
  if (totalStudy > 0 || includeStudy) {
    parts.push({ label: App.State.state.settings.subjectsLabelPlural || (App.I18n?.getCurrentLanguage?.() === "en" ? "Study" : "Estudio"), value: totalStudy, color: subjectsColor });
  }
  parts.push(...activeTracks.map((track) => ({ label: track.label, value: totalsByTrack[track.key] || 0, color: track.color })));

  for (const part of parts) {
    const value = part.value;
    const ratio = totalHours > 0 ? (value / totalHours) * 100 : 0;
    const row = document.createElement("div");
    row.className = "balance-row";
    row.innerHTML = `
      <span class="balance-label">${App.Utils.escapeHtml(part.label)}</span>
      <span class="balance-track"><span class="balance-fill" style="width:${ratio}%; background:${App.Utils.escapeHtml(part.color)}"></span></span>
      <span class="balance-value">${App.Utils.formatTime(value)} (${App.Utils.formatNumber(ratio)}%)</span>
    `;
    App.Constants.balanceChartEl.appendChild(row);
  }
}

function openAdvancedStats() {
  if (App.Tracker && typeof App.Tracker.switchView === "function") {
    App.Tracker.switchView("profile", "study");
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  try {
    if (!App.State.latestStats) renderStats();
    renderAdvancedStats();
    App.Constants.advancedStatsModalEl.hidden = false;
  } catch (err) {
    console.error("Error al abrir estadísticas avanzadas:", err);
    App.Utils.showToast(App.I18n?.text("Error al abrir las estadísticas avanzadas.", "Could not open advanced statistics."));
  }
}

function closeAdvancedStats() {
  App.Constants.advancedStatsModalEl.hidden = true;
}

function renderAdvancedStats() {
  const stats = App.State.latestStats;
  if (!stats) return;

  const subPlural = App.State.state.settings.subjectsLabelPlural || "Asignaturas";
  const subSingular = App.State.state.settings.subjectsLabelSingular || "Asignatura";
  const hobPlural = App.State.state.settings.hobbiesLabelPlural || "Hobbies";
  const hobSingular = App.State.state.settings.hobbiesLabelSingular || "Hobby";

  const subjectRanking = App.State.subjects
    .map((subject) => ({
      name: subject.name,
      total: stats.totalsBySubject[subject.name] || 0,
      difficulty: App.Tasks.getSubjectDifficulty(subject.name)
    }))
    .sort((a, b) => b.total - a.total || b.difficulty - a.difficulty);

  const trackRanking = App.State.EXTRA_TRACKS
    .map((track) => ({
      label: track.label,
      total: stats.totalsByTrack[track.key] || 0,
      activeDays: App.Tracker.countActiveTrackDays(stats.keys, track.key)
    }))
    .sort((a, b) => b.total - a.total || b.activeDays - a.activeDays);

  const topSubjectShare = stats.totalStudy && subjectRanking[0] ? (subjectRanking[0].total / stats.totalStudy) * 100 : 0;
  const studyShare = stats.totalHours ? (stats.totalStudy / stats.totalHours) * 100 : 0;
  const trackShare = stats.totalHours ? (stats.totalTracks / stats.totalHours) * 100 : 0;
  const activeRatio = (stats.activeDays / stats.elapsedDays) * 100;
  const weekdayStats = getWeekdayStats(stats.keys);
  const weekdayStudyRanking = weekdayStats
    .slice()
    .sort((a, b) => b.studyActiveDays - a.studyActiveDays || b.study - a.study || b.total - a.total);
  const bestWeekday = weekdayStats.slice().sort((a, b) => b.total - a.total)[0];
  const mostActiveWeekday = weekdayStats.slice().sort((a, b) => b.activeDays - a.activeDays || b.total - a.total)[0];
  const weightedSubjectRanking = subjectRanking
    .map((item) => ({ ...item, weighted: item.total * item.difficulty }))
    .sort((a, b) => b.weighted - a.weighted || b.total - a.total);
  const riskRanking = buildSubjectRiskRanking(subjectRanking, stats.keys);
  const highestRisk = riskRanking[0];
  const bestCovered = riskRanking
    .slice()
    .sort((a, b) => a.score - b.score || b.coverage - a.coverage)[0];
  const highRiskCount = riskRanking.filter((item) => item.score >= 70).length;
  const neglectedSubjects = subjectRanking.filter((item) => item.total === 0).length;
  const studiedSubjects = subjectRanking.filter((item) => item.total > 0).length;
  const usefulRatedDays = stats.ratedDays ? `${stats.ratedDays} días (${App.Utils.formatNumber((stats.ratedDays / Math.max(1, stats.activeDays)) * 100)}% de los activos)` : "sin valoraciones";
  const overdueTasks = riskRanking.reduce((total, item) => total + item.overdueTasks, 0);
  const pendingLinkedTasks = riskRanking.reduce((total, item) => total + item.pendingTasks, 0);
  const leastRecentSubject = riskRanking
    .filter((item) => item.daysSinceLastStudy !== null)
    .sort((a, b) => b.daysSinceLastStudy - a.daysSinceLastStudy)[0];
  const averageCoverage = riskRanking.length
    ? riskRanking.reduce((total, item) => total + Math.min(100, item.coverage), 0) / riskRanking.length
    : 0;
  const deepMetrics = calculateDeepMetrics(stats);

  const isEn = App.I18n && typeof App.I18n.getCurrentLanguage === "function" && App.I18n.getCurrentLanguage() === "en";

  App.Constants.advancedStatsContentEl.innerHTML = `
    <div class="advanced-grid">
      ${renderAdvancedCard(isEn ? "Pace" : "Ritmo", [
        isEn
          ? `You have logged ${App.Utils.formatTime(stats.totalHours)} across ${stats.activeDays} active days.`
          : `Has registrado ${App.Utils.formatTime(stats.totalHours)} en ${stats.activeDays} días activos.`,
        isEn
          ? `Real average: ${App.Utils.formatTime(stats.totalHours / stats.elapsedDays)}/day. Active days avg: ${stats.activeDays ? App.Utils.formatTime(stats.totalHours / stats.activeDays) : "0 h"}.`
          : `Media real: ${App.Utils.formatTime(stats.totalHours / stats.elapsedDays)}/día. Media cuando haces algo: ${stats.activeDays ? App.Utils.formatTime(stats.totalHours / stats.activeDays) : "0 h"}.`,
        isEn
          ? `Days without recorded activity: ${stats.inactiveDays}; current ${subPlural.toLowerCase()} streak: ${stats.currentStreak} days.`
          : `Días sin actividad registrada: ${stats.inactiveDays}; racha de ${subPlural.toLowerCase()} actual: ${stats.currentStreak} días.`
      ])}
      ${renderAdvancedCard(`${subPlural} ${isEn ? "and" : "y"} ${hobPlural}`, [
        `${subPlural}: ${App.Utils.formatTime(stats.totalStudy)} (${App.Utils.formatNumber(studyShare)}%).`,
        `${hobPlural}: ${App.Utils.formatTime(stats.totalTracks)} (${App.Utils.formatNumber(trackShare)}%).`,
        isEn
          ? `Activity on ${App.Utils.formatNumber(activeRatio)}% of elapsed days.`
          : `Actividad en ${App.Utils.formatNumber(activeRatio)}% de los días transcurridos.`
      ])}
      ${renderAdvancedCard(subPlural, subjectRanking.length ? [
        isEn
          ? `Dominant: ${subjectRanking[0]?.total > 0 ? `${subjectRanking[0].name} with ${App.Utils.formatTime(subjectRanking[0].total)}` : "no hours recorded yet"}.`
          : `Dominante: ${subjectRanking[0]?.total > 0 ? `${subjectRanking[0].name} con ${App.Utils.formatTime(subjectRanking[0].total)}` : "todavía sin horas"}.`,
        isEn
          ? `Primary concentration: ${App.Utils.formatNumber(topSubjectShare)}% of total; ${studiedSubjects}/${subjectRanking.length} ${subPlural.toLowerCase()} touched.`
          : `Concentración principal: ${App.Utils.formatNumber(topSubjectShare)}% del total; ${studiedSubjects}/${subjectRanking.length} ${subPlural.toLowerCase()} tocadas.`,
        isEn
          ? `Cumulative weighted load: ${App.Utils.getTimeEntryMode() === "hours-minutes" ? App.Utils.formatTime(stats.weightedLoad) : App.Utils.formatNumber(stats.weightedLoad)}.`
          : `Carga ponderada acumulada: ${App.Utils.getTimeEntryMode() === "hours-minutes" ? App.Utils.formatTime(stats.weightedLoad) : App.Utils.formatNumber(stats.weightedLoad)}.`
      ] : [isEn ? `No ${subPlural.toLowerCase()} configured.` : `No hay ${subPlural.toLowerCase()} configuradas.`])}
      ${renderAdvancedCard(hobPlural, trackRanking.length ? [
        isEn
          ? `Dominant ${hobSingular.toLowerCase()}: ${trackRanking[0]?.total > 0 ? `${trackRanking[0].label} with ${App.Utils.formatTime(trackRanking[0].total)}` : "no hours recorded yet"}.`
          : `${hobSingular} dominante: ${trackRanking[0]?.total > 0 ? `${trackRanking[0].label} con ${App.Utils.formatTime(trackRanking[0].total)}` : "todavía sin horas"}.`,
        `${isEn ? "Highest consistency:" : "Mayor constancia:"} ${getMostConsistentTrackText(trackRanking, isEn)}.`,
        isEn ? `${trackRanking.length} ${hobPlural.toLowerCase()} configured.` : `${trackRanking.length} ${hobPlural.toLowerCase()} configurados.`
      ] : [isEn ? `No ${hobPlural.toLowerCase()} configured.` : `No hay ${hobPlural.toLowerCase()} configurados.`])}
      ${renderAdvancedCard(isEn ? "Week" : "Semana", [
        isEn
          ? `Day with most hours: ${bestWeekday ? `${bestWeekday.label} (${App.Utils.formatTime(bestWeekday.total)})` : "-"}.`
          : `Día con más horas: ${bestWeekday ? `${bestWeekday.label} (${App.Utils.formatTime(bestWeekday.total)})` : "-"}.`,
        isEn
          ? `Most consistent day: ${mostActiveWeekday ? `${mostActiveWeekday.label} (${mostActiveWeekday.activeDays} active days)` : "-"}.`
          : `Día más constante: ${mostActiveWeekday ? `${mostActiveWeekday.label} (${mostActiveWeekday.activeDays} días activos)` : "-"}.`,
        isEn
          ? `Recorded ratings: ${usefulRatedDays}.`
          : `Valoraciones registradas: ${usefulRatedDays}.`
      ])}
      ${renderAdvancedCard(isEn ? "Risks & Alerts" : "Riesgos", [
        highestRisk
          ? (isEn
              ? `Highest risk: ${highestRisk.name} (${App.Utils.formatNumber(highestRisk.score)}/100), ${highestRisk.riskReason}.`
              : `Mayor riesgo: ${highestRisk.name} (${App.Utils.formatNumber(highestRisk.score)}/100), ${highestRisk.riskReason}.`)
          : (isEn ? `No ${subPlural.toLowerCase()} to evaluate.` : `No hay ${subPlural.toLowerCase()} para evaluar.`),
        bestCovered
          ? (isEn
              ? `Best covered: ${bestCovered.name} (${App.Utils.formatNumber(bestCovered.coverage)}% of target).`
              : `Mejor cubierta: ${bestCovered.name} (${App.Utils.formatNumber(bestCovered.coverage)}% del objetivo estimado).`)
          : (isEn ? `Untouched ${subPlural.toLowerCase()}: ${neglectedSubjects}.` : `${subPlural} sin tocar: ${neglectedSubjects}.`),
        isEn
          ? `${highRiskCount} ${subPlural.toLowerCase()} in high risk; ${overdueTasks} linked overdue tasks.`
          : `${highRiskCount} ${subPlural.toLowerCase()} en riesgo alto; ${overdueTasks} tareas atrasadas vinculadas.`
      ])}
      ${renderAdvancedCard(isEn ? "Actual Preparation" : "Preparación real", [
        isEn
          ? `${App.Utils.formatNumber(averageCoverage)}% average coverage against target hours.`
          : `${App.Utils.formatNumber(averageCoverage)}% de cobertura media frente al objetivo estimado de horas.`,
        isEn
          ? `${pendingLinkedTasks} pending tasks are linked to a ${subSingular.toLowerCase()}; ${overdueTasks} are already overdue.`
          : `${pendingLinkedTasks} tareas pendientes están vinculadas a una ${subSingular.toLowerCase()}; ${overdueTasks} ya van atrasadas.`,
        leastRecentSubject
          ? (isEn
              ? `Longest time without study: ${leastRecentSubject.name} (${formatDaysSinceStudy(leastRecentSubject.daysSinceLastStudy, isEn)}).`
              : `Más tiempo sin tocar: ${leastRecentSubject.name} (${formatDaysSinceStudy(leastRecentSubject.daysSinceLastStudy, isEn)}).`)
          : (isEn ? "Not enough study history yet." : "Todavía no hay historial suficiente de estudio.")
      ])}
      ${renderAdvancedCard(isEn ? "Action Signals" : "Señales para actuar", [
        highestRisk
          ? (isEn
              ? `Recommended priority: ${highestRisk.name} — ${getRiskActionText(highestRisk, isEn)}.`
              : `Prioridad recomendada: ${highestRisk.name} — ${getRiskActionText(highestRisk, isEn)}.`)
          : (isEn ? `Log hours or events to get recommendations.` : `Registra horas o eventos para obtener recomendaciones.`),
        highestRisk?.recentHours > 0
          ? (isEn
              ? `${highestRisk.name} accumulated ${App.Utils.formatTime(highestRisk.recentHours)} in the last 14 days.`
              : `${highestRisk.name} acumula ${App.Utils.formatTime(highestRisk.recentHours)} en los últimos 14 días.`)
          : (isEn ? "No subject has recent recorded activity." : "Ninguna asignatura tiene actividad reciente registrada."),
        isEn
          ? `Score balances urgency, coverage, tasks, inactivity and difficulty; not just an hours counter.`
          : `La puntuación combina urgencia, cobertura, tareas, inactividad y dificultad; no es solo un contador de horas.`
      ])}
      ${deepMetrics ? renderAdvancedCard(isEn ? "Deep Analysis" : "Análisis Profundo", [
        isEn
          ? `Weekly trend: ${deepMetrics.weekDelta > 0 ? '+' : ''}${App.Utils.formatTime(deepMetrics.weekDelta)} vs previous week.`
          : `Tendencia semanal: ${deepMetrics.weekDelta > 0 ? '+' : ''}${App.Utils.formatTime(deepMetrics.weekDelta)} respecto a la semana anterior.`,
        isEn
          ? `Regularity index: ${App.Utils.formatNumber(deepMetrics.regularityIndex)}/100 (deviation vs mean).`
          : `Índice de regularidad: ${App.Utils.formatNumber(deepMetrics.regularityIndex)}/100 (desviación vs media).`,
        isEn
          ? `Energy/hours correlation: ${App.Utils.formatTime(deepMetrics.avgHigh)}/day (high mood) vs ${App.Utils.formatTime(deepMetrics.avgLow)}/day (low mood).`
          : `Correlación ánimo/horas: ${App.Utils.formatTime(deepMetrics.avgHigh)}/día (ánimo alto) vs ${App.Utils.formatTime(deepMetrics.avgLow)}/día (ánimo bajo).`,
        `${isEn ? "Projection:" : "Proyección:"} ${deepMetrics.projectionText}.`,
        isEn
          ? `Diversification index: ${App.Utils.formatNumber(deepMetrics.diversification)}% active items used.`
          : `Índice de diversificación: ${App.Utils.formatNumber(deepMetrics.diversification)}% de elementos activos usados.`,
        isEn
          ? `Sequential patterns: ${App.Utils.formatNumber(deepMetrics.avgGap)} days average gap between active days.`
          : `Patrones secuenciales: ${App.Utils.formatNumber(deepMetrics.avgGap)} días de pausa de media entre días activos.`,
        isEn
          ? `Daily goal (${deepMetrics.goal}h): Reached on ${App.Utils.formatNumber(deepMetrics.goalProgress)}% of days.`
          : `Objetivo diario (${deepMetrics.goal}h): Alcanzado el ${App.Utils.formatNumber(deepMetrics.goalProgress)}% de los días.`,
        isEn
          ? `Global performance score: ${App.Utils.formatNumber(deepMetrics.globalScore)}/100.`
          : `Puntuación global de rendimiento: ${App.Utils.formatNumber(deepMetrics.globalScore)}/100.`
      ]) : ''}
    </div>
    <div class="advanced-lists">
      ${renderRankingList(isEn ? `${subPlural} Ranking` : `Ranking de ${subPlural.toLowerCase()}`, subjectRanking.map((item) => ({
        label: item.name,
        meta: `${isEn ? "Diff." : "Dif."} ${item.difficulty}`,
        value: App.Utils.formatTime(item.total)
      })))}
      ${renderRankingList(isEn ? `${hobPlural} Ranking` : `Ranking de ${hobPlural.toLowerCase()}`, trackRanking.map((item) => ({
        label: item.label,
        meta: `${item.activeDays} ${isEn ? "days" : "días"}`,
        value: App.Utils.formatTime(item.total)
      })))}
      ${renderRankingList(isEn ? "Days of the Week" : "Días de la semana", weekdayStudyRanking.map((item) => ({
        label: item.label,
        meta: `${item.studyActiveDays} ${isEn ? `with ${subPlural.toLowerCase()}` : `con ${subPlural.toLowerCase()}`}`,
        value: App.Utils.formatTime(item.total)
      })))}
      ${renderRankingList(isEn ? `${subPlural} by Weighted Load` : `${subPlural} por carga ponderada`, weightedSubjectRanking
        .map((item) => ({
          label: item.name,
          meta: `${isEn ? "Diff." : "Dif."} ${item.difficulty}`,
          value: App.Utils.getTimeEntryMode() === "hours-minutes" ? App.Utils.formatTime(item.weighted) : `${App.Utils.formatNumber(item.weighted)} ${isEn ? "load" : "carga"}`
        })))}
      ${renderRankingList(isEn ? `${subPlural} Risk` : `Riesgo de ${subPlural.toLowerCase()}`, riskRanking.map((item) => ({
        label: item.name,
        meta: `${item.riskReason} · ${App.Utils.formatTime(item.total)}/${App.Utils.formatTime(item.targetHours)} · ${item.pendingTasks} ${isEn ? "pending" : "pendientes"}`,
        value: `${App.Utils.formatNumber(item.score)}/100`
      })))}
    </div>
    <div class="advanced-card advanced-wide">
      <h3>${isEn ? "Quick Takeaways" : "Lectura rápida"}</h3>
      <ul>${buildImprovementTips(stats, subjectRanking, trackRanking, studyShare, isEn).map((tip) => `<li>${App.Utils.escapeHtml(tip)}</li>`).join("")}</ul>
    </div>
  `;
}

function renderAdvancedCard(title, lines) {
  return `
    <article class="advanced-card">
      <h3>${App.Utils.escapeHtml(title)}</h3>
      ${lines.map((line) => `<p>${App.Utils.escapeHtml(line)}</p>`).join("")}
    </article>
  `;
}

function renderRankingList(title, rows) {
  const content = rows.length
    ? rows.map((row, index) => `
        <li>
          <span><b>#${index + 1}</b> ${App.Utils.escapeHtml(row.label)} <small>${App.Utils.escapeHtml(row.meta)}</small></span>
          <strong>${App.Utils.escapeHtml(row.value)}</strong>
        </li>
      `).join("")
    : `<li><span>Sin datos configurados</span><strong>-</strong></li>`;

  return `
    <article class="advanced-card">
      <h3>${App.Utils.escapeHtml(title)}</h3>
      <ol class="advanced-ranking">${content}</ol>
    </article>
  `;
}

function calculateDeepMetrics(stats) {
  const keys = stats.keys || [];
  const daysCount = keys.length;
  if (daysCount === 0) return null;

  // 1. Weekly trends (Tendencias semanales)
  let currentWeekHours = 0;
  let previousWeekHours = 0;
  const last7Keys = keys.slice(-7);
  const prev7Keys = keys.slice(-14, -7);
  last7Keys.forEach(k => currentWeekHours += getDayTotal(k));
  prev7Keys.forEach(k => previousWeekHours += getDayTotal(k));
  const weekDelta = currentWeekHours - previousWeekHours;

  // 2. Regularity index (Índice de regularidad)
  const meanHours = stats.totalHours / Math.max(1, daysCount);
  let variance = 0;
  keys.forEach(k => {
    const h = getDayTotal(k);
    variance += Math.pow(h - meanHours, 2);
  });
  variance /= Math.max(1, daysCount);
  const sd = Math.sqrt(variance);
  const regularityIndex = meanHours > 0 ? Math.max(0, Math.min(100, 100 - (sd / meanHours * 100))) : 0;

  // 3. Mood-to-hours correlation (Correlación ánimo/horas)
  let highMoodHours = 0, highMoodDays = 0;
  let lowMoodHours = 0, lowMoodDays = 0;
  keys.forEach(k => {
    const day = App.State.state.days[k];
    const rating = day ? Number(day.rating) : 0;
    if (rating >= 4) {
      highMoodHours += getDayTotal(k);
      highMoodDays++;
    } else if (rating > 0 && rating <= 2) {
      lowMoodHours += getDayTotal(k);
      lowMoodDays++;
    }
  });
  const avgHigh = highMoodDays ? highMoodHours / highMoodDays : 0;
  const avgLow = lowMoodDays ? lowMoodHours / lowMoodDays : 0;

  // 4. Projections (Proyecciones)
  const isEn = App.I18n && typeof App.I18n.getCurrentLanguage === "function" && App.I18n.getCurrentLanguage() === "en";
  const { currentPeriod } = getActiveStatsContext();
  let projectionText = "N/A";
  if (currentPeriod && currentPeriod.startDate && currentPeriod.endDate) {
    const totalDays = Math.max(1, Math.round((new Date(currentPeriod.endDate) - new Date(currentPeriod.startDate)) / (1000 * 60 * 60 * 24)) + 1);
    const projected = meanHours * totalDays;
    projectionText = isEn ? `${App.Utils.formatTime(projected)} by end of period` : `${App.Utils.formatTime(projected)} al final del periodo`;
  } else {
    projectionText = isEn ? `${App.Utils.formatTime(meanHours * 30)} (next 30 days)` : `${App.Utils.formatTime(meanHours * 30)} (próximos 30 días)`;
  }

  // 5. Diversification index (Índice de diversificación)
  const activeCount = (stats.activeSubjects?.length || 0) + (stats.activeTracks?.length || 0);
  let usedCount = 0;
  (stats.activeSubjects || []).forEach(s => { if (stats.totalsBySubject[s.name] > 0) usedCount++; });
  (stats.activeTracks || []).forEach(t => { if (stats.totalsByTrack[t.key] > 0) usedCount++; });
  const diversification = activeCount > 0 ? (usedCount / activeCount) * 100 : 0;

  // 6. Sequential patterns (Patrones secuenciales)
  let gapDays = [];
  let currentGap = 0;
  keys.forEach(k => {
    if (getDayTotal(k) > 0) {
      if (currentGap > 0) gapDays.push(currentGap);
      currentGap = 0;
    } else {
      currentGap++;
    }
  });
  const avgGap = gapDays.length ? gapDays.reduce((a, b) => a + b, 0) / gapDays.length : 0;

  // 7. Configurable daily goals (Objetivos diarios configurables)
  const goal = App.State.state.settings.dailyGoal || 0;
  let goalMetDays = 0;
  if (goal > 0) {
    keys.forEach(k => {
      if (getDayTotal(k) >= goal) goalMetDays++;
    });
  }
  const goalProgress = goal > 0 ? (goalMetDays / daysCount) * 100 : 0;

  // 8. Global performance score (Puntuación global de rendimiento)
  const score = (goal > 0 ? goalProgress * 0.3 : 30) + (regularityIndex * 0.3) + (diversification * 0.2) + (avgHigh >= avgLow ? 20 : 10);
  const globalScore = Math.min(100, Math.max(0, score));

  return {
    weekDelta,
    currentWeekHours,
    previousWeekHours,
    regularityIndex,
    avgHigh,
    avgLow,
    projectionText,
    diversification,
    avgGap,
    goal,
    goalMetDays,
    goalProgress,
    globalScore
  };
}

function getMostConsistentTrackText(trackRanking, isEn = false) {
  const best = trackRanking.slice().sort((a, b) => b.activeDays - a.activeDays || b.total - a.total)[0];
  if (!best || best.activeDays <= 0) return isEn ? "no consistency recorded yet" : "todavía no hay constancia registrada";
  return `${best.label} (${best.activeDays} ${isEn ? "days" : "días"})`;
}

function buildSubjectRiskRanking(subjectRanking, statsKeys = []) {
  const todayKey = App.Utils.getTodayDateKey();
  return subjectRanking
    .map((subject) => {
      const upcomingEvents = getUpcomingLinkedEvents(subject.name, todayKey);
      const closestEvent = upcomingEvents[0] || null;

      let urgency = 10;
      if (closestEvent) {
        let baseUrgency = 10;
        const days = closestEvent.daysUntil;
        if (days <= 1) baseUrgency = 100;
        else if (days <= 3) baseUrgency = 90;
        else if (days <= 7) baseUrgency = 75;
        else if (days <= 14) baseUrgency = 50;
        else if (days <= 30) baseUrgency = 25;
        
        let typeWeight = 0.5;
        if (closestEvent.type === "exam") typeWeight = 1.0;
        else if (closestEvent.type === "deadline") typeWeight = 0.9;
        else if (closestEvent.type === "project") typeWeight = 0.8;
        else if (closestEvent.type === "review") typeWeight = 0.7;

        urgency = baseUrgency * typeWeight;
      }

      const difficultyScore = subject.difficulty * 20;

      const targetHours = Math.max(4, subject.difficulty * 5);
      const coverage = Math.min(140, (subject.total / targetHours) * 100);
      const missingRatio = Math.max(0, 1 - subject.total / targetHours);
      const dedicationScore = missingRatio * 100;
      const subjectTasks = ((App.State.state?.checklistTasks) || []).filter((task) => (
        task.linkType === "subject" && App.Utils.normalizeSearchText(task.linkKey) === App.Utils.normalizeSearchText(subject.name)
      ));
      const pendingSubjectTasks = subjectTasks.filter((task) => !task.completed);
      const overdueSubjectTasks = pendingSubjectTasks.filter((task) => task.dueDate && task.dueDate < todayKey);
      const dueSoonSubjectTasks = pendingSubjectTasks.filter((task) => {
        if (!task.dueDate || task.dueDate < todayKey) return false;
        const daysUntil = Math.round((App.Utils.parseKey(task.dueDate) - App.Utils.parseKey(todayKey)) / 86400000);
        return daysUntil <= 7;
      });
      const taskPressure = Math.min(100, pendingSubjectTasks.reduce((total, task) => total + (task.difficulty || 3) * 10, 0) + overdueSubjectTasks.length * 15);
      const studyHistory = getSubjectStudyHistory(subject.name, statsKeys, todayKey);
      const inactivityScore = studyHistory.daysSinceLastStudy === null
        ? 100
        : Math.min(100, studyHistory.daysSinceLastStudy * 8);
      const recentActivityScore = studyHistory.recentHours > 0 ? 0 : 35;

      // La urgencia pesa más cuando hay un evento próximo; la cobertura y las tareas
      // evitan que una asignatura parezca segura solo por acumular muchas horas antiguas.
      const score = Math.min(100, Math.max(0,
        urgency * 0.32 +
        dedicationScore * 0.25 +
        taskPressure * 0.20 +
        inactivityScore * 0.13 +
        difficultyScore * 0.07 +
        recentActivityScore * 0.03
      ));

      const riskData = {
        ...subject,
        score,
        targetHours,
        coverage,
        exam: closestEvent,
        examText: formatRiskEventText(closestEvent),
        pendingTasks: pendingSubjectTasks.length,
        overdueTasks: overdueSubjectTasks.length,
        dueSoonTasks: dueSoonSubjectTasks.length,
        taskPressure,
        studyDays: studyHistory.studyDays,
        recentHours: studyHistory.recentHours,
        daysSinceLastStudy: studyHistory.daysSinceLastStudy
      };
      riskData.riskReason = getSubjectRiskReason(riskData);

      return riskData;
    })
    .sort((a, b) => {
      const aDays = a.exam ? a.exam.daysUntil : Number.POSITIVE_INFINITY;
      const bDays = b.exam ? b.exam.daysUntil : Number.POSITIVE_INFINITY;
      return b.score - a.score || aDays - bDays || b.difficulty - a.difficulty;
    });
}

function getSubjectStudyHistory(subjectName, statsKeys, todayKey) {
  const keys = Array.isArray(statsKeys) ? statsKeys : [];
  const studyDays = keys.filter((key) => Number(App.State.state.days[key]?.subjects?.[subjectName]) > 0);
  const recentStart = new Date(App.Utils.parseKey(todayKey).getTime() - 13 * 86400000);
  const recentHours = keys.reduce((total, key) => {
    if (App.Utils.parseKey(key) < recentStart) return total;
    return total + Number(App.State.state.days[key]?.subjects?.[subjectName] || 0);
  }, 0);
  const lastStudyKey = studyDays[studyDays.length - 1] || null;
  const daysSinceLastStudy = lastStudyKey
    ? Math.max(0, Math.round((App.Utils.parseKey(todayKey) - App.Utils.parseKey(lastStudyKey)) / 86400000))
    : null;

  return {
    studyDays: studyDays.length,
    recentHours,
    daysSinceLastStudy
  };
}

function getSubjectRiskReason(item) {
  const isEn = App.I18n && typeof App.I18n.getCurrentLanguage === "function" && App.I18n.getCurrentLanguage() === "en";
  if (item.exam && item.exam.daysUntil <= 7) return `${item.examText}; ${App.Utils.formatNumber(item.coverage)}% ${isEn ? "covered" : "cubierto"}`;
  if (item.overdueTasks > 0) return isEn ? `${item.overdueTasks} overdue task${item.overdueTasks === 1 ? "" : "s"}` : `${item.overdueTasks} tarea${item.overdueTasks === 1 ? "" : "s"} atrasada${item.overdueTasks === 1 ? "" : "s"}`;
  if (item.coverage < 50) return isEn ? `${App.Utils.formatNumber(item.coverage)}% of hours goal` : `${App.Utils.formatNumber(item.coverage)}% del objetivo de horas`;
  if (item.daysSinceLastStudy !== null && item.daysSinceLastStudy >= 7) return `${formatDaysSinceStudy(item.daysSinceLastStudy, isEn)}`;
  if (item.pendingTasks > 0) return isEn ? `${item.pendingTasks} pending task${item.pendingTasks === 1 ? "" : "s"}` : `${item.pendingTasks} tarea${item.pendingTasks === 1 ? "" : "s"} pendiente${item.pendingTasks === 1 ? "" : "s"}`;
  return isEn ? `${item.examText}; difficulty ${item.difficulty}/5` : `${item.examText}; dificultad ${item.difficulty}/5`;
}

function formatDaysSinceStudy(days, isEn = false) {
  if (days === 0) return isEn ? "studied today" : "estudiada hoy";
  if (days === 1) return isEn ? "1 day without study" : "1 día sin estudiar";
  return isEn ? `${days} days without study` : `${days} días sin estudiar`;
}

function getRiskActionText(item, isEn = false) {
  if (item.exam && item.exam.daysUntil <= 7) return isEn ? `prioritize a session before your ${item.examText}` : `prioriza una sesión antes de su ${item.examText}`;
  if (item.overdueTasks > 0) return isEn ? `resolve its ${item.overdueTasks} overdue tasks first` : `resuelve primero sus ${item.overdueTasks} tareas atrasadas`;
  if (item.coverage < 50) return isEn ? `bring hours closer to target of ${App.Utils.formatTime(item.targetHours)}` : `acerca sus horas al objetivo de ${App.Utils.formatTime(item.targetHours)}`;
  if (item.daysSinceLastStudy !== null && item.daysSinceLastStudy >= 7) return isEn ? `resume a session to break inactivity` : `retoma una sesión para romper la pausa`;
  return isEn ? "maintain a brief session and check pending tasks" : "mantén una sesión breve y revisa sus tareas pendientes";
}

function getUpcomingLinkedEvents(subjectName, fromKey = App.Utils.getTodayDateKey()) {
  const matches = [];
  const allEventDates = new Set([...Object.keys(App.State.events), ...Object.keys(App.State.state.days || {})]);
  for (const key of allEventDates) {
    if (key < fromKey) continue;
    const dayEvents = [
      ...App.Calendar.getVisibleStaticEvents(key).map(({ event }) => event),
      ...(App.State.state.days[key]?.customEvents || [])
    ];
    for (const event of dayEvents) {
      let isMatch = false;
      if (event.subjectName) {
        isMatch = App.Utils.normalizeSearchText(event.subjectName) === App.Utils.normalizeSearchText(subjectName);
      } else {
        isMatch = App.Tasks.eventMatchesSubject(event.text, subjectName);
      }

      if (isMatch) {
        const daysUntil = Math.max(0, Math.round((App.Utils.parseKey(key) - App.Utils.parseKey(fromKey)) / 86400000));
        matches.push({
          key,
          type: event.type,
          text: event.text,
          daysUntil
        });
      }
    }
  }
  return matches.sort((a, b) => a.daysUntil - b.daysUntil);
}

function formatRiskEventText(event) {
  const isEn = App.I18n && typeof App.I18n.getCurrentLanguage === "function" && App.I18n.getCurrentLanguage() === "en";
  if (!event) return isEn ? "no upcoming events" : "sin eventos próximos";
  const typeText = event.type === "exam" ? (isEn ? "exam" : "examen") : (event.type === "deadline" ? (isEn ? "deadline" : "entrega") : (isEn ? "event" : "evento"));
  if (event.daysUntil === 0) return isEn ? `${typeText} today` : `${typeText} hoy`;
  if (event.daysUntil === 1) return isEn ? `${typeText} tomorrow` : `${typeText} mañana`;
  return isEn ? `${typeText} in ${event.daysUntil} days` : `${typeText} en ${event.daysUntil} días`;
}

function getWeekdayStats(keys) {
  const isEn = App.I18n && typeof App.I18n.getCurrentLanguage === "function" && App.I18n.getCurrentLanguage() === "en";
  const labels = isEn
    ? ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    : ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const stats = labels.map((label) => ({ label, total: 0, study: 0, hobbies: 0, activeDays: 0, studyActiveDays: 0, dayCount: 0 }));

  for (const key of keys) {
    const index = App.Utils.parseKey(key).getDay();
    const study = getStudyTotal(key);
    const hobbies = App.Tracker.getTrackTotal(key);
    const total = study + hobbies;
    stats[index].dayCount++;
    stats[index].total += total;
    stats[index].study += study;
    stats[index].hobbies += hobbies;
    if (total > 0) stats[index].activeDays++;
    if (study > 0) stats[index].studyActiveDays++;
  }

  return [stats[1], stats[2], stats[3], stats[4], stats[5], stats[6], stats[0]].map((row) => ({
    ...row,
    activeCount: row.activeDays,
    avg: row.dayCount > 0 ? row.total / row.dayCount : 0,
    avgActive: row.activeDays > 0 ? row.total / row.activeDays : 0
  }));
}

function buildImprovementTips(stats, subjectRanking, trackRanking, studyShare, isEn = false) {
  const subPlural = App.State.state.settings.subjectsLabelPlural || (isEn ? "Subjects" : "Asignaturas");
  const subSingular = App.State.state.settings.subjectsLabelSingular || (isEn ? "Subject" : "Asignatura");
  const hobPlural = App.State.state.settings.hobbiesLabelPlural || (isEn ? "Hobbies" : "Hobbies");
  const hobSingular = App.State.state.settings.hobbiesLabelSingular || (isEn ? "Hobby" : "Hobby");

  const tips = [];
  const lowSubjects = subjectRanking.filter((item) => item.total === 0).slice(0, 2);
  const topSubject = subjectRanking[0];
  const topTrack = trackRanking[0];
  const touchedSubjects = subjectRanking.filter((item) => item.total > 0).length;
  const heavyDifficultyWithoutTime = subjectRanking
    .filter((item) => item.difficulty >= 4 && item.total < Math.max(1, stats.totalStudy / Math.max(1, subjectRanking.length) * 0.5))
    .slice(0, 2);

  if (lowSubjects.length) {
    tips.push(isEn
      ? `${subPlural} with 0 hours: ${lowSubjects.map((item) => item.name).join(", ")}. Dedicating even a brief block helps keep them on track.`
      : `${subPlural} sin horas: ${lowSubjects.map((item) => item.name).join(", ")}. Conviene meterles aunque sea un bloque corto para que no desaparezcan del radar.`);
  }

  if (heavyDifficultyWithoutTime.length) {
    tips.push(isEn
      ? `High difficulty ${subPlural.toLowerCase()} with low dedicated time (${heavyDifficultyWithoutTime.map((item) => item.name).join(", ")}). Prioritize them before backlogs grow.`
      : `Hay ${subPlural.toLowerCase()} difíciles con poco peso (${heavyDifficultyWithoutTime.map((item) => item.name).join(", ")}). Priorízalas antes de que se acumulen.`);
  }

  if (topSubject && stats.totalStudy > 0 && topSubject.total / stats.totalStudy > 0.45) {
    tips.push(isEn
      ? `${topSubject.name} holds too much share. Unless an exam or deadline is imminent, balance time to avoid neglecting other areas.`
      : `${topSubject.name} concentra demasiado estudio. Si no es por un examen o entrega cercana, reparte algo más para evitar abandonar el resto.`);
  }

  if (subjectRanking.length && touchedSubjects / subjectRanking.length < 0.6) {
    tips.push(isEn
      ? `You have only touched ${touchedSubjects}/${subjectRanking.length} ${subPlural.toLowerCase()}. A steady weekly rotation yields better overall control.`
      : `Solo has tocado ${touchedSubjects}/${subjectRanking.length} ${subPlural.toLowerCase()}. Un reparto mínimo semanal puede darte mejor control del calendario.`);
  }

  if (studyShare < 60 && stats.totalHours > 0) {
    tips.push(isEn
      ? `The proportion of ${subPlural.toLowerCase()} is below 60%. If in an intensive phase, increase study focus or separate hobbies from study days.`
      : `El peso de ${subPlural.toLowerCase()} está por debajo del 60%. Si estás en periodo fuerte, sube el foco académico o separa mejor hobbies de días de estudio.`);
  } else if (studyShare > 90 && stats.totalTracks > 0) {
    tips.push(isEn
      ? `Schedule is heavily skewed towards ${subPlural.toLowerCase()}. Keeping some ${hobPlural.toLowerCase()} time sustains long-term momentum without burnout.`
      : `El calendario está muy cargado hacia ${subPlural.toLowerCase()}. Mantener algo de ${hobPlural.toLowerCase()} puede ayudar a sostener ritmo sin quemarte.`);
  }

  if (topTrack && topTrack.total > 0) {
    tips.push(isEn
      ? `Your most active ${hobSingular.toLowerCase()} is ${topTrack.label}. Use it as a balance indicator: rest is vital, but ensure it aligns with your goals.`
      : `Tu ${hobSingular.toLowerCase()} más presente es ${topTrack.label}. Úsalo como indicador de equilibrio: muchas horas ahí pueden ser descanso útil o una fuga, según la semana.`);
  }

  if (stats.inactiveDays > stats.activeDays && stats.totalHours > 0) {
    tips.push(isEn
      ? `More inactive days than active ones. A small daily minimum of 25-30 min boosts continuity without needing massive study days.`
      : `Hay más días sin actividad que activos. Una meta mínima diaria de 25-30 minutos puede mejorar continuidad sin depender de días enormes.`);
  }

  if (stats.ratedDays < Math.max(3, stats.activeDays / 4)) {
    tips.push(isEn
      ? `Few daily ratings recorded. Scoring more days helps cross-reference hours with true performance and energy levels.`
      : `Hay pocas valoraciones del día. Puntuar más días ayuda a cruzar horas con sensación real de rendimiento.`);
  }

  if (!tips.length) {
    tips.push(isEn
      ? `Time distribution is well balanced. Next step: compare daily ratings with recorded hours to discover your optimal working day.`
      : `El reparto está razonablemente equilibrado. El siguiente paso útil es comparar valoración diaria con horas para detectar qué tipo de día te funciona mejor.`);
  }

  return tips;
}

function getDayTotal(key) {
  const study = getStudyTotal(key);
  const track = App.Tracker?.getTrackTotal ? App.Tracker.getTrackTotal(key) : 0;
  return study + track;
}

function getStudyTotal(key) {
  const day = App.DayPanel?.ensureDay ? App.DayPanel.ensureDay(key) : (App.State?.state?.days?.[key] || {});
  const subjects = App.State?.subjects || [];
  return subjects.reduce((sum, subject) => sum + (Number(day.subjects?.[subject.name]) || 0), 0);
}

function areConsecutiveCalendarDays(earlierKey, laterKey) {
  if (!earlierKey || !laterKey) return false;
  const d1 = new Date(earlierKey + "T00:00:00");
  const d2 = new Date(laterKey + "T00:00:00");
  const diffDays = Math.round((d2.getTime() - d1.getTime()) / 86400000);
  return diffDays === 1;
}

function getPrecedingDateKey(dateKey, daysBack = 1) {
  const d = new Date(dateKey + "T00:00:00");
  d.setDate(d.getDate() - daysBack);
  return App.Utils.toDateKey ? App.Utils.toDateKey(d) : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function calculateStreakMetrics(keys = [], endKey = App.Utils.getTodayDateKey(), isHobbyMode = false, customThreshold = null) {
  const dailyGoal = Number(App.State.state?.settings?.dailyGoal) || 0;
  const rawThreshold = (customThreshold !== null && customThreshold !== undefined)
    ? Number(customThreshold)
    : (isHobbyMode ? (dailyGoal > 0 ? dailyGoal : 0.1) : (dailyGoal > 0 ? dailyGoal : 0.5));
  const threshold = Math.max(0.01, rawThreshold);

  const checkTotal = (key) => isHobbyMode
    ? (App.Tracker?.getTrackTotal ? App.Tracker.getTrackTotal(key) : 0)
    : getStudyTotal(key);
  const qualifies = (key) => {
    const tot = checkTotal(key);
    return tot > 0 && tot >= threshold;
  };

  const refKey = endKey || App.Utils.getTodayDateKey();
  const yesterdayKey = getPrecedingDateKey(refKey, 1);

  // 1. Current Streak with today-in-progress preservation
  const todayMet = qualifies(refKey);
  const yesterdayMet = qualifies(yesterdayKey);

  let currentStreak = 0;
  let startCheckKey = null;

  if (todayMet) {
    currentStreak = 1;
    startCheckKey = yesterdayKey;
  } else if (yesterdayMet) {
    // Today not completed yet, but yesterday met -> preserve streak from yesterday
    currentStreak = 1;
    startCheckKey = getPrecedingDateKey(yesterdayKey, 1);
  }

  if (startCheckKey) {
    let curr = startCheckKey;
    let safety = 10000;
    while (qualifies(curr) && safety-- > 0) {
      currentStreak++;
      curr = getPrecedingDateKey(curr, 1);
    }
  }

  // 2. All-time record streak across all recorded days and keys
  const candidateKeys = new Set(Array.isArray(keys) ? keys : []);
  if (App.State.state?.days) {
    for (const k of Object.keys(App.State.state.days)) {
      candidateKeys.add(k);
    }
  }
  const qualifyingDates = Array.from(candidateKeys)
    .filter(k => qualifies(k))
    .sort();

  let recordStreak = 0;
  let currentRun = 0;
  let currentRunStart = null;
  let bestRange = { startKey: null, endKey: null };

  for (let i = 0; i < qualifyingDates.length; i++) {
    const k = qualifyingDates[i];
    if (i === 0) {
      currentRun = 1;
      currentRunStart = k;
    } else {
      const prev = qualifyingDates[i - 1];
      if (areConsecutiveCalendarDays(prev, k)) {
        currentRun++;
      } else {
        currentRun = 1;
        currentRunStart = k;
      }
    }
    if (currentRun > recordStreak) {
      recordStreak = currentRun;
      bestRange = { startKey: currentRunStart, endKey: k };
    }
  }

  if (currentStreak > recordStreak) {
    recordStreak = currentStreak;
  }

  const streakRatio = recordStreak > 0 ? Math.min(100, Math.round((currentStreak / recordStreak) * 100)) : (currentStreak > 0 ? 100 : 0);

  // 3. 14-day chronological status history ending at refKey
  const history14d = [];
  const isEn = App.I18n?.getCurrentLanguage?.() === "en";
  for (let i = 13; i >= 0; i--) {
    const dKey = getPrecedingDateKey(refKey, i);
    const dayTotal = checkTotal(dKey);
    const dObj = new Date(dKey + "T00:00:00");
    const dayNum = dObj.getDay();
    const weekdayLetters = isEn ? ["Su", "M", "Tu", "W", "Th", "F", "Sa"] : ["D", "L", "M", "X", "J", "V", "S"];
    history14d.push({
      dateKey: dKey,
      total: Math.round(dayTotal * 10) / 10,
      met: dayTotal >= threshold,
      threshold,
      isToday: i === 0,
      weekday: weekdayLetters[dayNum],
      shortDate: App.Utils.formatShortDate ? App.Utils.formatShortDate(dKey) : dKey.slice(5)
    });
  }

  return {
    currentStreak,
    recordStreak,
    bestRange,
    threshold,
    todayMet,
    streakRatio,
    history14d
  };
}

function calculateCurrentStreak(keys, endKey = App.Utils.getTodayDateKey(), isHobbyMode = false, customThreshold = null) {
  return calculateStreakMetrics(keys, endKey, isHobbyMode, customThreshold).currentStreak;
}

function calculateStudyVelocity(keys = [], activeSubjects = [], currentPeriod = null, endKey = App.Utils.getTodayDateKey()) {
  const refKey = endKey || App.Utils.getTodayDateKey();
  const dailyGoal = Number(App.State.state?.settings?.dailyGoal) || 0;
  const subjects = activeSubjects.length ? activeSubjects : (App.State.subjects || []);

  // 1. Rolling 7-day velocity V_real
  let last7DaysHours = 0;
  for (let i = 0; i < 7; i++) {
    const dKey = getPrecedingDateKey(refKey, i);
    last7DaysHours += getStudyTotal(dKey);
  }
  const elapsedDays = Math.max(1, keys.length);
  let totalPeriodStudy = 0;
  keys.forEach(k => { totalPeriodStudy += getStudyTotal(k); });
  const velocityReal = Math.round(last7DaysHours * 10) / 10;

  // 2. Recommended target weekly pace V_target
  let examTargetPace = 0;
  const upcomingExams = [];
  const subjectGoals = App.State.state?.settings?.subjectGoals || {};
  const hasAnyExplicitGoal = subjects.some(sub => Number(subjectGoals[sub.name]) > 0);

  subjects.forEach(sub => {
    const diff = (App.State.state?.settings?.subjectDifficulty && App.Tasks?.getSubjectDifficulty)
      ? (App.Tasks.getSubjectDifficulty(sub.name) || 3)
      : (sub.difficulty || 3);
    const explicitGoal = Number(subjectGoals[sub.name]) || 0;
    const targetHours = explicitGoal > 0 ? explicitGoal : diff * 10;

    let logged = 0;
    keys.forEach(k => {
      logged += Number(App.State.state.days[k]?.subjects?.[sub.name]) || 0;
    });
    const remainingHours = Math.max(0, targetHours - logged);

    const linked = getUpcomingLinkedEvents(sub.name, refKey);
    const closestExam = linked.find(e => e.type === "exam" || (e.text && /examen|exam|parcial|final/i.test(e.text)));
    if (closestExam) {
      const weeksUntil = Math.max(0.14, closestExam.daysUntil / 7);
      const weeklyPace = Math.round((remainingHours / weeksUntil) * 10) / 10;
      examTargetPace += weeklyPace;
      upcomingExams.push({
        subject: sub.name,
        examText: closestExam.text,
        daysUntil: closestExam.daysUntil,
        remainingHours: Math.round(remainingHours * 10) / 10,
        weeklyPace
      });
    } else if (remainingHours > 0 && (explicitGoal > 0 || dailyGoal <= 0)) {
      let remainingWeeks = hasAnyExplicitGoal ? 4 : 8;
      if (currentPeriod && currentPeriod.endDate && currentPeriod.endDate >= refKey) {
        const d1 = new Date(refKey + "T00:00:00");
        const d2 = new Date(currentPeriod.endDate + "T00:00:00");
        const days = Math.max(1, Math.round((d2.getTime() - d1.getTime()) / 86400000));
        remainingWeeks = Math.max(1, days / 7);
      }
      examTargetPace += Math.round((remainingHours / remainingWeeks) * 10) / 10;
    }
  });

  const dailyGoalPace = dailyGoal > 0 ? dailyGoal * 7 : 0;
  let targetPace = Math.max(dailyGoalPace, examTargetPace);
  if (targetPace <= 0) {
    targetPace = dailyGoal > 0 ? dailyGoal * 7 : 14.0;
  }
  targetPace = Math.round(targetPace * 10) / 10;

  const paceRatio = targetPace > 0 ? Math.round((velocityReal / targetPace) * 100) : 100;

  let daysRemaining = 30;
  if (currentPeriod && currentPeriod.endDate && currentPeriod.endDate >= refKey) {
    const d1 = new Date(refKey + "T00:00:00");
    const d2 = new Date(currentPeriod.endDate + "T00:00:00");
    daysRemaining = Math.max(0, Math.round((d2.getTime() - d1.getTime()) / 86400000));
  }
  const projectedHours = Math.round((totalPeriodStudy + (velocityReal / 7) * daysRemaining) * 10) / 10;

  let status = "optimal";
  if (paceRatio >= 100) status = "optimal";
  else if (paceRatio >= 75) status = "sustainable";
  else if (paceRatio >= 50) status = "lagging";
  else status = "critical";

  return {
    velocityReal,
    velocityWeekly: velocityReal,
    targetPace,
    targetWeekly: targetPace,
    paceRatio,
    paceRatioPct: paceRatio,
    projectedHours,
    projectedHoursCourse: projectedHours,
    isPaceOptimal: paceRatio >= 75,
    daysRemaining,
    totalPeriodStudy: Math.round(totalPeriodStudy * 10) / 10,
    status,
    upcomingExams
  };
}

function calculateLifeBalance(totalStudy = 0, totalsByTrack = {}, totalHours = 0) {
  let rechargeHours = 0;
  if (totalsByTrack && typeof totalsByTrack === "object") {
    for (const key of Object.keys(totalsByTrack)) {
      rechargeHours += Number(totalsByTrack[key]) || 0;
    }
  }
  const studyHours = Number(totalStudy) || 0;
  const combined = studyHours + rechargeHours;

  if (combined <= 0) {
    return {
      lbi: 50,
      lbiScore: 50,
      studyHours: 0,
      rechargeHours: 0,
      totalHours: 0,
      studyPct: 70,
      studyRatioPct: 70,
      rechargePct: 30,
      tracksRatioPct: 30,
      status: "empty"
    };
  }

  const studyPct = Math.round((studyHours / combined) * 100);
  const rechargePct = 100 - studyPct;
  const deviation = Math.abs(studyPct - 70);
  const lbi = Math.max(0, Math.min(100, Math.round(100 - deviation * 1.6)));

  let status = "moderate";
  if (combined < 3) {
    status = "low_activation";
  } else if (studyPct >= 60 && studyPct <= 78) {
    status = "optimal";
  } else if (studyPct > 80) {
    status = "burnout_risk";
  } else if (studyPct < 45) {
    status = "low_activation";
  } else {
    status = "moderate";
  }

  return {
    lbi,
    lbiScore: lbi,
    studyHours: Math.round(studyHours * 10) / 10,
    rechargeHours: Math.round(rechargeHours * 10) / 10,
    totalHours: Math.round(combined * 10) / 10,
    studyPct,
    studyRatioPct: studyPct,
    rechargePct,
    tracksRatioPct: rechargePct,
    status
  };
}

function calculateSubjectRadar(activeSubjects = [], totalsBySubject = {}, statsKeys = [], todayKey = App.Utils.getTodayDateKey()) {
  const subjects = activeSubjects.length ? activeSubjects : (App.State.subjects || []);
  const ranking = (subjects || []).map((subject) => ({
    name: subject.name,
    total: totalsBySubject[subject.name] || 0,
    difficulty: (App.State.state?.settings?.subjectDifficulty && App.Tasks?.getSubjectDifficulty)
      ? (App.Tasks.getSubjectDifficulty(subject.name) || 3)
      : (subject.difficulty || 3)
  }));
  const riskRanking = buildSubjectRiskRanking(ranking, statsKeys);

  const neglectedSubjects = riskRanking.filter((item) => (
    item.score >= 40 ||
    item.total === 0 ||
    (item.daysSinceLastStudy !== null && item.daysSinceLastStudy >= 5) ||
    (item.daysSinceLastStudy === null) ||
    (item.coverage < 50 && item.exam && item.exam.daysUntil <= 14)
  ));

  const neglectedCount = neglectedSubjects.length;
  const topRiskSubject = riskRanking[0] || null;

  let overallRiskLevel = "low";
  if (neglectedCount >= 2 || (topRiskSubject && topRiskSubject.score >= 70)) {
    overallRiskLevel = "high";
  } else if (neglectedCount === 1 || (topRiskSubject && topRiskSubject.score >= 40)) {
    overallRiskLevel = "medium";
  }

  return {
    neglectedCount,
    alertCount: neglectedCount,
    neglectedSubjects,
    topRiskSubject,
    highestRiskSubject: topRiskSubject ? topRiskSubject.name : null,
    highestRiskScore: topRiskSubject ? Math.round(topRiskSubject.score) : 0,
    overallRiskLevel,
    ranking: riskRanking,
    riskRanking
  };
}

function isHabitDayChecked(monthlyChecks, monthKey, habitId, dayNum) {
  if (!monthlyChecks || !monthKey || !habitId || !dayNum) return false;
  const parts = String(monthKey).split("-").map(Number);
  const padded = parts.length === 2 ? `${parts[0]}-${String(parts[1]).padStart(2, "0")}` : monthKey;
  const unpadded = parts.length === 2 ? `${parts[0]}-${parts[1]}` : monthKey;
  const checksForMonth = monthlyChecks[monthKey] || monthlyChecks[padded] || monthlyChecks[unpadded];
  if (!checksForMonth) return false;
  const hChecks = checksForMonth[habitId];
  if (!hChecks) return false;
  if (Array.isArray(hChecks)) return hChecks.includes(dayNum) || hChecks.includes(String(dayNum));
  if (typeof hChecks === "object") return Boolean(hChecks[dayNum]);
  return false;
}

function calculateTrackerPracticalMetrics(state) {
  const tracker = state?.routineTracker || App.State.state?.routineTracker || { habits: [], monthlyChecks: {} };
  const habits = tracker.habits || [];
  const monthlyChecks = tracker.monthlyChecks || {};
  const todayKey = App.Utils.getTodayDateKey();
  const currentMonth = todayKey.slice(0, 7);
  const [curYear, curMonthNum] = currentMonth.split("-").map(Number);
  const daysInMonth = new Date(curYear || 2026, curMonthNum || 1, 0).getDate();
  const currentDayNum = parseInt(todayKey.slice(8, 10), 10) || 1;
  const locale = App.I18n?.getLocale?.() || "es-ES";

  const isDateKeyChecked = (habitId, dKey) => {
    const m = dKey.slice(0, 7);
    const d = parseInt(dKey.slice(8, 10), 10);
    return isHabitDayChecked(monthlyChecks, m, habitId, d);
  };

  let totalHabitStreaks = 0;
  let maxHabitStreak = 0;
  const habitDetails = habits.map(h => {
    // Cross-month current streak (preserving yesterday if today not checked yet)
    const todayDone = isDateKeyChecked(h.id, todayKey);
    let offset = todayDone ? 0 : 1;
    let streak = 0;
    while (offset < 365) {
      const checkKey = getPrecedingDateKey(todayKey, offset);
      if (isDateKeyChecked(h.id, checkKey)) {
        streak++;
        offset++;
      } else {
        break;
      }
    }

    // Days since last check within last 60 days
    let daysSinceLast = null;
    for (let i = 0; i < 60; i++) {
      if (isDateKeyChecked(h.id, getPrecedingDateKey(todayKey, i))) {
        daysSinceLast = i;
        break;
      }
    }

    // Current month completed checks & proportional pace adherence
    let totalChecks = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      if (isHabitDayChecked(monthlyChecks, currentMonth, h.id, d)) totalChecks++;
    }
    const goal = Math.min(daysInMonth, Math.max(1, Number(h.goal) || (h.targetDaysPerWeek ? Math.round(h.targetDaysPerWeek * 4.3) : 20)));
    const expectedSoFar = Math.max(1, Math.round((goal / daysInMonth) * Math.min(daysInMonth, currentDayNum)));
    const adherence = Math.min(100, Math.round((totalChecks / expectedSoFar) * 100));
    const monthlyProgress = Math.min(100, Math.round((totalChecks / goal) * 100));

    totalHabitStreaks += streak;
    if (streak > maxHabitStreak) maxHabitStreak = streak;

    return {
      id: h.id,
      name: h.name,
      icon: h.emoji || h.icon || "⭐",
      streak,
      totalChecks,
      goal,
      expectedSoFar,
      adherence,
      monthlyProgress,
      daysSinceLast
    };
  });

  const avgStreak = habits.length ? Math.round((totalHabitStreaks / habits.length) * 10) / 10 : 0;
  const consistencyRatio = maxHabitStreak > 0 ? Math.min(100, Math.round((avgStreak / maxHabitStreak) * 100)) : 100;

  let weekChecks = 0;
  const history14d = [];
  for (let i = 13; i >= 0; i--) {
    const dKey = getPrecedingDateKey(todayKey, i);
    const dObj = App.Utils.parseKey(dKey);
    let doneCount = 0;
    habits.forEach(h => {
      if (isDateKeyChecked(h.id, dKey)) doneCount++;
    });
    if (i < 7) weekChecks += doneCount;
    history14d.push({
      dateKey: dKey,
      weekday: dObj.toLocaleDateString(locale, { weekday: "short" }).slice(0, 2).toUpperCase(),
      shortDate: `${dObj.getDate()}/${dObj.getMonth() + 1}`,
      doneCount,
      totalHabits: habits.length,
      ratio: habits.length > 0 ? Math.round((doneCount / habits.length) * 100) : 0,
      isToday: dKey === todayKey
    });
  }

  const totalTargetWeekly = habits.reduce((sum, h) => {
    if (h.targetDaysPerWeek) return sum + Number(h.targetDaysPerWeek);
    const goal = Math.min(daysInMonth, Math.max(1, Number(h.goal) || 20));
    return sum + Math.min(7, Math.max(1, Math.round((goal / daysInMonth) * 7)));
  }, 0);
  const rhythmRatio = totalTargetWeekly > 0 ? Math.round((weekChecks / totalTargetWeekly) * 100) : 100;

  const totalChecksAll = habitDetails.reduce((sum, h) => sum + h.totalChecks, 0);
  let balanceScore = 80;
  if (habits.length > 1 && totalChecksAll > 0) {
    const idealShare = 100 / habits.length;
    let sumDev = 0;
    habitDetails.forEach(h => {
      const share = (h.totalChecks / totalChecksAll) * 100;
      sumDev += Math.abs(share - idealShare);
    });
    balanceScore = Math.max(0, Math.min(100, Math.round(100 - (sumDev / 2))));
  } else if (!habits.length || totalChecksAll === 0) {
    balanceScore = habits.length === 0 ? 50 : 0;
  }

  const atRiskHabits = habitDetails.filter(h => h.adherence < 45 || (h.streak === 0 && (h.daysSinceLast === null || h.daysSinceLast >= 3)));

  return {
    consistency: {
      avgStreak,
      currentStreak: avgStreak,
      recordStreak: maxHabitStreak,
      maxStreak: maxHabitStreak,
      ratio: consistencyRatio,
      habits: habitDetails,
      history14d
    },
    rhythm: {
      weekChecks,
      velocityWeekly: weekChecks,
      targetWeekly: totalTargetWeekly,
      ratio: rhythmRatio,
      paceRatioPct: rhythmRatio,
      history14d
    },
    velocity: {
      weekChecks,
      velocityWeekly: weekChecks,
      targetWeekly: totalTargetWeekly,
      ratio: rhythmRatio,
      paceRatioPct: rhythmRatio,
      history14d
    },
    balance: {
      score: balanceScore,
      balanceScore,
      totalChecks: totalChecksAll,
      activeHabitsCount: habits.length,
      habits: habitDetails,
      history14d
    },
    radar: {
      neglectedCount: atRiskHabits.length,
      highestRiskSubject: atRiskHabits[0]?.name || null,
      atRiskHabits,
      allHabits: habitDetails,
      topAtRisk: atRiskHabits[0] || null,
      history14d
    }
  };
}

function getActiveStatsContext() {
  const { annualSubjects, periodSubjectsMap, annualTracks, periodTracksMap } = App.Settings.classifyConfigItems();
  const allPeriods = App.State.academicPeriods || [];

  let currentPeriod = null;
  let isVacation = false;

  if (App.State.selectedStatsPeriodId !== "all") {
    currentPeriod = allPeriods.find(p => p.id === App.State.selectedStatsPeriodId) || null;
  } else {
    currentPeriod = allPeriods.find(p => App.State.selectedDate >= p.startDate && App.State.selectedDate <= p.endDate) || null;
    if (!currentPeriod && allPeriods.length > 0) {
      isVacation = true; 
    }
  }

  const activeSubjects = App.State.subjects.filter(sub => {
    if (isVacation) return false; 
    if (annualSubjects.includes(sub.name)) return true; 
    if (currentPeriod) {
      const pIds = periodSubjectsMap[sub.name] || [];
      return pIds.includes(currentPeriod.id);
    }
    return true; 
  });

  const activeTracks = App.State.EXTRA_TRACKS.filter(trk => {
    if (annualTracks.includes(trk.key)) return true; 
    if (currentPeriod) {
      const pIds = periodTracksMap[trk.key] || [];
      return pIds.includes(currentPeriod.id);
    }
    if (isVacation) {
      return false; 
    }
    return true; 
  });

  return {
    currentPeriod,
    isVacation,
    activeSubjects,
    activeTracks,
    annualSubjects,
    annualTracks
  };
}

function getEffectiveStatsPeriod() {
  const { currentPeriod, isVacation } = getActiveStatsContext();
  if (currentPeriod) return { ...currentPeriod, isVacation: false };
  if (isVacation) {
    return {
      id: "vacation",
      name: "Vacaciones / Periodo no lectivo",
      startDate: App.Calendar.getCalendarStart(),
      endDate: App.Calendar.getCalendarEnd(),
      subjects: [],
      tracks: App.State.EXTRA_TRACKS.map(t => t.key),
      isVacation: true
    };
  }
  return null;
}

function getStatsRangeKeys() {
  const todayKey = App.Utils.getTodayDateKey();
  const rangeKeys = getDateRangeKeys().filter((key) => key <= todayKey);
  
  const firstRecordedKey = rangeKeys.find(hasRecordedDayData);
  if (!firstRecordedKey) return [];
  return rangeKeys.filter((key) => key >= firstRecordedKey);
}

function hasRecordedDayData(key) {
  const day = App.State.state.days[key];
  if (!day || typeof day !== "object") return false;

  const hasStudy = App.State.subjects.some((subject) => Number(day.subjects?.[subject.name]) > 0);
  const hasTrack = App.State.EXTRA_TRACKS.some((track) => Number(day.extra?.[track.key]) > 0 || Number(day[track.key]) > 0);
  const hasNotes = typeof day.notes === "string" && day.notes.trim().length > 0;
  const hasRating = Number(day.rating) > 0;
  const hasCustomEvents = Array.isArray(day.customEvents) && day.customEvents.length > 0;

  return hasStudy || hasTrack || hasNotes || hasRating || hasCustomEvents;
}

function getDateRangeKeys() {
  const keys = [];
  for (let date = App.Utils.parseKey(App.Calendar.getCalendarStart()); App.Utils.toDateKey(date) <= App.Calendar.getCalendarEnd(); date.setDate(date.getDate() + 1)) {
    keys.push(App.Utils.toDateKey(date));
  }
  return keys;
}

function getIntensityClass(total) {
  const [l1, l2, l3, l4] = App.State.state.settings.profile.intensityLevels;
  if (total >= l4) return "level-4";
  if (total >= l3) return "level-3";
  if (total >= l2) return "level-2";
  if (total >= l1) return "level-1";
  return "";
}

const HEATMAP_PALETTES = {
  emerald: ["#d9f4ef", "#96ddd4", "#3ba99e", "#0f766e"],
  github: ["#9be9a8", "#40c463", "#30a14e", "#216e39"],
  purple: ["#f2e8ff", "#d8b4fe", "#a855f7", "#7e22ce"],
  neon: ["#ecfeff", "#67e8f9", "#06b6d4", "#0891b2"],
  amber: ["#fef3c7", "#fde047", "#f59e0b", "#b45309"],
  cyberpunk: ["#fce7f3", "#f472b6", "#ec4899", "#be185d"]
};

const HEATMAP_PALETTES_DARK = {
  emerald: ["#064e3b", "#047857", "#059669", "#10b981"],
  github: ["#0e4429", "#006d32", "#26a641", "#39d353"],
  purple: ["#3b0764", "#581c87", "#7e22ce", "#a855f7"],
  neon: ["#083344", "#155e75", "#0891b2", "#06b6d4"],
  amber: ["#451a03", "#78350f", "#b45309", "#f59e0b"],
  cyberpunk: ["#500724", "#831843", "#be185d", "#ec4899"]
};

const HEATMAP_PALETTES_OLED = {
  emerald: ["#032b20", "#064e3b", "#047857", "#059669"],
  github: ["#072617", "#0e4429", "#006d32", "#1b7c35"],
  purple: ["#23043d", "#3b0764", "#581c87", "#7e22ce"],
  neon: ["#041f2a", "#083344", "#155e75", "#0891b2"],
  amber: ["#260f02", "#451a03", "#78350f", "#b45309"],
  cyberpunk: ["#330417", "#500724", "#831843", "#be185d"]
};

function getIntensityColor(total) {
  const currentTheme = document.documentElement.getAttribute("data-theme") || "light";
  const isDark = currentTheme === "dark" || currentTheme === "oled";
  const isOled = currentTheme === "oled";
  const isSepia = currentTheme === "sepia";

  const [l1, l2, l3, l4] = App.State.state?.settings?.profile?.intensityLevels || [2, 4, 6, 8];

  if (total < l1) {
    if (isOled) return "#000000";
    if (isDark) return "#181820";
    if (isSepia) return "#faf4e4";
    return "#f9fafb";
  }

  const paletteKey = App.State.state?.settings?.heatmapPalette || "sync";

  if (paletteKey !== "sync" && paletteKey !== "custom") {
    const paletteMap = isOled ? HEATMAP_PALETTES_OLED : (isDark ? HEATMAP_PALETTES_DARK : HEATMAP_PALETTES);
    const palette = paletteMap[paletteKey];
    if (palette) {
      if (total >= l4) return palette[3];
      if (total >= l3) return palette[2];
      if (total >= l2) return palette[1];
      if (total >= l1) return palette[0];
    }
  }

  // Sincronización pura con el color de acento del usuario:
  const accent = App.State.state?.settings?.profile?.accentColor || "#0f766e";
  const rgb = App.Utils.hexToRgb(accent) || { r: 15, g: 118, b: 110 };

  if (isOled) {
    // Modo OLED: Luminancia atenuada, confortable y con ahorro real de píxeles LED
    if (total >= l4) return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.62)`;
    if (total >= l3) return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.44)`;
    if (total >= l2) return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.28)`;
    if (total >= l1) return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.14)`;
  } else if (isDark) {
    if (total >= l4) return accent;
    if (total >= l3) return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.75)`;
    if (total >= l2) return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.46)`;
    if (total >= l1) return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.22)`;
  } else if (isSepia) {
    if (total >= l4) return accent;
    if (total >= l3) return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.68)`;
    if (total >= l2) return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.40)`;
    if (total >= l1) return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.18)`;
  } else {
    // Tema claro
    if (total >= l4) return accent;
    if (total >= l3) return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.70)`;
    if (total >= l2) return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.42)`;
    if (total >= l1) return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.18)`;
  }

  return accent;
}

// ==========================================
// INFORME AVANZADO INTERACTIVO DE PERIODO
// ==========================================

function openPeriodReportModal() {
  if (App.Tracker && typeof App.Tracker.switchView === "function") {
    App.Tracker.switchView("profile", "study");
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  if (!App.Constants.periodReportModalEl || !App.State.latestStats) return;
  const { currentPeriod, isVacation } = getActiveStatsContext();
  if (!currentPeriod || isVacation) return;
  if (App.Utils.getTodayDateKey() < currentPeriod.endDate) {
    App.Utils.showToast(App.I18n?.text(
      "El informe solo está disponible al finalizar el curso / periodo.",
      "The report is only available after the term / period ends."
    ));
    return;
  }

  const titleEl = document.getElementById("periodReportTitle");
  if (titleEl) titleEl.textContent = currentPeriod.name;

  const { totalHours, totalStudy, totalTracks, activeDays, keys, averageRating, totalsBySubject, totalsByTrack } = App.State.latestStats;

  document.getElementById("repTotalHours").textContent = App.Utils.formatTime(totalHours);
  document.getElementById("repStudyHours").textContent = App.Utils.formatTime(totalStudy);
  document.getElementById("repHobbyHours").textContent = App.Utils.formatTime(totalTracks);
  document.getElementById("repActiveDays").textContent = `${activeDays}`;

  // Narrativa de Energía y Productividad
  const narrativeEl = document.getElementById("repEnergyNarrative");
  if (narrativeEl) {
    if (totalHours === 0) {
      narrativeEl.textContent = App.I18n?.text(
        "Aún no hay actividad registrada en este periodo. ¡Empieza a añadir horas a tus asignaturas o hobbies para ver tu análisis de rendimiento!",
        "No activity has been recorded in this period yet. Start adding hours to your subjects or hobbies to see your performance analysis!"
      );
    } else if (totalStudy === 0) {
      narrativeEl.textContent = App.I18n?.text(
        `Este periodo ha estado completamente enfocado en el descanso y desarrollo personal. Has dedicado el 100% de tu tiempo activo (${App.Utils.formatTime(totalTracks)}) a tus hobbies y pasiones. ¡Una excelente forma de recargar energía!`,
        `This period was fully focused on rest and personal growth. You dedicated 100% of your active time (${App.Utils.formatTime(totalTracks)}) to hobbies and passions. A great way to recharge!`
      );
    } else if (totalTracks === 0) {
      narrativeEl.textContent = App.I18n?.text(
        `Has mantenido un enfoque de estudio intensivo del 100% (${App.Utils.formatTime(totalStudy)}) sin registrar tiempo en hobbies. Recuerda que mantener un equilibrio con actividades recreativas ayuda a consolidar la memoria y evitar el burnout.`,
        `You maintained an intensive 100% study focus (${App.Utils.formatTime(totalStudy)}) without logging hobby time. Remember that balancing recreation helps consolidate memory and prevent burnout.`
      );
    } else {
      const studyRatio = Math.round((totalStudy / totalHours) * 100);
      const trackRatio = 100 - studyRatio;
      narrativeEl.textContent = App.I18n?.text(
        `Has mantenido un balance del ${studyRatio}% en tus responsabilidades académicas y un ${trackRatio}% en tus hobbies. Esta distribución demuestra una gestión del tiempo saludable, permitiendo progreso continuo sin sacrificar tu bienestar personal.`,
        `You maintained a ${studyRatio}% academic focus and ${trackRatio}% on hobbies. This distribution shows healthy time management, allowing steady progress without sacrificing your well-being.`
      );
    }
  }

  // Tareas Completadas del Periodo
  const activeSubjectNames = new Set((App.State.latestStats.activeSubjects || []).map(s => s.name));
  const activeTrackKeys = new Set((App.State.latestStats.activeTracks || []).map(t => t.key));
  const periodTasks = ((App.State.state?.checklistTasks) || []).filter(t => {
    if (t.linkType === "subject") return activeSubjectNames.has(t.linkKey);
    if (t.linkType === "track") return activeTrackKeys.has(t.linkKey);
    if (currentPeriod && currentPeriod.startDate && currentPeriod.endDate) {
      return t.dueDate >= currentPeriod.startDate && t.dueDate <= currentPeriod.endDate;
    }
    return true;
  });

  const completedTasks = periodTasks.filter(t => t.completed).length;
  const totalTasksCount = periodTasks.length;
  const taskRatio = totalTasksCount > 0 ? (completedTasks / totalTasksCount) * 100 : 0;

  document.getElementById("repTasksCompleted").textContent = completedTasks;
  document.getElementById("repTasksTotal").textContent = App.I18n?.text(`de ${totalTasksCount} tareas`, `of ${totalTasksCount} tasks`);
  document.getElementById("repTasksBar").style.width = `${taskRatio}%`;

  // Estado de Ánimo
  const fullStars = Math.round(averageRating || 0);
  document.getElementById("repAvgRatingStars").textContent = `${"★".repeat(fullStars)}${"☆".repeat(5 - fullStars)}`;
  document.getElementById("repAvgRatingText").textContent = `(${App.Utils.formatNumber(averageRating)})`;

  const ratingDescEl = document.getElementById("repRatingDesc");
  if (ratingDescEl) {
    if (averageRating >= 4.5) ratingDescEl.textContent = App.I18n?.text("¡Un estado de ánimo excepcional! Has mantenido una motivación y energía altísimas.", "Exceptional mood! You maintained very high motivation and energy.");
    else if (averageRating >= 3.5) ratingDescEl.textContent = App.I18n?.text("Un periodo muy productivo y positivo en general.", "A very productive and positive period overall.");
    else if (averageRating >= 2.5) ratingDescEl.textContent = App.I18n?.text("Un balance normal con días de esfuerzo constante.", "A normal balance with days of steady effort.");
    else if (averageRating > 0) ratingDescEl.textContent = App.I18n?.text("Un periodo exigente. Recuerda priorizar el descanso.", "A demanding period. Remember to prioritize rest.");
    else ratingDescEl.textContent = App.I18n?.text("Sin valoraciones de ánimo registradas en este periodo.", "No mood ratings were recorded in this period.");
  }

  // Cargar componentes de las otras pestañas
  renderReportSubjectsBreakdown("hours");
  renderReportWeekdayChart(keys, currentPeriod);
  renderReportMoodCorrelation(keys, currentPeriod);
  renderReportBadges(currentPeriod);

  switchReportTab("Summary");
  App.Constants.periodReportModalEl.hidden = false;
}

function closePeriodReportModal() {
  if (App.Constants.periodReportModalEl) App.Constants.periodReportModalEl.hidden = true;
}

function switchReportTab(tabName) {
  const tabs = ["Summary", "Subjects", "Insights", "Badges"];
  for (const t of tabs) {
    const btn = document.getElementById(`tabReport${t}`);
    const content = document.getElementById(`reportTabContent${t}`);
    if (btn && content) {
      if (t === tabName) {
        btn.classList.add("active");
        btn.style.background = "var(--accent)";
        btn.style.color = "var(--accent-text, #ffffff)";
        btn.style.borderColor = "var(--accent)";
        content.hidden = false;
      } else {
        btn.classList.remove("active");
        btn.style.background = "var(--surface)";
        btn.style.color = "var(--ink)";
        btn.style.borderColor = "var(--line)";
        content.hidden = true;
      }
    }
  }
}

function renderReportSubjectsBreakdown(sortBy = "hours") {
  const container = document.getElementById("repSubjectsBreakdownList");
  if (!container || !App.State.latestStats) return;
  container.innerHTML = "";

  const { activeSubjects, activeTracks, totalsBySubject, totalsByTrack, totalHours } = App.State.latestStats;
  const items = [
    ...(activeSubjects || []).map(s => ({ name: s.name, total: totalsBySubject[s.name] || 0, color: s.color, type: "Asignatura" })),
    ...(activeTracks || []).map(t => ({ name: t.label, total: totalsByTrack[t.key] || 0, color: t.color, type: "Hobby" }))
  ];

  if (sortBy === "hours") {
    items.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "es-ES"));
  } else {
    items.sort((a, b) => a.name.localeCompare(b.name, "es-ES"));
  }

  if (items.length === 0) {
    container.innerHTML = `<div class="empty-state">${App.I18n?.text("No hay elementos vinculados a este periodo.", "No elements are linked to this period.")}</div>`;
    return;
  }

  const maxTotal = Math.max(1, ...items.map(i => i.total));

  for (const item of items) {
    const ratio = totalHours > 0 ? (item.total / totalHours) * 100 : 0;
    const row = document.createElement("div");
    row.style.border = "1px solid var(--line)";
    row.style.borderRadius = "var(--radius)";
    row.style.padding = "12px 16px";
    row.style.background = "var(--surface)";
    row.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="width: 12px; height: 12px; border-radius: 50%; background: ${App.Utils.escapeHtml(item.color)};"></span>
          <strong style="font-size: 0.95rem; color: var(--ink);">${App.Utils.escapeHtml(item.name)}</strong>
          <span style="font-size: 0.72rem; padding: 2px 6px; border-radius: 4px; background: rgba(var(--accent-rgb), 0.08); color: var(--accent); font-weight: bold;">${item.type}</span>
        </div>
        <div style="font-size: 0.95rem; font-weight: 800; color: var(--ink);">
          ${App.Utils.formatTime(item.total)} <span style="font-size: 0.8rem; color: var(--muted); font-weight: 600;">(${App.Utils.formatNumber(ratio)}%)</span>
        </div>
      </div>
      <div style="width: 100%; background: var(--line); height: 6px; border-radius: 3px; overflow: hidden;">
        <div style="background: ${App.Utils.escapeHtml(item.color)}; height: 100%; width: ${(item.total / maxTotal) * 100}%;"></div>
      </div>
    `;
    container.appendChild(row);
  }
}

function renderReportWeekdayChart(keys, currentPeriod) {
  const container = document.getElementById("repWeekdayChart");
  if (!container || !App.State.latestStats) return;
  container.innerHTML = "";

  const weekdays = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
  const totals = [0, 0, 0, 0, 0, 0, 0];
  const counts = [0, 0, 0, 0, 0, 0, 0];

  const pSubjects = new Set((App.State.latestStats.activeSubjects || []).map(s => s.name));
  const pTracks = new Set((App.State.latestStats.activeTracks || []).map(t => t.key));

  for (const key of keys) {
    const d = new Date(`${key}T12:00:00`);
    const dayOfWeek = (d.getDay() + 6) % 7; 
    const dayData = App.DayPanel.ensureDay(key);

    let dayTotal = 0;
    for (const sub of pSubjects) dayTotal += dayData.subjects[sub] || 0;
    for (const trk of pTracks) dayTotal += dayData.extra[trk] || 0;

    totals[dayOfWeek] += dayTotal;
    counts[dayOfWeek]++;
  }

  const maxHours = Math.max(1, ...totals);

  for (let i = 0; i < 7; i++) {
    const avg = counts[i] > 0 ? totals[i] / counts[i] : 0;
    const row = document.createElement("div");
    row.style.display = "flex";
    row.style.alignItems = "center";
    row.style.gap = "12px";
    row.innerHTML = `
      <span style="width: 85px; font-size: 0.84rem; font-weight: 700; color: var(--muted);">${weekdays[i]}</span>
      <div style="flex: 1; background: var(--line); height: 8px; border-radius: 4px; overflow: hidden;">
        <div style="background: var(--accent); height: 100%; width: ${(totals[i] / maxHours) * 100}%;"></div>
      </div>
      <span style="width: 100px; text-align: right; font-size: 0.84rem; font-weight: 800; color: var(--ink);">
        ${App.Utils.formatTime(totals[i])} <small style="color: var(--muted); font-weight: 600;">(${App.Utils.formatTime(avg)}/día)</small>
      </span>
    `;
    container.appendChild(row);
  }
}

function renderReportMoodCorrelation(keys, currentPeriod) {
  const container = document.getElementById("repMoodCorrelation");
  if (!container || !App.State.latestStats) return;
  container.innerHTML = "";

  const pSubjects = new Set((App.State.latestStats.activeSubjects || []).map(s => s.name));
  const pTracks = new Set((App.State.latestStats.activeTracks || []).map(t => t.key));

  const moodData = { 1: { h: 0, c: 0 }, 2: { h: 0, c: 0 }, 3: { h: 0, c: 0 }, 4: { h: 0, c: 0 }, 5: { h: 0, c: 0 } };

  for (const key of keys) {
    const dayData = App.DayPanel.ensureDay(key);
    const r = dayData.rating || 0;
    if (r >= 1 && r <= 5) {
      let dayTotal = 0;
      for (const sub of pSubjects) dayTotal += dayData.subjects[sub] || 0;
      for (const trk of pTracks) dayTotal += dayData.extra[trk] || 0;
      moodData[r].h += dayTotal;
      moodData[r].c++;
    }
  }

  const colors = ["#ef4444", "#f97316", "#eab308", "#84cc16", "#22c55e"];
  let hasRatings = false;

  for (let i = 5; i >= 1; i--) {
    if (moodData[i].c > 0) hasRatings = true;
  }

  if (!hasRatings) {
    container.innerHTML = `<div class="empty-state">${App.I18n?.text("No has registrado estados de ánimo en este periodo.", "No mood ratings were recorded in this period.")}</div>`;
    return;
  }

  for (let i = 5; i >= 1; i--) {
    const { h, c } = moodData[i];
    if (c === 0) continue;
    const avg = h / c;
    const row = document.createElement("div");
    row.style.display = "flex";
    row.style.alignItems = "center";
    row.style.justifyContent = "space-between";
    row.style.borderBottom = i > 1 ? "1px solid var(--line)" : "none";
    row.style.paddingBottom = i > 1 ? "8px" : "0";
    row.innerHTML = `
      <div style="display: flex; align-items: center; gap: 10px;">
        <span style="color: ${App.Utils.escapeHtml(colors[i-1])}; font-size: 1.2rem;">${"★".repeat(i)}</span>
        <span style="font-size: 0.86rem; color: var(--muted); font-weight: 700;">(${c} ${c === 1 ? 'día' : 'días'})</span>
      </div>
      <div style="font-size: 0.92rem; font-weight: 800; color: var(--ink);">
        Media de ${App.Utils.formatTime(avg)} / día
      </div>
    `;
    container.appendChild(row);
  }
}

function renderReportBadges(activePeriod) {
  const container = document.getElementById("repBadgesGrid");
  if (!container || !App.State.latestStats) return;
  container.innerHTML = "";

  const { totalHours, totalStudy, totalTracks, currentStreak, best, topSubject, topTrack } = App.State.latestStats;
  const badges = [];

  const isEn = App.I18n?.getCurrentLanguage() === "en";

  // Insignia de Racha
  if (currentStreak >= 7) {
    badges.push({
      icon: "🔥",
      title: isEn ? "Unstoppable" : "Imparable",
      desc: isEn ? `Active streak of ${currentStreak} consecutive days.` : `Racha activa de ${currentStreak} días consecutivos.`
    });
  } else if (currentStreak >= 3) {
    badges.push({
      icon: "⚡",
      title: isEn ? "On a Streak" : "En Racha",
      desc: isEn ? `Active streak of ${currentStreak} consecutive days.` : `Racha activa de ${currentStreak} días consecutivos.`
    });
  }

  // Insignia de Mejor Día
  if (best && best.total >= 8) {
    badges.push({
      icon: "👑",
      title: isEn ? "Titanic Day" : "Día Titánico",
      desc: isEn ? `Achieved ${App.Utils.formatTime(best.total)} in a single day (${App.Utils.formatShortDate(best.key)}).` : `Lograste ${App.Utils.formatTime(best.total)} en un solo día (${App.Utils.formatShortDate(best.key)}).`
    });
  } else if (best && best.total >= 4) {
    badges.push({
      icon: "⭐",
      title: isEn ? "Excellent Day" : "Día Excelente",
      desc: isEn ? `Daily record of ${App.Utils.formatTime(best.total)} (${App.Utils.formatShortDate(best.key)}).` : `Tu récord diario fue de ${App.Utils.formatTime(best.total)} (${App.Utils.formatShortDate(best.key)}).`
    });
  }

  // Insignias de Enfoque
  if (topSubject && topSubject.total >= 20) {
    badges.push({
      icon: "📚",
      title: isEn ? "Laser Focus" : "Enfoque Láser",
      desc: isEn ? `Maximum dedication to ${topSubject.name} (${App.Utils.formatTime(topSubject.total)}).` : `Dedicación máxima a ${topSubject.name} (${App.Utils.formatTime(topSubject.total)}).`
    });
  }
  if (topTrack && topTrack.total >= 15) {
    badges.push({
      icon: "🎨",
      title: isEn ? "Unleashed Passion" : "Pasión Desatada",
      desc: isEn ? `Invested ${App.Utils.formatTime(topTrack.total)} in ${topTrack.label}.` : `Invertiste ${App.Utils.formatTime(topTrack.total)} en ${topTrack.label}.`
    });
  }

  // Insignia de Vacaciones / Desconexión
  if (activePeriod.subjects.length === 0 && totalTracks > 0) {
    badges.push({
      icon: "🌴",
      title: isEn ? "Zen Master" : "Maestro del Zen",
      desc: isEn ? `Complete academic recharge with ${App.Utils.formatTime(totalTracks)} dedicated to you.` : `Desconexión académica total con ${App.Utils.formatTime(totalTracks)} dedicadas a ti.`
    });
  }

  if (totalHours >= 50) {
    badges.push({
      icon: "💎",
      title: isEn ? "Log Legend" : "Leyenda del Log",
      desc: isEn ? `Over 50 total hours recorded in this period.` : `Más de 50 horas totales registradas en este periodo.`
    });
  }

  if (badges.length === 0) {
    badges.push({
      icon: "🌱",
      title: isEn ? "Seed of Success" : "Semilla del Éxito",
      desc: isEn ? "You started recording in this period. Keep going to unlock more badges!" : "Has iniciado tu registro en este periodo. ¡Sigue así para desbloquear más insignias!"
    });
  }

  for (const b of badges) {
    const card = document.createElement("div");
    card.style.border = "1px solid var(--line)";
    card.style.borderRadius = "var(--radius)";
    card.style.padding = "16px";
    card.style.background = "var(--surface)";
    card.style.display = "flex";
    card.style.alignItems = "center";
    card.style.gap = "14px";
    card.style.boxShadow = "0 2px 6px rgba(0,0,0,0.02)";
    card.innerHTML = `
      <div style="font-size: 2.2rem; display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; background: rgba(var(--accent-rgb), 0.08); border-radius: 12px;">
        ${b.icon}
      </div>
      <div>
        <h4 style="margin: 0 0 4px 0; font-size: 0.98rem; color: var(--ink); font-weight: 800;">${App.Utils.escapeHtml(b.title)}</h4>
        <p style="margin: 0; font-size: 0.82rem; color: var(--muted); line-height: 1.35;">${App.Utils.escapeHtml(b.desc)}</p>
      </div>
    `;
    container.appendChild(card);
  }
}

  Object.defineProperties(window.App.Stats, {
    scheduleStatsRender: { get: () => scheduleStatsRender, set: (v) => scheduleStatsRender = v, enumerable: true },
    renderStats: { get: () => renderStats, set: (v) => renderStats = v, enumerable: true },
    renderHobbyFrequencyChart: { get: () => renderHobbyFrequencyChart, set: (v) => renderHobbyFrequencyChart = v, enumerable: true },
    renderSubjectChart: { get: () => renderSubjectChart, set: (v) => renderSubjectChart = v, enumerable: true },
    renderRatingsChart: { get: () => renderRatingsChart, set: (v) => renderRatingsChart = v, enumerable: true },
    renderBalanceChart: { get: () => renderBalanceChart, set: (v) => renderBalanceChart = v, enumerable: true },
    openAdvancedStats: { get: () => openAdvancedStats, set: (v) => openAdvancedStats = v, enumerable: true },
    closeAdvancedStats: { get: () => closeAdvancedStats, set: (v) => closeAdvancedStats = v, enumerable: true },
    renderAdvancedStats: { get: () => renderAdvancedStats, set: (v) => renderAdvancedStats = v, enumerable: true },
    renderAdvancedCard: { get: () => renderAdvancedCard, set: (v) => renderAdvancedCard = v, enumerable: true },
    renderRankingList: { get: () => renderRankingList, set: (v) => renderRankingList = v, enumerable: true },
    getMostConsistentTrackText: { get: () => getMostConsistentTrackText, set: (v) => getMostConsistentTrackText = v, enumerable: true },
    buildSubjectRiskRanking: { get: () => buildSubjectRiskRanking, set: (v) => buildSubjectRiskRanking = v, enumerable: true },
    getSubjectStudyHistory: { get: () => getSubjectStudyHistory, set: (v) => getSubjectStudyHistory = v, enumerable: true },
    getSubjectRiskReason: { get: () => getSubjectRiskReason, set: (v) => getSubjectRiskReason = v, enumerable: true },
    formatDaysSinceStudy: { get: () => formatDaysSinceStudy, set: (v) => formatDaysSinceStudy = v, enumerable: true },
    getRiskActionText: { get: () => getRiskActionText, set: (v) => getRiskActionText = v, enumerable: true },
    getUpcomingLinkedEvents: { get: () => getUpcomingLinkedEvents, set: (v) => getUpcomingLinkedEvents = v, enumerable: true },
    formatRiskEventText: { get: () => formatRiskEventText, set: (v) => formatRiskEventText = v, enumerable: true },
    getWeekdayStats: { get: () => getWeekdayStats, set: (v) => getWeekdayStats = v, enumerable: true },
    buildImprovementTips: { get: () => buildImprovementTips, set: (v) => buildImprovementTips = v, enumerable: true },
    getDayTotal: { get: () => getDayTotal, set: (v) => getDayTotal = v, enumerable: true },
    getStudyTotal: { get: () => getStudyTotal, set: (v) => getStudyTotal = v, enumerable: true },
    calculateCurrentStreak: { get: () => calculateCurrentStreak, set: (v) => calculateCurrentStreak = v, enumerable: true },
    getActiveStatsContext: { get: () => getActiveStatsContext, set: (v) => getActiveStatsContext = v, enumerable: true },
    getEffectiveStatsPeriod: { get: () => getEffectiveStatsPeriod, set: (v) => getEffectiveStatsPeriod = v, enumerable: true },
    getStatsRangeKeys: { get: () => getStatsRangeKeys, set: (v) => getStatsRangeKeys = v, enumerable: true },
    hasRecordedDayData: { get: () => hasRecordedDayData, set: (v) => hasRecordedDayData = v, enumerable: true },
    getDateRangeKeys: { get: () => getDateRangeKeys, set: (v) => getDateRangeKeys = v, enumerable: true },
    getIntensityClass: { get: () => getIntensityClass, set: (v) => getIntensityClass = v, enumerable: true },
    getIntensityColor: { get: () => getIntensityColor, set: (v) => getIntensityColor = v, enumerable: true },
    openPeriodReportModal: { get: () => openPeriodReportModal, set: (v) => openPeriodReportModal = v, enumerable: true },
    closePeriodReportModal: { get: () => closePeriodReportModal, set: (v) => closePeriodReportModal = v, enumerable: true },
    switchReportTab: { get: () => switchReportTab, set: (v) => switchReportTab = v, enumerable: true },
    renderReportSubjectsBreakdown: { get: () => renderReportSubjectsBreakdown, set: (v) => renderReportSubjectsBreakdown = v, enumerable: true },
    renderReportWeekdayChart: { get: () => renderReportWeekdayChart, set: (v) => renderReportWeekdayChart = v, enumerable: true },
    renderReportMoodCorrelation: { get: () => renderReportMoodCorrelation, set: (v) => renderReportMoodCorrelation = v, enumerable: true },
    renderReportBadges: { get: () => renderReportBadges, set: (v) => renderReportBadges = v, enumerable: true },
    calculateDeepMetrics: { get: () => calculateDeepMetrics, set: (v) => calculateDeepMetrics = v, enumerable: true },
    calculateStreakMetrics: { get: () => calculateStreakMetrics, set: (v) => calculateStreakMetrics = v, enumerable: true },
    calculateStudyVelocity: { get: () => calculateStudyVelocity, set: (v) => calculateStudyVelocity = v, enumerable: true },
    calculateLifeBalance: { get: () => calculateLifeBalance, set: (v) => calculateLifeBalance = v, enumerable: true },
    calculateSubjectRadar: { get: () => calculateSubjectRadar, set: (v) => calculateSubjectRadar = v, enumerable: true },
    calculateTrackerPracticalMetrics: { get: () => calculateTrackerPracticalMetrics, set: (v) => calculateTrackerPracticalMetrics = v, enumerable: true },
    isHabitDayChecked: { get: () => isHabitDayChecked, enumerable: true },
    openMetricDetails: { get: () => openMetricDetails, set: (v) => openMetricDetails = v, enumerable: true },
    closeMetricDetails: { get: () => closeMetricDetails, set: (v) => closeMetricDetails = v, enumerable: true },
    updateMetricDetailsIfOpen: { get: () => updateMetricDetailsIfOpen, set: (v) => updateMetricDetailsIfOpen = v, enumerable: true },
    switchMetricModalTab: { get: () => switchMetricModalTab, set: (v) => switchMetricModalTab = v, enumerable: true }
  });
})();
