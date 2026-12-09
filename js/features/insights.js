(() => {
  window.App = window.App || {};
  window.App.Insights = {};

  let currentFilter = "current"; // "current" | "last30" | "last8w" | "all"
  let selectedPeriodId = "auto"; // "auto" | "all" | periodId
  let activeInsightsCategory = "study"; // "study" | "weekly" | "tracker"
  let selectedWeekKey = null; // null = latest/current ISO week

  function svgIcon(name) {
    const icons = {
      flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2c.5 4-2 6-2 9a4 4 0 0 0 8 0c0-2.5-1.5-4.5-3-6 .2 1.8-.8 3-2 3.5C13.5 6.5 13 4 12 2z"/></svg>',
      activity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
      scale: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18"/><path d="M5 7h14"/><path d="M5 7l-2 7h4l-2-7z"/><path d="M19 7l-2 7h4l-2-7z"/></svg>',
      alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
      calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
      clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>',
      chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>',
      layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
      zap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
      check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
      book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
      info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
      chevronLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>',
      chevronRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
      sparkles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/></svg>'
    };
    return icons[name] || icons.info;
  }

  function syncDockStatsNav(category) {
    if (typeof document === "undefined") return;
    document.querySelectorAll("[data-stats-nav]").forEach(btn => {
      const match = btn.getAttribute("data-stats-nav") === category;
      btn.classList.toggle("active", match);
      btn.setAttribute("aria-selected", match ? "true" : "false");
    });
  }

  function setInsightsCategory(category) {
    activeInsightsCategory = (category === "tracker" || category === "weekly") ? category : "study";
    syncDockStatsNav(activeInsightsCategory);
    renderInsightsDashboard();
  }

  function setSelectedWeek(weekKey) {
    selectedWeekKey = weekKey || null;
    if (activeInsightsCategory !== "weekly") {
      activeInsightsCategory = "weekly";
      syncDockStatsNav("weekly");
    }
    renderInsightsDashboard();
  }

  function setInsightsFilter(filterName) {
    currentFilter = filterName;
    renderInsightsDashboard();
  }

  function setSelectedPeriod(periodId) {
    selectedPeriodId = periodId;
    renderInsightsDashboard();
  }

  function getActiveAcademicPeriod() {
    const allPeriods = App.State.academicPeriods || [];
    if (currentFilter === "all" || selectedPeriodId === "all") return null;
    if (selectedPeriodId !== "auto") {
      return allPeriods.find(p => p.id === selectedPeriodId) || null;
    }
    // "auto": find by selected date or today
    const dateToCheck = App.State.selectedDate || App.Utils.getTodayDateKey();
    return allPeriods.find(p => dateToCheck >= p.startDate && dateToCheck <= p.endDate) || allPeriods[0] || null;
  }

  function getFilteredRangeKeys() {
    const allKeys = App.Stats.getStatsRangeKeys ? App.Stats.getStatsRangeKeys() : [];
    if (!allKeys.length) return [];
    const todayKey = App.Utils.getTodayDateKey();

    if (currentFilter === "last30") {
      const d = App.Utils.parseKey(todayKey);
      d.setDate(d.getDate() - 29);
      const minKey = App.Utils.toDateKey(d);
      return allKeys.filter(k => k >= minKey && k <= todayKey);
    }
    if (currentFilter === "last8w") {
      const d = App.Utils.parseKey(todayKey);
      d.setDate(d.getDate() - 55);
      const minKey = App.Utils.toDateKey(d);
      return allKeys.filter(k => k >= minKey && k <= todayKey);
    }
    if (currentFilter === "all" || selectedPeriodId === "all") {
      return allKeys;
    }

    // Filter by academic period if selected
    const period = getActiveAcademicPeriod();
    if (period && period.startDate && period.endDate) {
      const pKeys = allKeys.filter(k => k >= period.startDate && k <= period.endDate);
      return pKeys.length ? pKeys : allKeys;
    }

    return allKeys;
  }

  function getISOWeekInfo(dateKey) {
    const date = App.Utils.parseKey(dateKey);
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    
    const mon = new Date(date);
    const currentDay = mon.getDay() || 7;
    mon.setDate(mon.getDate() - currentDay + 1);
    const sun = new Date(mon);
    sun.setDate(sun.getDate() + 6);

    const monKey = App.Utils.toDateKey(mon);
    const sunKey = App.Utils.toDateKey(sun);

    return {
      weekKey: `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`,
      weekNo,
      year: d.getUTCFullYear(),
      mondayKey: monKey,
      sundayKey: sunKey,
      shortLabel: `Sem ${weekNo}`,
      rangeLabel: `${mon.getDate()} ${mon.toLocaleDateString("es-ES", { month: "short" })} - ${sun.getDate()} ${sun.toLocaleDateString("es-ES", { month: "short" })}`
    };
  }

  function percentile(sortedArr, p) {
    if (!sortedArr || !sortedArr.length) return 0;
    if (sortedArr.length === 1) return sortedArr[0];
    const idx = (sortedArr.length - 1) * p;
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    if (lo === hi) return sortedArr[lo];
    return sortedArr[lo] + (sortedArr[hi] - sortedArr[lo]) * (idx - lo);
  }

  function pearsonCorrelation(pairs) {
    if (!pairs || pairs.length < 3) return null;
    const n = pairs.length;
    let sumX = 0, sumY = 0;
    pairs.forEach(p => { sumX += p.x; sumY += p.y; });
    const meanX = sumX / n;
    const meanY = sumY / n;
    let num = 0, denX = 0, denY = 0;
    pairs.forEach(p => {
      const dx = p.x - meanX;
      const dy = p.y - meanY;
      num += dx * dy;
      denX += dx * dx;
      denY += dy * dy;
    });
    const denom = Math.sqrt(denX * denY);
    if (denom <= 1e-9) return null;
    return Math.round((num / denom) * 100) / 100;
  }

  function isHabitCheckedOnDate(monthlyChecks, dateKey, habitId) {
    if (!monthlyChecks || !dateKey || !habitId) return false;
    const mKey = dateKey.slice(0, 7);
    const dayNum = parseInt(dateKey.slice(8, 10), 10);
    if (App.Stats && typeof App.Stats.isHabitDayChecked === "function") {
      return App.Stats.isHabitDayChecked(monthlyChecks, mKey, habitId, dayNum);
    }
    const parts = mKey.split("-").map(Number);
    const padded = parts.length === 2 ? `${parts[0]}-${String(parts[1]).padStart(2, "0")}` : mKey;
    const unpadded = parts.length === 2 ? `${parts[0]}-${parts[1]}` : mKey;
    const monthData = monthlyChecks[mKey] || monthlyChecks[padded] || monthlyChecks[unpadded];
    const entry = monthData && monthData[habitId];
    if (!entry) return false;
    if (Array.isArray(entry)) return entry.includes(dayNum) || entry.includes(String(dayNum));
    return Boolean(entry[dayNum]);
  }

  function extractDayBlocks(day, activeSubjects, activeTracks) {
    const blocks = [];
    const subEntries = day?.subjectTimeEntries || {};
    const extraEntries = day?.extraTimeEntries || {};

    activeSubjects.forEach(s => {
      const total = Number(day?.subjects?.[s.name]) || 0;
      if (total <= 0) return;
      const parts = Array.isArray(subEntries[s.name]) ? subEntries[s.name].map(Number).filter(v => v > 0) : [];
      if (parts.length > 0) {
        parts.forEach(v => blocks.push({ name: s.name, hours: v, type: "subject" }));
      } else {
        blocks.push({ name: s.name, hours: total, type: "subject" });
      }
    });

    activeTracks.forEach(t => {
      const total = Number(day?.extra?.[t.key]) || Number(day?.[t.key]) || 0;
      if (total <= 0) return;
      const parts = Array.isArray(extraEntries[t.key]) ? extraEntries[t.key].map(Number).filter(v => v > 0) : [];
      if (parts.length > 0) {
        parts.forEach(v => blocks.push({ name: t.label, hours: v, type: "track" }));
      } else {
        blocks.push({ name: t.label, hours: total, type: "track" });
      }
    });

    return blocks;
  }

  function calculateDashboardData(keys) {
    const subPlural = App.State.state?.settings?.subjectsLabelPlural || "Asignaturas";
    const subSingular = App.State.state?.settings?.subjectsLabelSingular || "Asignatura";
    const hobPlural = App.State.state?.settings?.hobbiesLabelPlural || "Hobbies";
    const hobSingular = App.State.state?.settings?.hobbiesLabelSingular || "Hobby";

    const currentPeriod = getActiveAcademicPeriod();
    let activeSubjects = App.State.subjects || [];
    let activeTracks = App.State.EXTRA_TRACKS || [];

    if (currentPeriod && Array.isArray(currentPeriod.subjects) && currentPeriod.subjects.length) {
      activeSubjects = App.State.subjects.filter(s => currentPeriod.subjects.includes(s.name));
    }
    if (currentPeriod && Array.isArray(currentPeriod.tracks) && currentPeriod.tracks.length) {
      activeTracks = App.State.EXTRA_TRACKS.filter(t => currentPeriod.tracks.includes(t.key));
    }

    const sortedKeys = [...keys].sort();
    const todayKey = App.Utils.getTodayDateKey();
    const dailyGoal = Number(App.State.state?.settings?.dailyGoal) || 0;
    const intensityLevels = App.State.state?.settings?.profile?.intensityLevels || [1, 3, 7, 10];
    const [lvl1, lvl2, lvl3, lvl4] = intensityLevels;

    let totalHours = 0;
    let totalStudy = 0;
    let totalTracks = 0;
    let activeDays = 0;
    let notesDays = 0;
    let notesHoursSum = 0;
    let noNotesDays = 0;
    let noNotesHoursSum = 0;
    let notesRatingSum = 0;
    let notesRatingCount = 0;
    let noNotesRatingSum = 0;
    let noNotesRatingCount = 0;

    let totalBlocks = 0;
    let longestBlock = 0;
    const intensityCounts = [0, 0, 0, 0, 0];
    const dailyTotals = {};
    const dailyStudyTotals = {};
    const dailyTrackTotals = {};
    const dailyRatings = {};
    const activeDayValues = [];
    const ratedPairs = [];
    const totalsBySubject = {};
    const totalsByTrack = {};
    const activeDaysBySubject = {};
    const last7BySubject = {};
    const prev7BySubject = {};

    activeSubjects.forEach(s => {
      totalsBySubject[s.name] = 0;
      activeDaysBySubject[s.name] = 0;
      last7BySubject[s.name] = 0;
      prev7BySubject[s.name] = 0;
    });
    activeTracks.forEach(t => totalsByTrack[t.key] = 0);

    const moodData = {
      5: { count: 0, hours: 0 },
      4: { count: 0, hours: 0 },
      3: { count: 0, hours: 0 },
      2: { count: 0, hours: 0 },
      1: { count: 0, hours: 0 },
      unrated: { count: 0, hours: 0 }
    };

    const weekdayTotals = {
      1: { name: "Lunes", short: "Lun", hours: 0, study: 0, days: 0, occurrences: 0, avgPerOccurrence: 0, activeRatePct: 0 },
      2: { name: "Martes", short: "Mar", hours: 0, study: 0, days: 0, occurrences: 0, avgPerOccurrence: 0, activeRatePct: 0 },
      3: { name: "Miércoles", short: "Mié", hours: 0, study: 0, days: 0, occurrences: 0, avgPerOccurrence: 0, activeRatePct: 0 },
      4: { name: "Jueves", short: "Jue", hours: 0, study: 0, days: 0, occurrences: 0, avgPerOccurrence: 0, activeRatePct: 0 },
      5: { name: "Viernes", short: "Vie", hours: 0, study: 0, days: 0, occurrences: 0, avgPerOccurrence: 0, activeRatePct: 0 },
      6: { name: "Sábado", short: "Sáb", hours: 0, study: 0, days: 0, occurrences: 0, avgPerOccurrence: 0, activeRatePct: 0 },
      0: { name: "Domingo", short: "Dom", hours: 0, study: 0, days: 0, occurrences: 0, avgPerOccurrence: 0, activeRatePct: 0 }
    };

    const weeksMap = {};
    let bestDay = { key: null, total: 0, study: 0, tracks: 0 };

    const refEndDate = App.Utils.parseKey(sortedKeys[sortedKeys.length - 1] || todayKey);
    const d7 = new Date(refEndDate);
    d7.setDate(d7.getDate() - 6);
    const minLast7Key = App.Utils.toDateKey(d7);
    const d14 = new Date(refEndDate);
    d14.setDate(d14.getDate() - 13);
    const minPrev7Key = App.Utils.toDateKey(d14);

    sortedKeys.forEach(k => {
      const day = App.DayPanel.ensureDay(k);
      let sHours = 0;
      let tHours = 0;

      activeSubjects.forEach(s => {
        const h = Number(day.subjects?.[s.name]) || 0;
        totalsBySubject[s.name] = (totalsBySubject[s.name] || 0) + h;
        if (h > 0) {
          activeDaysBySubject[s.name] = (activeDaysBySubject[s.name] || 0) + 1;
          if (k >= minLast7Key && k <= (sortedKeys[sortedKeys.length - 1] || todayKey)) {
            last7BySubject[s.name] = (last7BySubject[s.name] || 0) + h;
          } else if (k >= minPrev7Key && k < minLast7Key) {
            prev7BySubject[s.name] = (prev7BySubject[s.name] || 0) + h;
          }
        }
        sHours += h;
      });

      activeTracks.forEach(t => {
        const h = Number(day.extra?.[t.key]) || Number(day[t.key]) || 0;
        totalsByTrack[t.key] = (totalsByTrack[t.key] || 0) + h;
        tHours += h;
      });

      const dayTotal = sHours + tHours;
      dailyTotals[k] = dayTotal;
      dailyStudyTotals[k] = sHours;
      dailyTrackTotals[k] = tHours;
      totalHours += dayTotal;
      totalStudy += sHours;
      totalTracks += tHours;

      if (dayTotal > 0) {
        activeDays++;
        activeDayValues.push(dayTotal);
        if (dayTotal > bestDay.total) {
          bestDay = { key: k, total: dayTotal, study: sHours, tracks: tHours };
        }
      }

      // Intensity level bucket (0..4)
      if (dayTotal <= 0) intensityCounts[0]++;
      else if (dayTotal < lvl1) intensityCounts[1]++;
      else if (dayTotal < lvl2) intensityCounts[2]++;
      else if (dayTotal < lvl3) intensityCounts[3]++;
      else intensityCounts[4]++;

      // Time blocks
      const blocks = extractDayBlocks(day, activeSubjects, activeTracks);
      totalBlocks += blocks.length;
      blocks.forEach(b => { if (b.hours > longestBlock) longestBlock = b.hours; });

      // Notes & Rating
      const hasNote = typeof day.notes === "string" && day.notes.trim().length > 0;
      const rating = Number(day.rating) || 0;
      dailyRatings[k] = rating;
      if (rating >= 1 && rating <= 5) {
        moodData[rating].count++;
        moodData[rating].hours += dayTotal;
        ratedPairs.push({ x: dayTotal, y: rating });
      } else {
        moodData.unrated.count++;
        moodData.unrated.hours += dayTotal;
      }

      if (hasNote) {
        notesDays++;
        notesHoursSum += dayTotal;
        if (rating >= 1 && rating <= 5) {
          notesRatingSum += rating;
          notesRatingCount++;
        }
      } else {
        noNotesDays++;
        noNotesHoursSum += dayTotal;
        if (rating >= 1 && rating <= 5) {
          noNotesRatingSum += rating;
          noNotesRatingCount++;
        }
      }

      const dateObj = App.Utils.parseKey(k);
      const dow = dateObj.getDay();
      if (weekdayTotals[dow]) {
        weekdayTotals[dow].occurrences++;
        weekdayTotals[dow].hours += dayTotal;
        weekdayTotals[dow].study += sHours;
        if (dayTotal > 0) weekdayTotals[dow].days++;
      }

      const wInfo = getISOWeekInfo(k);
      if (!weeksMap[wInfo.weekKey]) {
        weeksMap[wInfo.weekKey] = {
          ...wInfo,
          study: 0,
          tracks: 0,
          total: 0,
          activeDays: 0,
          daysCount: 0
        };
      }
      weeksMap[wInfo.weekKey].study += sHours;
      weeksMap[wInfo.weekKey].tracks += tHours;
      weeksMap[wInfo.weekKey].total += dayTotal;
      weeksMap[wInfo.weekKey].daysCount++;
      if (dayTotal > 0) weeksMap[wInfo.weekKey].activeDays++;
    });

    Object.values(weekdayTotals).forEach(w => {
      w.avgPerOccurrence = w.occurrences > 0 ? w.hours / w.occurrences : 0;
      w.activeRatePct = w.occurrences > 0 ? Math.round((w.days / w.occurrences) * 100) : 0;
    });

    const elapsedDays = Math.max(1, sortedKeys.length);
    const meanDaily = totalHours / elapsedDays;
    const activeRatePct = Math.round((activeDays / elapsedDays) * 100);

    const sortedActiveVals = [...activeDayValues].sort((a, b) => a - b);
    const meanActiveDay = activeDays > 0 ? totalHours / activeDays : 0;
    const medianActiveDay = percentile(sortedActiveVals, 0.5);
    const p90ActiveDay = percentile(sortedActiveVals, 0.9);

    let varianceSum = 0;
    sortedKeys.forEach(k => {
      const h = dailyTotals[k] || 0;
      varianceSum += Math.pow(h - meanDaily, 2);
    });
    const sd = Math.sqrt(varianceSum / elapsedDays);
    const cvPct = meanDaily > 0 ? Math.round((sd / meanDaily) * 100) : 0;
    const regularityScore = meanDaily > 0 ? Math.max(0, Math.min(100, Math.round(100 - (sd / meanDaily * 60)))) : 0;

    let goalMetDays = 0;
    if (dailyGoal > 0) {
      sortedKeys.forEach(k => {
        if ((dailyTotals[k] || 0) >= dailyGoal) goalMetDays++;
      });
    }
    const goalPct = dailyGoal > 0 ? Math.min(100, Math.round((goalMetDays / elapsedDays) * 100)) : 0;
    const goalSurplusHours = dailyGoal > 0 ? Math.round((totalHours - dailyGoal * elapsedDays) * 100) / 100 : 0;
    const deepWorkThreshold = Math.max(dailyGoal || 0, lvl3 || 4);
    const deepWorkDays = activeDayValues.filter(v => v >= deepWorkThreshold).length;

    // Best 7-day rolling window
    let best7DayWindow = { startKey: null, endKey: null, total: 0 };
    if (sortedKeys.length >= 1) {
      let rollingSum = 0;
      for (let i = 0; i < sortedKeys.length; i++) {
        rollingSum += dailyTotals[sortedKeys[i]] || 0;
        if (i >= 7) rollingSum -= dailyTotals[sortedKeys[i - 7]] || 0;
        if (rollingSum > best7DayWindow.total) {
          best7DayWindow = {
            startKey: sortedKeys[Math.max(0, i - 6)],
            endKey: sortedKeys[i],
            total: Math.round(rollingSum * 100) / 100
          };
        }
      }
    }

    // Average gap between active days
    let gapSum = 0;
    let gapCount = 0;
    let prevActiveIdx = -1;
    sortedKeys.forEach((k, idx) => {
      if ((dailyTotals[k] || 0) > 0) {
        if (prevActiveIdx >= 0 && idx - prevActiveIdx > 1) {
          gapSum += (idx - prevActiveIdx - 1);
          gapCount++;
        }
        prevActiveIdx = idx;
      }
    });
    const avgRecoveryGap = gapCount > 0 ? Math.round((gapSum / gapCount) * 10) / 10 : 0;

    // Weekday vs Weekend average
    let wkdaySum = 0, wkdayOcc = 0, wkendSum = 0, wkendOcc = 0;
    [1, 2, 3, 4, 5].forEach(d => { wkdaySum += weekdayTotals[d].hours; wkdayOcc += weekdayTotals[d].occurrences; });
    [6, 0].forEach(d => { wkendSum += weekdayTotals[d].hours; wkendOcc += weekdayTotals[d].occurrences; });
    const weekdayAvg = wkdayOcc > 0 ? wkdaySum / wkdayOcc : 0;
    const weekendAvg = wkendOcc > 0 ? wkendSum / wkendOcc : 0;
    const weekendRatioPct = weekdayAvg > 0 ? Math.round((weekendAvg / weekdayAvg) * 100) : 0;

    // Items & HHI concentration
    const items = [];
    activeSubjects.forEach(s => {
      const h = totalsBySubject[s.name] || 0;
      items.push({ name: s.name, total: h, color: s.color || "var(--accent)", type: "subject" });
    });
    activeTracks.forEach(t => {
      const h = totalsByTrack[t.key] || 0;
      items.push({ name: t.label, total: h, color: t.color || "#06b6d4", type: "track" });
    });

    let itemsWithHours = 0;
    let hhi = 0;
    let topSharePct = 0;
    items.forEach(it => {
      if (it.total > 0) {
        itemsWithHours++;
        if (totalHours > 0) {
          const share = it.total / totalHours;
          hhi += share * share;
          if (share * 100 > topSharePct) topSharePct = share * 100;
        }
      }
    });
    const effectiveAreas = hhi > 0 ? Math.round((1 / hhi) * 10) / 10 : 0;
    const diversificationRatio = items.length > 0 ? (itemsWithHours / items.length) * 100 : 0;

    const avgBlockDuration = totalBlocks > 0 ? totalHours / totalBlocks : 0;
    const avgBlocksPerActiveDay = activeDays > 0 ? Math.round((totalBlocks / activeDays) * 10) / 10 : 0;

    const weeksList = Object.values(weeksMap).sort((a, b) => a.weekKey.localeCompare(b.weekKey));
    const curWeek = weeksList[weeksList.length - 1] || null;
    const prevWeek = weeksList[weeksList.length - 2] || null;
    const wowDeltaHours = curWeek && prevWeek ? curWeek.total - prevWeek.total : (curWeek ? curWeek.total : 0);
    const wowDeltaPct = prevWeek && prevWeek.total > 0 ? Math.round((wowDeltaHours / prevWeek.total) * 100) : (curWeek && curWeek.total > 0 ? 100 : 0);

    let compScore = 0;
    compScore += dailyGoal > 0 ? (goalPct * 0.3) : (Math.min(100, (activeDays / elapsedDays) * 100) * 0.3);
    compScore += (regularityScore * 0.25);
    compScore += (diversificationRatio * 0.2);
    const ratedCount = moodData[5].count + moodData[4].count + moodData[3].count + moodData[2].count + moodData[1].count;
    const avgRating = ratedCount > 0
      ? ((moodData[5].count * 5) + (moodData[4].count * 4) + (moodData[3].count * 3) + (moodData[2].count * 2) + (moodData[1].count * 1)) / ratedCount
      : 0;
    if (ratedCount > 0) {
      compScore += (avgRating / 5) * 15;
    } else {
      compScore += 10;
    }
    const streak = App.Stats.calculateCurrentStreak ? App.Stats.calculateCurrentStreak(sortedKeys) : 0;
    compScore += Math.min(10, streak * 2);

    const globalScore = Math.max(0, Math.min(100, Math.round(compScore)));

    // Mood Pearson r, Sweet Spot bracket, Post-peak Hangover
    const moodCorrelationR = pearsonCorrelation(ratedPairs);
    const brackets = [
      { key: "<2h", label: "< 2 h", min: 0, max: 2, count: 0, ratingSum: 0 },
      { key: "2-4h", label: "2–4 h", min: 2, max: 4, count: 0, ratingSum: 0 },
      { key: "4-6h", label: "4–6 h", min: 4, max: 6, count: 0, ratingSum: 0 },
      { key: "6h+", label: "6+ h", min: 6, max: Infinity, count: 0, ratingSum: 0 }
    ];
    ratedPairs.forEach(p => {
      const b = brackets.find(item => p.x >= item.min && p.x < item.max);
      if (b) { b.count++; b.ratingSum += p.y; }
    });
    let sweetSpotBracket = null;
    brackets.forEach(b => {
      if (b.count > 0) {
        const avg = b.ratingSum / b.count;
        if (!sweetSpotBracket || avg > sweetSpotBracket.avgRating) {
          sweetSpotBracket = { label: b.label, avgRating: Math.round(avg * 100) / 100, count: b.count };
        }
      }
    });

    const peakThreshold = Math.max(4, p90ActiveDay || 0);
    let afterPeakHoursSum = 0, afterPeakCount = 0, afterPeakRatingSum = 0, afterPeakRatingCount = 0;
    let afterModHoursSum = 0, afterModCount = 0, afterModRatingSum = 0, afterModRatingCount = 0;
    for (let i = 1; i < sortedKeys.length; i++) {
      const prevH = dailyTotals[sortedKeys[i - 1]] || 0;
      const curH = dailyTotals[sortedKeys[i]] || 0;
      const curR = dailyRatings[sortedKeys[i]] || 0;
      if (prevH >= peakThreshold) {
        afterPeakHoursSum += curH;
        afterPeakCount++;
        if (curR > 0) { afterPeakRatingSum += curR; afterPeakRatingCount++; }
      } else if (prevH > 0) {
        afterModHoursSum += curH;
        afterModCount++;
        if (curR > 0) { afterModRatingSum += curR; afterModRatingCount++; }
      }
    }
    const hangoverStats = {
      peakThreshold: Math.round(peakThreshold * 10) / 10,
      afterPeakCount,
      afterPeakHours: afterPeakCount > 0 ? afterPeakHoursSum / afterPeakCount : 0,
      afterModHours: afterModCount > 0 ? afterModHoursSum / afterModCount : 0,
      afterPeakRating: afterPeakRatingCount > 0 ? afterPeakRatingSum / afterPeakRatingCount : 0,
      afterModRating: afterModRatingCount > 0 ? afterModRatingSum / afterModRatingCount : 0
    };

    const notesStats = {
      notesDays,
      avgHoursWithNotes: notesDays > 0 ? notesHoursSum / notesDays : 0,
      avgHoursWithoutNotes: noNotesDays > 0 ? noNotesHoursSum / noNotesDays : 0,
      avgRatingWithNotes: notesRatingCount > 0 ? notesRatingSum / notesRatingCount : 0,
      avgRatingWithoutNotes: noNotesRatingCount > 0 ? noNotesRatingSum / noNotesRatingCount : 0
    };

    // Tasks deep metrics
    const allTasks = App.State.state?.checklistTasks || [];
    const pendingTasks = allTasks.filter(task => !task.completed);
    const overdueTasks = pendingTasks.filter(task => task.dueDate && task.dueDate < todayKey);
    const dueSoonTasks = pendingTasks.filter(task => {
      if (!task.dueDate || task.dueDate < todayKey) return false;
      const daysUntil = Math.round((App.Utils.parseKey(task.dueDate) - App.Utils.parseKey(todayKey)) / 86400000);
      return daysUntil <= 7;
    });
    const completedTasksInRange = allTasks.filter(task => (
      task.completed && task.completedAt && sortedKeys.some(key => task.completedAt.startsWith(key))
    ));
    const completedWithDue = completedTasksInRange.filter(t => t.dueDate);
    const completedOnTime = completedWithDue.filter(t => t.completedAt.slice(0, 10) <= t.dueDate);
    const tasksOnTimeRatePct = completedWithDue.length > 0 ? Math.round((completedOnTime.length / completedWithDue.length) * 100) : null;
    const tasksDifficultyPoints = completedTasksInRange.reduce((acc, t) => acc + (Number(t.difficulty) || 3), 0);
    const tasksVelocityPerWeek = Math.round((completedTasksInRange.length / Math.max(1, elapsedDays / 7)) * 10) / 10;
    const hoursPerTask = completedTasksInRange.length > 0 ? Math.round((totalStudy / completedTasksInRange.length) * 10) / 10 : null;

    // Cross-domain Habit <-> Focus Synergy
    const rawHabits = App.State.state?.routineTracker?.habits || [];
    const monthlyChecks = App.State.state?.routineTracker?.monthlyChecks || {};
    const evalHabitKeys = sortedKeys.filter(k => k <= todayKey);
    let highHabitHours = 0, highHabitCount = 0, highHabitRatingSum = 0, highHabitRatingCount = 0;
    let lowHabitHours = 0, lowHabitCount = 0, lowHabitRatingSum = 0, lowHabitRatingCount = 0;
    const habitImpactList = [];

    if (rawHabits.length > 0 && evalHabitKeys.length > 0) {
      evalHabitKeys.forEach(k => {
        let done = 0;
        rawHabits.forEach(h => {
          if (isHabitCheckedOnDate(monthlyChecks, k, h.id)) done++;
        });
        const ratio = done / rawHabits.length;
        const hVal = dailyTotals[k] || 0;
        const rVal = dailyRatings[k] || 0;
        if (ratio >= 0.7) {
          highHabitHours += hVal;
          highHabitCount++;
          if (rVal > 0) { highHabitRatingSum += rVal; highHabitRatingCount++; }
        } else if (ratio < 0.4) {
          lowHabitHours += hVal;
          lowHabitCount++;
          if (rVal > 0) { lowHabitRatingSum += rVal; lowHabitRatingCount++; }
        }
      });

      rawHabits.forEach(h => {
        let cHours = 0, cDays = 0, cRSum = 0, cRCount = 0;
        let uHours = 0, uDays = 0, uRSum = 0, uRCount = 0;
        evalHabitKeys.forEach(k => {
          const checked = isHabitCheckedOnDate(monthlyChecks, k, h.id);
          const hVal = dailyTotals[k] || 0;
          const rVal = dailyRatings[k] || 0;
          if (checked) {
            cHours += hVal; cDays++;
            if (rVal > 0) { cRSum += rVal; cRCount++; }
          } else {
            uHours += hVal; uDays++;
            if (rVal > 0) { uRSum += rVal; uRCount++; }
          }
        });
        if (cDays >= 2 && uDays >= 2) {
          const avgC = cHours / cDays;
          const avgU = uHours / uDays;
          const avgRC = cRCount > 0 ? cRSum / cRCount : null;
          const avgRU = uRCount > 0 ? uRSum / uRCount : null;
          habitImpactList.push({
            id: h.id,
            name: h.name,
            emoji: h.emoji || "•",
            checkedDays: cDays,
            uncheckedDays: uDays,
            avgHoursChecked: avgC,
            avgHoursUnchecked: avgU,
            hoursDelta: Math.round((avgC - avgU) * 100) / 100,
            ratingDelta: (avgRC !== null && avgRU !== null) ? Math.round((avgRC - avgRU) * 100) / 100 : null
          });
        }
      });
      habitImpactList.sort((a, b) => Math.abs(b.hoursDelta) - Math.abs(a.hoursDelta));
    }

    const habitSynergy = {
      hasHabits: rawHabits.length > 0,
      highHabitDaysCount: highHabitCount,
      lowHabitDaysCount: lowHabitCount,
      highHabitDayAvgHours: highHabitCount > 0 ? highHabitHours / highHabitCount : 0,
      lowHabitDayAvgHours: lowHabitCount > 0 ? lowHabitHours / lowHabitCount : 0,
      highHabitDayAvgRating: highHabitRatingCount > 0 ? highHabitRatingSum / highHabitRatingCount : 0,
      lowHabitDayAvgRating: lowHabitRatingCount > 0 ? lowHabitRatingSum / lowHabitRatingCount : 0,
      habitImpactList
    };

    // Daily Time-Series + 7d Moving Average (up to last 42 days)
    const seriesKeys = sortedKeys.slice(-42);
    const dailySeries = seriesKeys.map((k, idx) => {
      const startIdx = Math.max(0, idx - 6);
      let sum7 = 0;
      for (let j = startIdx; j <= idx; j++) sum7 += dailyTotals[seriesKeys[j]] || 0;
      const ma7 = sum7 / (idx - startIdx + 1);
      return {
        key: k,
        total: dailyTotals[k] || 0,
        study: dailyStudyTotals[k] || 0,
        tracks: dailyTrackTotals[k] || 0,
        ma7: Math.round(ma7 * 100) / 100,
        rating: dailyRatings[k] || 0,
        goalMet: dailyGoal > 0 ? (dailyTotals[k] || 0) >= dailyGoal : (dailyTotals[k] || 0) > 0
      };
    });

    const eventSummary = { total: 0, upcoming: 0, next7Days: 0, byType: {} };
    const seenEvents = new Set();
    const eventKeys = new Set([...Object.keys(App.State.events || {}), ...sortedKeys]);
    eventKeys.forEach(key => {
      if (key < (sortedKeys[0] || key) || key > (sortedKeys[sortedKeys.length - 1] || key)) return;
      const events = [
        ...(App.Calendar.getVisibleStaticEvents?.(key) || []).map(item => item.event),
        ...(App.State.state.days[key]?.customEvents || [])
      ];
      events.forEach((event, index) => {
        const eventId = `${key}:${event.id || event.text || index}`;
        if (seenEvents.has(eventId)) return;
        seenEvents.add(eventId);
        eventSummary.total++;
        const type = event.type || "other";
        eventSummary.byType[type] = (eventSummary.byType[type] || 0) + 1;
        if (key >= todayKey) {
          eventSummary.upcoming++;
          const daysUntil = Math.round((App.Utils.parseKey(key) - App.Utils.parseKey(todayKey)) / 86400000);
          if (daysUntil <= 7) eventSummary.next7Days++;
        }
      });
    });

    const riskRanking = App.Stats?.buildSubjectRiskRanking
      ? App.Stats.buildSubjectRiskRanking(
        activeSubjects.map(subject => ({
          name: subject.name,
          total: totalsBySubject[subject.name] || 0,
          difficulty: App.Tasks.getSubjectDifficulty(subject.name)
        })),
        sortedKeys
      )
      : [];

    // Deep Subject Matrix
    const subjectGoals = App.State.state?.settings?.subjectGoals || {};
    const subjectAnalytics = activeSubjects.map(s => {
      const hours = totalsBySubject[s.name] || 0;
      const diff = App.Tasks.getSubjectDifficulty(s.name);
      const goal = Number(subjectGoals[s.name]) || (currentPeriod ? Number(currentPeriod.subjectGoals?.[s.name]) || 0 : 0);
      const goalPct = goal > 0 ? Math.round((hours / goal) * 100) : null;
      const subActiveDays = activeDaysBySubject[s.name] || 0;
      const last7 = last7BySubject[s.name] || 0;
      const prev7 = prev7BySubject[s.name] || 0;
      const riskInfo = riskRanking.find(r => r.name === s.name);
      const linkedPending = pendingTasks.filter(t => t.linkType === "subject" && t.linkKey === s.name);
      const linkedOverdue = linkedPending.filter(t => t.dueDate && t.dueDate < todayKey).length;
      const nextExam = riskInfo?.exam || null;
      let requiredPerDay = null;
      if (nextExam && goal > hours && nextExam.daysUntil > 0) {
        requiredPerDay = Math.round(((goal - hours) / nextExam.daysUntil) * 10) / 10;
      }
      return {
        name: s.name,
        color: s.color || "var(--accent)",
        difficulty: diff,
        hours,
        sharePct: totalStudy > 0 ? Math.round((hours / totalStudy) * 100) : 0,
        goal,
        goalPct,
        weightedLoad: Math.round(hours * diff * 10) / 10,
        activeDays: subActiveDays,
        avgActiveHours: subActiveDays > 0 ? hours / subActiveDays : 0,
        last7dHours: last7,
        prev7dHours: prev7,
        trendDelta: Math.round((last7 - prev7) * 100) / 100,
        daysSinceLast: riskInfo?.daysSinceLastStudy ?? null,
        pendingTasks: linkedPending.length,
        overdueTasks: linkedOverdue,
        nextExam,
        requiredPerDay,
        riskScore: riskInfo ? riskInfo.score : 0
      };
    }).sort((a, b) => b.hours - a.hours || b.riskScore - a.riskScore);

    const attentionItems = [
      ...overdueTasks.slice(0, 3).map(task => ({
        kind: "task",
        title: task.text || task.title || "Tarea pendiente",
        detail: "Vencida"
      })),
      ...riskRanking.filter(item => item.score >= 40).slice(0, 3).map(item => ({
        kind: "subject",
        title: item.name,
        detail: item.exam ? item.examText : item.riskReason
      })),
      ...(eventSummary.next7Days > 0 ? [{
        kind: "event",
        title: `${eventSummary.next7Days} ${eventSummary.next7Days === 1 ? "evento" : "eventos"}`,
        detail: "Próximos 7 días"
      }] : [])
    ].slice(0, 5);

    let projectionText = "N/A";
    let projectedHours = 0;
    if (currentPeriod && currentPeriod.startDate && currentPeriod.endDate) {
      const startD = App.Utils.parseKey(currentPeriod.startDate);
      const endD = App.Utils.parseKey(currentPeriod.endDate);
      const totalPeriodDays = Math.max(1, Math.round((endD - startD) / 86400000) + 1);
      projectedHours = meanDaily * totalPeriodDays;
      projectionText = `${App.Utils.formatTime(projectedHours)} proyectadas al fin del curso`;
    } else {
      projectedHours = meanDaily * 30;
      projectionText = `${App.Utils.formatTime(projectedHours)} proyectadas a 30 días`;
    }

    const endKey = sortedKeys[sortedKeys.length - 1] || todayKey;
    const isHobbyMode = (currentPeriod && (activeSubjects || []).length === 0);

    const streakMetrics = App.Stats?.calculateStreakMetrics
      ? App.Stats.calculateStreakMetrics(sortedKeys, endKey, isHobbyMode, dailyGoal)
      : { currentStreak: streak, recordStreak: streak, history14d: [] };
    const velocityMetrics = App.Stats?.calculateStudyVelocity
      ? App.Stats.calculateStudyVelocity(sortedKeys, activeSubjects, currentPeriod, endKey)
      : { velocityWeekly: Math.round(meanDaily * 7 * 10) / 10, targetWeekly: dailyGoal * 7, paceRatioPct: 100, projectedHoursCourse: Math.round(projectedHours), isPaceOptimal: true };
    const balanceMetrics = App.Stats?.calculateLifeBalance
      ? App.Stats.calculateLifeBalance(totalStudy, totalsByTrack, totalHours)
      : { lbiScore: 70, studyRatioPct: 70, tracksRatioPct: 30, status: "optimal" };
    const radarMetrics = App.Stats?.calculateSubjectRadar
      ? App.Stats.calculateSubjectRadar(activeSubjects, totalsBySubject, sortedKeys, todayKey)
      : { neglectedCount: 0, highestRiskScore: 0, alertCount: 0, highestRiskSubject: null };

    return {
      streakMetrics,
      velocityMetrics,
      balanceMetrics,
      radarMetrics,
      practicalMetrics: {
        consistency: streakMetrics,
        velocity: velocityMetrics,
        rhythm: velocityMetrics,
        balance: balanceMetrics,
        radar: radarMetrics,
        neglected: radarMetrics
      },
      subPlural,
      subSingular,
      hobPlural,
      hobSingular,
      totalHours,
      totalStudy,
      totalTracks,
      activeDays,
      elapsedDays,
      inactiveDays: elapsedDays - activeDays,
      activeRatePct,
      meanDaily,
      meanActiveDay,
      medianActiveDay,
      p90ActiveDay,
      sd,
      stdDev: sd,
      cvPct,
      regularityScore,
      dailyGoal,
      goalMetDays,
      goalPct,
      goalSurplusHours,
      deepWorkDays,
      deepWorkThreshold,
      bestDay,
      best7DayWindow,
      avgRecoveryGap,
      intensityCounts,
      intensityLevels,
      totalBlocks,
      longestBlock,
      avgBlockDuration,
      avgBlocksPerActiveDay,
      hhi,
      effectiveAreas,
      topSharePct,
      weekdayAvg,
      weekendAvg,
      weekendRatioPct,
      items,
      itemsWithHours,
      diversificationRatio,
      weeksList,
      curWeek,
      prevWeek,
      wowDeltaHours,
      wowDeltaPct,
      moodData,
      avgRating,
      ratedDays: ratedCount,
      ratingCoveragePct: Math.round((ratedCount / elapsedDays) * 100),
      moodCorrelationR,
      sweetSpotBracket,
      hangoverStats,
      notesStats,
      weekdayTotals,
      globalScore,
      projectedHours,
      projectionText,
      pendingTasks: pendingTasks.length,
      overdueTasks: overdueTasks.length,
      dueSoonTasks: dueSoonTasks.length,
      completedTasksInRange: completedTasksInRange.length,
      tasksTotal: allTasks.length,
      tasksVelocityPerWeek,
      tasksOnTimeRatePct,
      tasksDifficultyPoints,
      hoursPerTask,
      habitSynergy,
      dailySeries,
      subjectAnalytics,
      eventSummary,
      riskRanking,
      attentionItems,
      activeSubjects,
      activeTracks,
      totalsBySubject,
      totalsByTrack,
      currentPeriod
    };
  }

  // --- REDISEÑO ELEGANTE Y LIMPIO DEL GRÁFICO SEMANAL CON PANEL DE DIGEST EJECUTIVO ---
  function renderWeeklyBarChartSvg(weeksList, dailyGoal) {
    const isEn = App.I18n?.getCurrentLanguage ? App.I18n.getCurrentLanguage() === "en" : false;
    if (!weeksList || !weeksList.length) {
      return `<div class="insights-empty-chart">${isEn ? "Not enough weekly logs to display comparison." : "No hay suficientes registros semanales para comparar."}</div>`;
    }

    const displayWeeks = weeksList.slice(-8);
    const maxVal = Math.max(5, ...displayWeeks.map(w => w.total)) * 1.15;
    const totalWeeklyHours = displayWeeks.reduce((acc, w) => acc + w.total, 0);
    const avgWeeklyHours = totalWeeklyHours / displayWeeks.length;
    const totalStudyHours = displayWeeks.reduce((acc, w) => acc + w.study, 0);
    const totalTrackHours = displayWeeks.reduce((acc, w) => acc + w.tracks, 0);
    const studyRatioPct = totalWeeklyHours > 0 ? Math.round((totalStudyHours / totalWeeklyHours) * 100) : 0;
    const trackRatioPct = 100 - studyRatioPct;

    const weeklyGoal = dailyGoal * 7;
    const goalMetWeeks = dailyGoal > 0 ? displayWeeks.filter(w => w.total >= weeklyGoal).length : 0;
    let peakWeek = displayWeeks[0];
    displayWeeks.forEach(w => {
      if (w.total > (peakWeek ? peakWeek.total : 0)) peakWeek = w;
    });

    const width = 640;
    const height = 340;
    const padLeft = 44;
    const padRight = 18;
    const padTop = 32;
    const padBottom = 40;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;

    const colWidth = chartW / displayWeeks.length;
    const barWidth = Math.min(36, Math.max(22, colWidth * 0.54));

    // Grid lines (5 levels for rich vertical visual distribution)
    let gridSvg = "";
    [0, 0.25, 0.5, 0.75, 1].forEach(r => {
      const y = padTop + chartH - (r * chartH);
      const val = Math.round(r * maxVal);
      gridSvg += `
        <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="var(--line)" stroke-dasharray="3,3" stroke-width="1" />
        <text x="${padLeft - 8}" y="${y + 4}" fill="var(--muted)" font-size="10" font-weight="650" text-anchor="end">${val}h</text>
      `;
    });

    // Average line
    const avgY = padTop + chartH - (Math.min(maxVal, avgWeeklyHours) / maxVal * chartH);
    const avgLabel = App.I18n?.t("insights.avgLabel") || (isEn ? "AVG:" : "MEDIA:");
    const avgLineSvg = `
      <line x1="${padLeft}" y1="${avgY}" x2="${width - padRight}" y2="${avgY}" stroke="#eab308" stroke-dasharray="4,4" stroke-width="1.8" />
      <text x="${width - padRight}" y="${avgY - 6}" fill="#eab308" font-size="10" font-weight="800" text-anchor="end">${avgLabel} ${App.Utils.formatTime(avgWeeklyHours)}</text>
    `;

    // Goal line
    let goalLineSvg = "";
    if (dailyGoal > 0 && weeklyGoal <= maxVal) {
      const goalY = padTop + chartH - (weeklyGoal / maxVal * chartH);
      const goalLabel = App.I18n?.t("insights.goalLabel") || (isEn ? "GOAL:" : "META:");
      goalLineSvg = `
        <line x1="${padLeft}" y1="${goalY}" x2="${width - padRight}" y2="${goalY}" stroke="var(--accent)" stroke-opacity="0.45" stroke-dasharray="2,3" stroke-width="1.5" />
        <text x="${padLeft + 6}" y="${goalY - 6}" fill="var(--accent)" font-size="9.5" font-weight="750">${goalLabel} ${App.Utils.formatTime(weeklyGoal)}</text>
      `;
    }

    // Bars
    let barsSvg = "";
    displayWeeks.forEach((w, idx) => {
      const xCenter = padLeft + (idx * colWidth) + (colWidth / 2);
      const xBar = xCenter - (barWidth / 2);

      const totalH = (w.total / maxVal) * chartH;
      const studyH = (w.study / maxVal) * chartH;
      const trackH = (w.tracks / maxVal) * chartH;

      const yBase = padTop + chartH;
      const yStudy = yBase - studyH;
      const yTotal = yBase - totalH;

      barsSvg += `
        <g class="chart-bar-group" tabindex="0" data-week-idx="${idx}" data-week-range="${App.Utils.escapeHtml(w.rangeLabel)}" data-week-total="${App.Utils.formatTime(w.total)}" data-week-study="${App.Utils.formatTime(w.study)}" data-week-tracks="${App.Utils.formatTime(w.tracks)}">
          <title>${w.shortLabel} (${w.rangeLabel}):&#10;Total: ${App.Utils.formatTime(w.total)} | Study: ${App.Utils.formatTime(w.study)} | Tracks: ${App.Utils.formatTime(w.tracks)}</title>
          <!-- Hobby bar (top) -->
          ${trackH > 0 ? `
            <rect x="${xBar}" y="${yTotal}" width="${barWidth}" height="${trackH}" fill="#06b6d4" rx="5" />
          ` : ""}
          <!-- Study bar (bottom) -->
          ${studyH > 0 ? `
            <rect x="${xBar}" y="${yStudy}" width="${barWidth}" height="${studyH}" fill="var(--accent)" rx="5" />
          ` : ""}
          <!-- Total Value above bar -->
          <text x="${xCenter}" y="${Math.max(padTop + 14, yTotal - 7)}" fill="var(--ink)" font-size="10.5" font-weight="800" text-anchor="middle">
            ${w.total > 0 ? App.Utils.formatTime(w.total) : "—"}
          </text>
          <!-- X-Axis Label -->
          <text x="${xCenter}" y="${height - padBottom + 18}" fill="var(--ink)" font-size="10.5" font-weight="750" text-anchor="middle">
            ${w.shortLabel}
          </text>
        </g>
      `;
    });

    const latestW = displayWeeks[displayWeeks.length - 1];
    const latestLabel = App.I18n?.t("insights.latestWeek") || (isEn ? "Latest week" : "Última semana");
    const studyWord = App.I18n?.t("insights.study") || (isEn ? "study" : "estudio");
    const hobbiesWord = App.I18n?.t("insights.hobbies") || (isEn ? "hobbies" : "hobbies");

    return `
      <div class="weekly-comparison-layout">
        <div class="weekly-chart-column">
          <div class="chart-svg-container">
            <svg viewBox="0 0 ${width} ${height}" class="insights-bar-svg" preserveAspectRatio="xMidYMid meet">
              ${gridSvg}
              ${goalLineSvg}
              ${avgLineSvg}
              ${barsSvg}
            </svg>
          </div>
          <!-- Tira de detalle dinámico limpio al pie del gráfico -->
          <div class="weekly-chart-status-strip" id="weeklyChartStatusStrip">
            <span>${latestLabel} (<strong>${latestW ? latestW.shortLabel : "—"}</strong>): <strong>${latestW ? App.Utils.formatTime(latestW.total) : "0 h"}</strong> (${latestW ? App.Utils.formatTime(latestW.study) : "0 h"} ${studyWord} · ${latestW ? App.Utils.formatTime(latestW.tracks) : "0 h"} ${hobbiesWord}).</span>
          </div>
        </div>

        <div class="weekly-metrics-column">
          <div class="weekly-metric-box">
            <span class="weekly-metric-label">🏆 ${App.I18n?.t("insights.peakWeek") || "SEMANA PICO"}</span>
            <strong class="weekly-metric-val">${peakWeek && peakWeek.total > 0 ? peakWeek.shortLabel : "—"}</strong>
            <small class="weekly-metric-sub">${peakWeek && peakWeek.total > 0 ? App.Utils.formatTime(peakWeek.total) : (App.I18n?.t("insights.noRecords") || "Sin registros")}</small>
          </div>
          <div class="weekly-metric-box">
            <span class="weekly-metric-label">📊 ${App.I18n?.t("insights.weeklyAvg") || "MEDIA SEMANAL"}</span>
            <strong class="weekly-metric-val">${App.Utils.formatTime(avgWeeklyHours)}</strong>
            <small class="weekly-metric-sub">${App.I18n?.t("insights.perWeek") || "por semana"}</small>
          </div>
          <div class="weekly-metric-box">
            <span class="weekly-metric-label">🎯 ${App.I18n?.t("insights.goalsMet") || "METAS CUMPLIDAS"}</span>
            <strong class="weekly-metric-val">${dailyGoal > 0 ? `${goalMetWeeks} ${isEn ? "of" : "de"} ${displayWeeks.length}` : (App.I18n?.t("insights.notSet") || "Sin fijar")}</strong>
            <small class="weekly-metric-sub">${dailyGoal > 0 ? `${Math.round((goalMetWeeks / displayWeeks.length) * 100)}% ${App.I18n?.t("insights.consistency") || "consistencia"}` : (App.I18n?.t("insights.fixGoal") || "Fija meta en ajustes")}</small>
          </div>
          <div class="weekly-metric-box">
            <span class="weekly-metric-label">⚖️ ${App.I18n?.t("insights.globalShare") || "REPARTO GLOBAL"}</span>
            <div class="weekly-split-bar" style="display: flex; height: 8px; border-radius: 999px; overflow: hidden; background: rgba(0,0,0,0.06); margin: 6px 0 4px 0;">
              <div class="weekly-split-fill" style="width: ${studyRatioPct}%; background: var(--accent);" title="${studyWord}: ${studyRatioPct}%"></div>
              <div class="weekly-split-fill" style="width: ${trackRatioPct}%; background: #06b6d4;" title="${hobbiesWord}: ${trackRatioPct}%"></div>
            </div>
            <small class="weekly-metric-sub">${studyRatioPct}% ${studyWord} · ${trackRatioPct}% ${hobbiesWord}</small>
          </div>
        </div>
      </div>
    `;
  }

  function renderRadialDiversificationSvg(items, totalHours, diversificationRatio) {
    if (!items || !items.length || totalHours <= 0) {
      return `
        <div class="insights-empty-chart">
          <span>Aún no hay horas registradas para calcular la diversificación.</span>
        </div>
      `;
    }

    const sortedItems = items.filter(it => it.total > 0).sort((a, b) => b.total - a.total);
    const size = 210;
    const radius = 68;
    const strokeWidth = 22;
    const circumference = 2 * Math.PI * radius;

    let segmentsSvg = "";
    let accumulatedOffset = 0;

    sortedItems.forEach(it => {
      const share = it.total / totalHours;
      const strokeLen = share * circumference;
      const offset = circumference - strokeLen;

      segmentsSvg += `
        <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none"
          stroke="${App.Utils.escapeHtml(it.color)}" stroke-width="${strokeWidth}"
          stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"
          stroke-linecap="round"
          transform="rotate(${(accumulatedOffset / circumference) * 360 - 90} ${size / 2} ${size / 2})"
          style="transition: all 0.5s ease;">
          <title>${App.Utils.escapeHtml(it.name)}: ${App.Utils.formatTime(it.total)} (${Math.round(share * 100)}%)</title>
        </circle>
      `;

      accumulatedOffset += strokeLen;
    });

    let legendHtml = "";
    sortedItems.slice(0, 5).forEach(it => {
      const pct = Math.round((it.total / totalHours) * 100);
      legendHtml += `
        <div class="radial-legend-row">
          <span class="radial-color-dot" style="background:${App.Utils.escapeHtml(it.color)}"></span>
          <span class="radial-item-title" title="${App.Utils.escapeHtml(it.name)}">${App.Utils.escapeHtml(it.name)}</span>
          <span class="radial-item-time">${App.Utils.formatTime(it.total)}</span>
          <span class="radial-item-pct">${pct}%</span>
        </div>
      `;
    });

    return `
      <div class="radial-donut-layout">
        <div class="radial-svg-wrapper">
          <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="radial-donut-svg">
            <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="var(--line)" stroke-width="${strokeWidth}" />
            ${segmentsSvg}
          </svg>
          <div class="radial-center-text">
            <span class="radial-center-number">${Math.round(diversificationRatio)}%</span>
            <span class="radial-center-sub">DIVERSIFICACIÓN</span>
          </div>
        </div>
        <div class="radial-legend-list">
          <div class="radial-legend-header">
            <span>Actividad</span>
            <span>Horas</span>
            <span>Peso</span>
          </div>
          ${legendHtml}
        </div>
      </div>
    `;
  }

  function renderMoodCorrelationVisual(moodData) {
    const ratings = [5, 4, 3, 2, 1];
    const maxHoursPerDay = Math.max(1, ...ratings.map(r => moodData[r].count > 0 ? (moodData[r].hours / moodData[r].count) : 0));

    let columnsHtml = "";
    ratings.forEach(r => {
      const data = moodData[r];
      const avg = data.count > 0 ? data.hours / data.count : 0;
      const barHeightPct = Math.min(100, (avg / maxHoursPerDay) * 100);
      const starIcons = "★".repeat(r);

      columnsHtml += `
        <div class="mood-col">
          <div class="mood-col-bar-wrap">
            <div class="mood-col-fill" style="height: ${barHeightPct}%;"></div>
            <span class="mood-col-val">${avg > 0 ? App.Utils.formatTime(avg) : "0 h"}</span>
          </div>
          <div class="mood-col-label">
            <span class="mood-stars">${starIcons}</span>
            <span class="mood-days">${data.count} ${data.count === 1 ? "día" : "días"}</span>
          </div>
        </div>
      `;
    });

    const highMoodCount = moodData[5].count + moodData[4].count;
    const highMoodAvg = highMoodCount > 0 ? (moodData[5].hours + moodData[4].hours) / highMoodCount : 0;
    const lowMoodCount = moodData[2].count + moodData[1].count;
    const lowMoodAvg = lowMoodCount > 0 ? (moodData[2].hours + moodData[1].hours) / lowMoodCount : 0;

    let insightNote = "Puntúa más días con estrellas para desbloquear patrones de energía y fatiga.";
    if (highMoodCount > 0 && lowMoodCount > 0) {
      if (highMoodAvg >= lowMoodAvg * 1.25) {
        insightNote = `¡Sinergia positiva! Rindes un ${Math.round((highMoodAvg / Math.max(0.1, lowMoodAvg) - 1) * 100)}% más en días de buen humor (${App.Utils.formatTime(highMoodAvg)} vs ${App.Utils.formatTime(lowMoodAvg)}). Tu bienestar impulsa tus horas.`;
      } else if (lowMoodAvg > highMoodAvg) {
        insightNote = `Alerta de fatiga: Registras más horas en días de baja satisfacción (${App.Utils.formatTime(lowMoodAvg)} vs ${App.Utils.formatTime(highMoodAvg)}). Considera espaciar los bloques.`;
      } else {
        insightNote = `Rendimiento regular: Mantienes un ritmo parejo independientemente del ánimo diario (${App.Utils.formatTime(highMoodAvg)} en días altos).`;
      }
    } else if (highMoodCount > 0) {
      insightNote = `La mayoría de tus días registrados tienen ánimo positivo (media de ${App.Utils.formatTime(highMoodAvg)}/día).`;
    }

    return `
      <div class="mood-correlation-card">
        <div class="mood-chart-flex">
          ${columnsHtml}
        </div>
        <div class="mood-insight-box">
          <span class="mood-insight-icon">💡</span>
          <span class="mood-insight-text">${App.Utils.escapeHtml(insightNote)}</span>
        </div>
      </div>
    `;
  }

  function renderWeekdayDistribution(weekdayTotals) {
    const daysOrder = [1, 2, 3, 4, 5, 6, 0];
    const maxVal = Math.max(1, ...daysOrder.map(d => weekdayTotals[d].hours));

    let bestDow = 1;
    let maxHours = 0;
    daysOrder.forEach(d => {
      if (weekdayTotals[d].hours > maxHours) {
        maxHours = weekdayTotals[d].hours;
        bestDow = d;
      }
    });

    let barsHtml = "";
    daysOrder.forEach(d => {
      const item = weekdayTotals[d];
      const pct = maxVal > 0 ? (item.hours / maxVal) * 100 : 0;
      const isBest = d === bestDow && item.hours > 0;

      barsHtml += `
        <div class="weekday-bar-row ${isBest ? "highlight-best" : ""}">
          <span class="weekday-name">${item.short}</span>
          <div class="weekday-track">
            <div class="weekday-fill" style="width: ${pct}%;"></div>
          </div>
          <span class="weekday-val">${item.hours > 0 ? App.Utils.formatTime(item.hours) : "—"}</span>
          ${isBest ? `<span class="weekday-best-badge">Pico</span>` : ""}
        </div>
      `;
    });

    return `
      <div class="weekday-distribution-card">
        <div class="weekday-list">
          ${barsHtml}
        </div>
        <div class="weekday-footer-note">
          <span>Día con mayor volumen: <strong>${weekdayTotals[bestDow].name}</strong> (${App.Utils.formatTime(weekdayTotals[bestDow].hours)})</span>
        </div>
      </div>
    `;
  }

  function renderSubjectsHealthTable(activeSubjects, totalsBySubject, subSingular) {
    if (!activeSubjects.length) {
      return `<div class="insights-empty-chart">No hay materias configuradas.</div>`;
    }

    const tasks = App.State.state?.checklistTasks || [];
    const ranking = App.Stats.buildSubjectRiskRanking ? App.Stats.buildSubjectRiskRanking(
      activeSubjects.map(s => ({ name: s.name, total: totalsBySubject[s.name] || 0, difficulty: App.Tasks.getSubjectDifficulty(s.name) })),
      App.Stats.getStatsRangeKeys()
    ) : [];

    let rowsHtml = "";
    activeSubjects.forEach(s => {
      const hours = totalsBySubject[s.name] || 0;
      const diff = App.Tasks.getSubjectDifficulty(s.name);
      const riskInfo = ranking.find(r => r.name === s.name);
      const score = riskInfo ? riskInfo.score : 0;
      const pendingTasks = tasks.filter(t => t.linkType === "subject" && t.linkKey === s.name && !t.completed).length;

      let statusBadge = `<span class="health-badge healthy">Al día</span>`;
      if (score >= 70) {
        statusBadge = `<span class="health-badge danger">Atención Prioritaria</span>`;
      } else if (score >= 40) {
        statusBadge = `<span class="health-badge warning">Reforzar</span>`;
      }

      const daysAgo = riskInfo?.daysSinceLastStudy;
      const lastSessionText = daysAgo === 0 ? "Hoy" : (daysAgo === 1 ? "Ayer" : (daysAgo !== null ? `Hace ${daysAgo} días` : "Sin sesiones"));

      rowsHtml += `
        <div class="health-table-row">
          <div class="health-cell-name">
            <span class="health-color-indicator" style="background:${App.Utils.escapeHtml(s.color)}"></span>
            <div>
              <strong>${App.Utils.escapeHtml(s.name)}</strong>
              <small>Dificultad ${diff}/5 · ${pendingTasks} tareas pendientes</small>
            </div>
          </div>
          <div class="health-cell-hours">
            <strong>${App.Utils.formatTime(hours)}</strong>
            <small>acumuladas</small>
          </div>
          <div class="health-cell-recency">
            <span>${lastSessionText}</span>
          </div>
          <div class="health-cell-status">
            ${statusBadge}
          </div>
        </div>
      `;
    });

    return `
      <div class="health-table-wrapper">
        <div class="health-table-header">
          <span>${App.Utils.escapeHtml(subSingular)}</span>
          <span>Dedicación</span>
          <span>Último Repaso</span>
          <span>Diagnóstico</span>
        </div>
        ${rowsHtml}
      </div>
    `;
  }

  // --- EXACTAMENTE 3 DIRECTRICES ESTRATÉGICAS DE CRECIMIENTO ---
  function renderActionableDirectives(data) {
    const directives = [];

    // Pilar 1: Ritmo y Metas Diarias
    if (data.dailyGoal > 0) {
      if (data.goalPct >= 75) {
        directives.push({
          pillar: "RITMO & METAS",
          icon: "🎯",
          title: `Meta diaria consolidada (${data.goalPct}% de éxito)`,
          desc: `Has cumplido tu objetivo de ${data.dailyGoal}h en ${data.goalMetDays} de ${data.elapsedDays} días. Mantienes una disciplina sólida; tu prioridad es no aumentar la exigencia bruscamente para proteger esta constancia.`
        });
      } else {
        directives.push({
          pillar: "RITMO & METAS",
          icon: "⚡",
          title: `Optimización de meta diaria (${data.goalMetDays}/${data.elapsedDays} días)`,
          desc: `Estás alcanzando la meta de ${data.dailyGoal}h el ${data.goalPct}% del tiempo. Te recomendamos asegurar primero un bloque base de ${Math.max(1, Math.round(data.dailyGoal * 0.7))}h en días con menor energía antes de elevar el listón.`
        });
      }
    } else {
      if (data.regularityScore >= 75) {
        directives.push({
          pillar: "RITMO & METAS",
          icon: "🌊",
          title: `Excelente regularidad natural (${data.regularityScore}%)`,
          desc: `Tus horas diarias son muy estables sin necesidad de una meta explícita. Para un control aún más preciso, define tu objetivo diario en Ajustes.`
        });
      } else {
        directives.push({
          pillar: "RITMO & METAS",
          icon: "📌",
          title: "Establece un ancla de tiempo diario",
          desc: "Presentas oscilaciones entre días intensivos y días sin registros. Configurar una meta diaria en Ajustes te ayudará a estabilizar el avance continuo."
        });
      }
    }

    // Pilar 2: Diversificación y Equilibrio de Actividades
    if (data.diversificationRatio >= 70) {
      directives.push({
        pillar: "EQUILIBRIO & CARGA",
        icon: "🔄",
        title: `Gran cobertura de áreas (${Math.round(data.diversificationRatio)}%)`,
        desc: `Estás distribuyendo tu tiempo activamente en ${data.itemsWithHours} de tus ${data.items.length} asignaturas y hobbies. Ninguna responsabilidad clave está quedando en el olvido.`
      });
    } else if (data.diversificationRatio >= 45) {
      directives.push({
        pillar: "EQUILIBRIO & CARGA",
        icon: "⚖️",
        title: "Regla del contacto mínimo semanal",
        desc: `Concentras el esfuerzo en pocas áreas (${data.itemsWithHours}/${data.items.length}). Dedica un bloque semanal de al menos 30-45 minutos a tus materias secundarias para evitar que se acumule materia pendiente.`
      });
    } else {
      directives.push({
        pillar: "EQUILIBRIO & CARGA",
        icon: "🚨",
        title: "Alerta de materias o hobbies desatendidos",
        desc: `Más de la mitad de tus proyectos configurados tienen 0 horas acumuladas. Revisa la tabla de salud inferior y programa una sesión corta de reactivación.`
      });
    }

    // Pilar 3: Energía, Bienestar y Tendencia
    const ratedCount = data.moodData[5].count + data.moodData[4].count + data.moodData[3].count + data.moodData[2].count + data.moodData[1].count;
    if (data.wowDeltaHours > 0) {
      directives.push({
        pillar: "ENERGÍA & TENDENCIA",
        icon: "📈",
        title: `Crecimiento semanal positivo (+${App.Utils.formatTime(data.wowDeltaHours)})`,
        desc: `Has incrementado un ${data.wowDeltaPct}% tu dedicación respecto a la semana pasada. Aprovecha este impulso para rematar las tareas más complejas de la lista.`
      });
    } else if (ratedCount > 0) {
      const highAvg = (data.moodData[5].count + data.moodData[4].count) > 0 ? (data.moodData[5].hours + data.moodData[4].hours) / (data.moodData[5].count + data.moodData[4].count) : 0;
      directives.push({
        pillar: "ENERGÍA & BIENESTAR",
        icon: "✨",
        title: `Pico de rendimiento en días positivos (${App.Utils.formatTime(highAvg)}/día)`,
        desc: `Tus registros confirman que tu mayor productividad coincide con días de alta motivación y energía. Prioriza el descanso reparador para maximizar tus horas útiles.`
      });
    } else {
      directives.push({
        pillar: "ENERGÍA & BIENESTAR",
        icon: "🌟",
        title: "Puntúa tus sensaciones diarias",
        desc: "Asignar estrellas al final de cada jornada te permitirá descubrir qué tipo de descanso potencia tu rendimiento al día siguiente."
      });
    }

    return `
      <div class="insights-tips-grid">
        ${directives.slice(0, 3).map(d => `
          <div class="insights-tip-card">
            <span class="insights-tip-icon">${d.icon}</span>
            <div>
              <span class="insights-pillar-badge">${App.Utils.escapeHtml(d.pillar)}</span>
              <h4>${App.Utils.escapeHtml(d.title)}</h4>
              <p>${App.Utils.escapeHtml(d.desc)}</p>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  }

  // --- BASE DE CONOCIMIENTO PREDEFINIDA PARA CADA RECUADRO INTERACTIVO ---
  const INSIGHTS_KNOWLEDGE_BASE = {
    priorities: {
      title: "Prioridades abiertas",
      icon: "🧭",
      meaning: "Esta cola no intenta convertir tu actividad en una nota arbitraria. Reúne solo señales que pueden requerir una decisión: tareas vencidas, tareas próximas, asignaturas con riesgo y eventos cercanos vinculados.",
      getDiagnosis: (d) => d.attentionItems.length
        ? `Hay **${d.attentionItems.length} prioridades** que conviene revisar. ${d.overdueTasks ? `Tienes **${d.overdueTasks} tareas vencidas**. ` : ""}${d.dueSoonTasks ? `Además, hay **${d.dueSoonTasks} tareas para los próximos 7 días**.` : ""}`
        : "No se detectan prioridades inmediatas con los datos actuales.",
      getCurrentAdvice: (d) => d.attentionItems.length
        ? { situation: "Cola de atención activa", phrase: "No intentes resolverlo todo a la vez.", advice: "Empieza por la tarea vencida o por la asignatura con entrega más cercana. Después registra una sesión breve y vuelve a comprobar la cola." }
        : { situation: "Sin alertas inmediatas", phrase: "Tu calendario no muestra bloqueos urgentes.", advice: "Usa este margen para mantener sesiones pequeñas y anticipar la siguiente entrega antes de que entre en la zona de riesgo." },
      scenarios: [
        { range: "Tareas vencidas", label: "Urgente", text: "Trabajo cuyo plazo ya ha pasado.", tip: "Resolver o reprogramar explícitamente." },
        { range: "Próximos 7 días", label: "Planificar", text: "Trabajo o eventos que pueden cambiar tu semana.", tip: "Reservar una sesión concreta en el calendario." },
        { range: "Riesgo académico", label: "Reforzar", text: "Asignaturas con poca cobertura, dificultad o inactividad.", tip: "Priorizar el siguiente bloque de estudio." }
      ]
    },
    score: {
      title: "Puntuación Global de Rendimiento",
      icon: "🏆",
      meaning: "Es un indicador ejecutivo compuesto (0-100) que resume la salud global de tu desarrollo. Pondera el cumplimiento de tu meta diaria (30%), la regularidad del ritmo (25%), la diversificación entre asignaturas/hobbies (20%), el estado anímico y bienestar (15%) y la racha continuada (10%). No mide solo 'echar muchas horas', sino la calidad y sostenibilidad de tu trabajo.",
      getDiagnosis: (d) => `Tu puntuación actual es de **${d.globalScore}/100**, lo que te sitúa en el nivel **${d.globalScore >= 90 ? "Rendimiento Élite" : (d.globalScore >= 75 ? "Consistente y Óptimo" : (d.globalScore >= 55 ? "Buen Ritmo" : "En Desarrollo"))}**.`,
      getCurrentAdvice: (d) => {
        if (d.globalScore >= 90) return { situation: "Puntuación ≥ 90 (Nivel Élite)", phrase: "Tu disciplina, constancia y equilibrio son extraordinarios.", advice: "No busques forzar más horas; tu gran reto ahora es proteger tu descanso y mantener este ritmo sin agotamiento." };
        if (d.globalScore >= 75) return { situation: "Puntuación 75 - 89 (Nivel Óptimo)", phrase: "Avanzas de forma sólida y constante en casi todas tus áreas.", advice: "Revisa si tienes alguna asignatura rezagada o si estás bajando el ritmo en días concretos para alcanzar el nivel élite." };
        if (d.globalScore >= 55) return { situation: "Puntuación 55 - 74 (Buen Ritmo)", phrase: "Tienes actividad regular pero con fluctuaciones o metas sin cerrar.", advice: "Asegura sesiones mínimas de 30-45 minutos en tus días flojos para elevar tu puntuación base de forma estable." };
        return { situation: "Puntuación < 55 (En Construcción)", phrase: "Estás en una fase de arranque o con ritmo irregular.", advice: "Define una meta diaria muy alcanzable en Ajustes (ej. 1-2 horas) para acumular victorias rápidas y ganar tracción." };
      },
      scenarios: [
        { range: "≥ 90 puntos", label: "Élite", text: "Excelente equilibrio, alta fidelidad a metas y descanso sano.", tip: "Consolidar el ritmo y evitar la autoexigencia extrema." },
        { range: "75 - 89 puntos", label: "Óptimo", text: "Ritmo productivo muy consistente con pequeñas fugas puntuales.", tip: "Atender materias secundarias y mantener el fin de semana balanceado." },
        { range: "55 - 74 puntos", label: "Buen Ritmo", text: "Progreso activo pero con días vacíos o metas desajustadas.", tip: "Fijar un mínimo diario garantizado y evitar posponer temas duros." },
        { range: "< 55 puntos", label: "En Desarrollo", text: "Ritmo disperso o sin registros suficientes para estabilizar métricas.", tip: "Reducir la meta inicial y registrar bloques diarios pequeños." }
      ]
    },
    regularity: {
      title: "Índice de Regularidad",
      icon: "🌊",
      meaning: "Evalúa cómo de estables son tus horas día tras día. Analiza la dispersión de tu dedicación frente a tu media. Premia el flujo continuo y penaliza el 'efecto montaña rusa' (días de atracón de 8 horas seguidos de múltiples días a cero).",
      getDiagnosis: (d) => `Tu índice de regularidad es del **${d.regularityScore}%**. Tu media diaria en este periodo es de **${App.Utils.formatTime(d.meanDaily)}/día**.`,
      getCurrentAdvice: (d) => {
        if (d.regularityScore >= 80) return { situation: "Regularidad ≥ 80% (Flujo Estable)", phrase: "Tu dedicación diaria es excepcionalmente uniforme.", advice: "Este es el modelo más eficaz para la memoria a largo plazo: dosis diarias asimilables sin fatiga cognitiva." };
        if (d.regularityScore >= 60) return { situation: "Regularidad 60 - 79% (Moderada)", phrase: "Ritmo aceptable con variaciones lógicas de fines de semana.", advice: "Procura que tus días de descanso sean activos y no caigan a cero si tienes tareas pendientes acumuladas." };
        return { situation: "Regularidad < 60% (Picos y Valles)", phrase: "Presentas alternancia pronunciada entre jornadas intensas y días vacíos.", advice: "Ponte un tope máximo en tus días fuertes y un suelo mínimo de 30 minutos en días tranquilos para evitar el desgaste." };
      },
      scenarios: [
        { range: "≥ 80%", label: "Constante", text: "Avanzas sin picos ni valles; hábito blindado.", tip: "Ideal para la retención y la tranquilidad mental." },
        { range: "60 - 79%", label: "Flexible", text: "Fluctuaciones moderadas con buen ritmo semanal.", tip: "Cuidar la inercia tras los fines de semana." },
        { range: "< 60%", label: "Errático", text: "Efecto atracón seguido de fatiga y días en blanco.", tip: "Establecer sesiones mínimas de 30 min para proteger el hábito." }
      ]
    },
    goal: {
      title: "Objetivo Diario & Metas de Tiempo",
      icon: "🎯",
      meaning: "Mide qué porcentaje de los días evaluados alcanzas o superas el volumen de horas que te has propuesto en Ajustes. Puedes configurar objetivos globales diarios y metas específicas por cada asignatura y hobby.",
      getDiagnosis: (d) => d.dailyGoal > 0
        ? `Tienes una meta diaria de **${d.dailyGoal}h**. La has alcanzado en **${d.goalMetDays} de ${d.elapsedDays} días** (**${d.goalPct}%** de cumplimiento).`
        : "Actualmente no tienes un objetivo diario numérico configurado en Ajustes.",
      getCurrentAdvice: (d) => {
        if (d.dailyGoal <= 0) return { situation: "Sin objetivo fijado", phrase: "Aún no mides tu avance frente a una meta diaria definida.", advice: "Haz clic en 'Ajustes' en la tarjeta superior para definir una meta (ej. 4h, 6h o las que se adapten a tu curso)." };
        if (d.goalPct >= 80) return { situation: "Cumplimiento ≥ 80%", phrase: "Dominas tu meta diaria con soltura y disciplina.", advice: "Tu compromiso es impecable. Si te sientes con margen, puedes elevar ligeramente la meta en Ajustes." };
        if (d.goalPct >= 50) return { situation: "Cumplimiento 50 - 79%", phrase: "Cumples la meta la mitad o más de los días.", advice: "Detecta qué obstáculos surgen en los días no cumplidos para despejar distracciones recurrentes." };
        return { situation: "Cumplimiento < 50%", phrase: "La meta actual está por encima de tu dedicación real sostenida.", advice: "Ajusta la meta a un valor más realista en Ajustes para generar victorias constantes que refuercen tu moral." };
      },
      scenarios: [
        { range: "≥ 80%", label: "Dominado", text: "Meta plenamente integrada en tu rutina habitual.", tip: "Considerar incrementar 30-45 minutos si buscas mayor exigencia." },
        { range: "50 - 79%", label: "En Progreso", text: "Buen avance con días de interrupción.", tip: "Proteger bloques de tiempo prioritarios a primera hora del día." },
        { range: "< 50%", label: "Desfasado", text: "Meta demasiado alta respecto a la realidad del calendario.", tip: "Reducir la meta en Ajustes para recuperar la sensación de logro." }
      ]
    },
    trend: {
      title: "Tendencia Semanal (Week-over-Week)",
      icon: "📈",
      meaning: "Compara el volumen de horas de la semana actual con la semana anterior completa. Indica si tu inercia de trabajo se está acelerando, consolidando o desacelerando.",
      getDiagnosis: (d) => `Esta semana registras **${App.Utils.formatTime(d.curWeek ? d.curWeek.total : 0)}** frente a **${App.Utils.formatTime(d.prevWeek ? d.prevWeek.total : 0)}** de la semana previa (variación de **${d.wowDeltaHours >= 0 ? "+" : ""}${App.Utils.formatTime(d.wowDeltaHours)}**, **${d.wowDeltaHours >= 0 ? "+" : ""}${d.wowDeltaPct}%**).`,
      getCurrentAdvice: (d) => {
        if (d.wowDeltaHours > 2) return { situation: "Crecimiento marcado (> +2h)", phrase: "Estás en una fase de aceleración positiva.", advice: "Asegúrate de que este aumento se apoya en bloques enfocados y no en sesiones atropelladas a última hora." };
        if (d.wowDeltaHours >= -2) return { situation: "Estabilidad (±2h)", phrase: "Mantienes un volumen equilibrado semana a semana.", advice: "La constancia entre semanas es la mayor fortaleza de un estudiante o profesional de alto rendimiento." };
        return { situation: "Descenso (> -2h)", phrase: "Esta semana registra menos dedicación que la previa.", advice: "Si coincide con un descanso programado, es positivo. Si no, programa un bloque breve para reactivar la semana." };
      },
      scenarios: [
        { range: "> +15%", label: "Aceleración", text: "Incremento significativo de horas respecto a la semana pasada.", tip: "Consolidar los nuevos temas sin comprometer horas de sueño." },
        { range: "± 10%", label: "Estable", text: "Ritmo consolidado y predecible.", tip: "Mantener la estructura que ya te está funcionando." },
        { range: "< -15%", label: "Bajada", text: "Descenso notable en las horas registradas.", tip: "Comprobar si hay fatiga o retomar con una sesión sencilla." }
      ]
    },
    "weekly-bars": {
      title: "Comparativa Semana a Semana",
      icon: "📊",
      meaning: "Muestra la evolución cronológica del tiempo dedicado semana a semana, separando visualmente el esfuerzo académico (asignaturas) de tus proyectos personales o descanso (hobbies). Permite detectar ciclos de alta carga y fases de recuperación.",
      getDiagnosis: (d) => `Tu media semanal en las últimas semanas es de **${App.Utils.formatTime(d.weeksList.length ? d.totalHours / Math.max(1, d.weeksList.length) : 0)}/semana**.`,
      getCurrentAdvice: (d) => ({
        situation: "Análisis de distribución semanal",
        phrase: "Observa la proporción entre barras de estudio y hobbies en cada periodo.",
        advice: "Las semanas con 65-80% de estudio y 20-35% de hobbies son las más sostenibles. Semanas con 100% estudio suelen preceder caídas de energía en la semana posterior."
      }),
      scenarios: [
        { range: "Proporción 70/30", label: "Equilibrado", text: "Foco académico con tiempo suficiente para hobbies y desconexión.", tip: "Patrón ideal para prevenir el agotamiento." },
        { range: "Proporción 100/0", label: "Sobrecarga", text: "Cero tiempo en actividades de descompresión.", tip: "Integrar al menos un bloque de hobby para despejar la mente." },
        { range: "Caídas post-entrega", label: "Compensación", text: "Semanas muy bajas tras semanas de picos.", tip: "Planificar descansos deliberados en lugar de frenazos forzados." }
      ]
    },
    diversification: {
      title: "Diversificación & Equilibrio Radial",
      icon: "🎯",
      meaning: "Evalúa cómo se reparte tu tiempo entre todas las asignaturas y hobbies que tienes dados de alta. Un reparto equilibrado previene que materias complejas queden desatendidas hasta semanas previas a exámenes.",
      getDiagnosis: (d) => `Tienes un **${Math.round(d.diversificationRatio)}%** de diversificación. Dedicas tiempo a **${d.itemsWithHours} de tus ${d.items.length}** áreas dadas de alta.`,
      getCurrentAdvice: (d) => {
        if (d.diversificationRatio >= 70) return { situation: "Diversificación ≥ 70%", phrase: "Distribución muy equilibrada entre todas tus responsabilidades.", advice: "Mantén este reparto; rotar de materia favorece la consolidación de la memoria." };
        if (d.diversificationRatio >= 45) return { situation: "Diversificación 45 - 69%", phrase: "Foco centrado en 2 o 3 áreas mientras otras quedan en segundo plano.", advice: "Aplica la regla del contacto mínimo: dedica al menos 30 min por semana a cada asignatura secundaria." };
        return { situation: "Diversificación < 45%", phrase: "Hiperenfoque o materias completamente abandonadas.", advice: "Revisa qué materias están a cero horas; la procrastinación en materias difíciles genera urgencias críticas." };
      },
      scenarios: [
        { range: "≥ 70%", label: "Equilibrado", text: "Contacto activo con la casi totalidad de tus proyectos.", tip: "Excelente salud en el seguimiento global." },
        { range: "45 - 69%", label: "Foco Parcial", text: "Sobreatención a unas pocas materias.", tip: "Programar sesiones cortas para las materias en riesgo." },
        { range: "< 45%", label: "Descompensado", text: "Múltiples materias con cero dedicación acumulada.", tip: "Desbloquear la primera sesión de repaso de inmediato." }
      ]
    },
    mood: {
      title: "Correlación Energía / Ánimo vs Productividad",
      icon: "⚡",
      meaning: "Cruza la valoración con estrellas (1★ a 5★) que introduces cada día con las horas reales registradas. Revela si tu motor principal es la motivación o la presión, y te alerta de posibles fases de fatiga crónica.",
      getDiagnosis: (d) => {
        const highCount = d.moodData[5].count + d.moodData[4].count;
        const lowCount = d.moodData[2].count + d.moodData[1].count;
        return `Has registrado **${highCount} días** con ánimo alto (4-5★) y **${lowCount} días** con ánimo bajo o exigente (1-2★).`;
      },
      getCurrentAdvice: (d) => {
        const highCount = d.moodData[5].count + d.moodData[4].count;
        const highAvg = highCount > 0 ? (d.moodData[5].hours + d.moodData[4].hours) / highCount : 0;
        const lowCount = d.moodData[2].count + d.moodData[1].count;
        const lowAvg = lowCount > 0 ? (d.moodData[2].hours + d.moodData[1].hours) / lowCount : 0;
        if (highCount > 0 && lowCount > 0 && highAvg > lowAvg) {
          return { situation: "Sinergia Bienestar-Horas", phrase: "Tus horas aumentan cuando te sientes motivado y enérgico.", advice: "Cuidar tu sueño, deporte y hobbies produce un retorno directo en tus resultados académicos." };
        }
        if (highCount > 0 && lowCount > 0 && lowAvg > highAvg) {
          return { situation: "Alerta de Fatiga por Presión", phrase: "Acumulas más horas precisamente en días con baja satisfacción.", advice: "Cuidado con la trampa del presentismo: estudiar muchas horas con la mente agotada reduce drásticamente la retención." };
        }
        return { situation: "Ritmo Estable", phrase: "Mantienes una dedicación constante independiente del ánimo diario.", advice: "Sigue puntuando al final de cada jornada para enriquecer el algoritmo de predicción." };
      },
      scenarios: [
        { range: "Alta correlación positiva", label: "Motor de Bienestar", text: "Rendimiento óptimo cuando estás descansado y animado.", tip: "Priorizar hábitos de salud para potenciar tus horas." },
        { range: "Correlación negativa", label: "Sobrecarga", text: "Más horas en días de 1-2★ por urgencias o estrés.", tip: "Planificar descansos obligatorios para evitar burnout." },
        { range: "Sin correlación clara", label: "Disciplinado", text: "Horas estables independientemente de cómo te sientas.", tip: "Excelente profesionalidad y control de la procrastinación." }
      ]
    },
    weekday: {
      title: "Patrón Semanal de Trabajo",
      icon: "📅",
      meaning: "Agrega tus horas acumuladas de Lunes a Domingo para identificar tus 'Días Pico' naturales de máxima concentración y tus días habituales de descanso o dispersión.",
      getDiagnosis: (d) => {
        let bestDay = "Lunes";
        let maxH = 0;
        Object.values(d.weekdayTotals).forEach(w => { if (w.hours > maxH) { maxH = w.hours; bestDay = w.name; } });
        return `Tu día de mayor volumen acumulado es el **${bestDay}** (**${App.Utils.formatTime(maxH)}** totales).`;
      },
      getCurrentAdvice: (d) => ({
        situation: "Organización estratégica de la semana",
        phrase: "Conocer tus días pico te permite colocar las tareas más duras en el momento oportuno.",
        advice: "Programa los temas más complejos o nuevos en tus días pico y reserva los días valle para tareas mecánicas, repasos ligeros o descanso."
      }),
      scenarios: [
        { range: "Pico a inicio de semana", label: "Arranque Fuerte", text: "Lunes y Martes concentran la mayor carga.", tip: "Aprovechar la energía inicial para temas nuevos." },
        { range: "Pico a fin de semana", label: "Modo Entrega", text: "Viernes o fin de semana muy cargados.", tip: "Procurar adelantar trabajo para no agotar el fin de semana." },
        { range: "Reparto uniforme", label: "Ritmo Parejo", text: "Carga similar todos los días de la semana.", tip: "Comprobar que dispones de al menos 1 día de desconexión." }
      ]
    },
    health: {
      title: "Diagnóstico Estratégico por Asignatura",
      icon: "🩺",
      meaning: "Evalúa en tiempo real el estado de salud de cada materia cruzando: horas dedicadas, días transcurridos desde el último repaso, nivel de dificultad y tareas pendientes atrasadas vinculadas en el checklist.",
      getDiagnosis: (d) => `Estás gestionando **${d.activeSubjects.length} asignaturas** activas en este periodo.`,
      getCurrentAdvice: (d) => ({
        situation: "Priorización por riesgo de olvido",
        phrase: "La curva del olvido actúa rápidamente tras 5-7 días sin contacto con un tema.",
        advice: "Da prioridad a las materias marcadas en 'Atención Prioritaria' o 'Reforzar', realizando un repaso corto antes de que el coste de volver a empezar sea mayor."
      }),
      scenarios: [
        { range: "Al día", label: "Saludable", text: "Repaso reciente y cobertura de horas adecuada.", tip: "Mantener el ciclo de revisiones periódicas." },
        { range: "Reforzar", label: "Alerta Media", text: "Más de 5 días sin sesión o avance por debajo del 50%.", tip: "Agendar una sesión de 45 minutos esta misma semana." },
        { range: "Atención Prioritaria", label: "Crítico", text: "Materia difícil con tareas atrasadas o semanas sin contacto.", tip: "Desbloquear de inmediato con un repaso del índice general." }
      ]
    },
    "tracker-adherence": {
      title: "Tasa de Adherencia a Rutinas",
      icon: "📋",
      meaning: "Mide el porcentaje de cumplimiento real de tus hábitos frente al total de compromisos diarios programados en el periodo evaluado. Una tasa saludable demuestra que tus hábitos están integrados en tu vida diaria sin sobrecargarte.",
      getDiagnosis: (d) => `Tu tasa de adherencia es del **${d.adherenceRate}%** (${d.totalChecksDone} registros completados de ${d.totalScheduled} programados). Has estado activo en **${d.activeDays} de ${d.totalDays} días**.`,
      getCurrentAdvice: (d) => {
        if (d.adherenceRate >= 80) return { situation: "Adherencia ≥ 80% (Hábito Consolidado)", phrase: "Tu sistema de rutinas funciona con fluidez y precisión.", advice: "Protege este ritmo y resiste la tentación de sobrecargar tu lista con demasiados hábitos nuevos." };
        if (d.adherenceRate >= 50) return { situation: "Adherencia 50 - 79% (Constancia Moderada)", phrase: "Avanzas bien pero experimentas días de abandono.", advice: "Revisa qué hábitos específicos se quedan sin marcar y reduce su dificultad o conéctalos a un disparador claro." };
        return { situation: "Adherencia < 50% (Fricción en el Sistema)", phrase: "Tu tasa de cumplimiento está por debajo de lo deseado.", advice: "Reduce el número de hábitos en el Tracker a un máximo de 2 o 3 esenciales hasta recuperar la inercia diaria." };
      },
      scenarios: [
        { range: "≥ 80%", label: "Consolidado", text: "Hábitos ejecutados casi a diario de forma automática.", tip: "Mantener la inercia y vigilar no saturarse." },
        { range: "50 - 79%", label: "En Progreso", text: "Cumplimiento estable con caídas en días atareados.", tip: "Preparar un plan de contingencia para días de mucho trabajo." },
        { range: "< 50%", label: "Sobrecarga", text: "Excesiva fricción o demasiados hábitos a la vez.", tip: "Eliminar hábitos secundarios y centrarse en 1 o 2 vitales." }
      ]
    },
    "tracker-streak": {
      title: "Racha Media & Continuidad",
      icon: "🔥",
      meaning: "Evalúa la cantidad de días consecutivos ininterrumpidos en los que marcas tus hábitos. No romper la cadena genera impulso psicológico y reduce la energía necesaria para iniciar cada actividad.",
      getDiagnosis: (d) => `Tu racha media actual es de **${d.avgStreak} días**. Tu racha más larga registrada en este periodo es de **${d.maxActiveStreak} días**.`,
      getCurrentAdvice: (d) => {
        if (d.avgStreak >= 7) return { situation: "Racha ≥ 7 días (Inercia Total)", phrase: "Tienes una continuidad impecable.", advice: "La inercia juega a tu favor. Recuerda la regla de oro: nunca faltes dos días seguidos para no romper la identidad del hábito." };
        if (d.avgStreak >= 3) return { situation: "Racha 3 - 6 días (Cadena Activa)", phrase: "Empiezas a consolidar bloques de días consecutivos.", advice: "El paso de 3 a 7 días es donde más resistencia mental se siente. Mantén la concentración en el objetivo de hoy." };
        return { situation: "Racha < 3 días (Cadena Frágil)", phrase: "Se producen cortes frecuentes en la continuidad.", advice: "Céntrate exclusivamente en el hábito más sencillo y logra una mini-racha de 3 días consecutivos para ganar tracción." };
      },
      scenarios: [
        { range: "≥ 14 días", label: "Automatizado", text: "El hábito ya forma parte de tu identidad diaria.", tip: "Seguir celebrando el progreso sin confiarse." },
        { range: "4 - 13 días", label: "En Consolidación", text: "Cadena sólida que requiere atención consciente.", tip: "Nunca dejar pasar 2 días seguidos." },
        { range: "1 - 3 días", label: "Fase Inicial", text: "Alta vulnerabilidad a imprevistos y pereza.", tip: "Bajar la dificultad a la versión mínima." }
      ]
    },
    "tracker-wow": {
      title: "Evolución Semanal de Hábitos (WoW)",
      icon: "📈",
      meaning: "Compara el total de hábitos completados en la semana actual con la semana anterior. Permite saber si tu constancia está en ascenso o si estás sufriendo una desaceleración.",
      getDiagnosis: (d) => `Esta semana llevas **${d.curWeek ? d.curWeek.checks : 0} hábitos completados** frente a **${d.prevWeek ? d.prevWeek.checks : 0}** de la semana previa (variación de **${d.wowDeltaChecks >= 0 ? "+" : ""}${d.wowDeltaChecks}**, **${d.wowDeltaChecks >= 0 ? "+" : ""}${d.wowDeltaPct}%**).`,
      getCurrentAdvice: (d) => {
        if (d.wowDeltaChecks > 0) return { situation: "Tendencia Positiva", phrase: "Estás mejorando tu disciplina semanal.", advice: "Usa este momento de alta motivación para consolidar tus rutinas más tempranas." };
        if (d.wowDeltaChecks === 0) return { situation: "Estabilidad Semanal", phrase: "Mantienes exactamente el mismo volumen de checks.", advice: "La estabilidad es excelente; procura asegurar tus hábitos antes del anochecer." };
        return { situation: "Descenso Semanal", phrase: "Registras menos hábitos completados que la semana previa.", advice: "No te desanimes; detecta si ha habido una sobrecarga de exámenes o trabajo y reajusta tus expectativas." };
      },
      scenarios: [
        { range: "Aumento > +20%", label: "Aceleración", text: "Mayor dedicación y foco en tus rutinas.", tip: "Asegurar que sea sostenible en el tiempo." },
        { range: "Variación ± 10%", label: "Ritmo Fijo", text: "Constancia predecible y sólida.", tip: "Mantener los disparadores habituales." },
        { range: "Descenso > -20%", label: "Pérdida de Foco", text: "Fricción o desatención de la lista de rutinas.", tip: "Revisar los hábitos en el Tracker y reactivar los más fáciles." }
      ]
    },
    "tracker-star": {
      title: "Hábito Estrella vs Hábito en Riesgo",
      icon: "⭐",
      meaning: "Identifica tu hábito con mayor tasa de éxito (el que dominas) y lo contrasta con el hábito que más dificultades presenta. Esta comparativa te permite usar el hábito fuerte como ancla para arrastrar al hábito débil.",
      getDiagnosis: (d) => d.starHabit
        ? `Tu hábito estrella es **${d.starHabit.emoji} ${d.starHabit.name}** con un **${d.starHabit.adherencePct}% de éxito** (${d.starHabit.checks} días).${d.atRiskHabit && d.atRiskHabit.id !== d.starHabit.id ? ` Tu hábito con mayor margen de mejora es **${d.atRiskHabit.emoji} ${d.atRiskHabit.name}** (${d.atRiskHabit.adherencePct}%).` : ""}`
        : "Aún no hay suficientes registros de hábitos para clasificar tus rutinas.",
      getCurrentAdvice: (d) => {
        if (!d.starHabit) return { situation: "Sin datos", phrase: "Marca hábitos en el Tracker para analizar tus puntos fuertes.", advice: "Dirígete a la pestaña Tracker y pulsa en los checks del mes." };
        return {
          situation: "Técnica del Hábito Ancla",
          phrase: `Ejecuta tu hábito en riesgo justo después de ${d.starHabit.name}.`,
          advice: "Aprovecha la inercia positiva de tu hábito consolidado para iniciar sin pensar el hábito que más te cuesta."
        };
      },
      scenarios: [
        { range: "Éxito ≥ 85%", label: "Hábito Estrella", text: "Hábito integrado de manera natural en tu día.", tip: "Utilizar como ancla para nuevos hábitos." },
        { range: "Éxito 40 - 70%", label: "Hábito Medio", text: "Progreso variable según la energía del día.", tip: "Vincular a un momento exacto del día." },
        { range: "Éxito < 40%", label: "Hábito en Riesgo", text: "Alta tasa de olvido o resistencia.", tip: "Reducir la exigencia a la mitad." }
      ]
    },
    "tracker-weekly-bars": {
      title: "Comparativa Semanal de Cumplimiento",
      icon: "📊",
      meaning: "Visualiza la evolución de hábitos completados semana a semana. Te ayuda a detectar en qué semanas tu disciplina fue más alta y en cuáles bajó la guardia.",
      getDiagnosis: (d) => `En las semanas analizadas has completado un total de **${d.totalChecksDone} hábitos**.`,
      getCurrentAdvice: (d) => ({
        situation: "Análisis de ciclos semanales",
        phrase: "Observa si tus semanas coinciden con entregas académicas o cambios de rutina.",
        advice: "Cuando preveas una semana intensa de exámenes, activa un 'modo mínimo de supervivencia' para tus hábitos más esenciales en lugar de abandonarlos todos."
      }),
      scenarios: [
        { range: "Semanas altas", label: "Consistencia", text: "Alto volumen de hábitos cumplidos de forma continuada.", tip: "Proteger el descanso para mantener el nivel." },
        { range: "Semanas valle", label: "Interrupción", text: "Caídas pronunciadas por viajes o picos de trabajo.", tip: "Retomar con el hábito más breve al volver a la rutina." }
      ]
    },
    "tracker-weekday": {
      title: "Distribución de Hábitos por Día",
      icon: "📅",
      meaning: "Agrega todos tus checks según el día de la semana (Lunes a Domingo) para descubrir en qué días tienes mayor adherencia y en cuáles se produce una mayor caída de atención.",
      getDiagnosis: (d) => {
        let bestDay = "Lunes";
        let maxC = 0;
        Object.values(d.weekdayTotals).forEach(w => { if (w.checks > maxC) { maxC = w.checks; bestDay = w.name; } });
        return `Tu día con mayor cumplimiento de hábitos es el **${bestDay}** (**${maxC} checks** totales).`;
      },
      getCurrentAdvice: (d) => ({
        situation: "Alineación de rutinas con tu semana",
        phrase: "Los fines de semana suelen romper las rutinas que dependen de horarios fijos.",
        advice: "Diseña un disparador independiente para el fin de semana si notas que tus hábitos caen en sábado o domingo."
      }),
      scenarios: [
        { range: "Caída en fin de semana", label: "Efecto Desconexión", text: "Sábado y domingo presentan caídas de más del 50%.", tip: "Fijar una versión corta de 5 minutos para el fin de semana." },
        { range: "Reparto uniforme", label: "Rutina Blindada", text: "Cumplimiento parejo de lunes a domingo.", tip: "Felicidades; tu sistema no depende de estar trabajando o libre." }
      ]
    },
    "tracker-health": {
      title: "Matriz de Salud de Hábitos",
      icon: "🩺",
      meaning: "Radiografía detallada del estado de salud de cada uno de tus hábitos: porcentaje de adherencia, días totales completados y racha actual ininterrumpida.",
      getDiagnosis: (d) => `Tienes **${d.totalHabits} hábitos** registrados en tu Tracker.`,
      getCurrentAdvice: (d) => ({
        situation: "Mantenimiento preventivo de hábitos",
        phrase: "Los hábitos marcados 'En Riesgo' necesitan una simplificación antes de ser abandonados por completo.",
        advice: "Si un hábito lleva varios días en riesgo, reduce su meta mensual en el Tracker o baja el nivel de exigencia por sesión."
      }),
      scenarios: [
        { range: "Consolidado (≥ 70%)", label: "Saludable", text: "Hábito sólido y con buen arraigo.", tip: "Mantener el registro sin cambios." },
        { range: "En Progreso (40-69%)", label: "Atención Media", text: "Cumplimiento parcial con días perdidos.", tip: "Eliminar fricciones de inicio." },
        { range: "En Riesgo (< 40%)", label: "Peligro de Abandono", text: "Pocos registros en el periodo.", tip: "Rediseñar o pausar temporalmente." }
      ]
    }
  };

  const INSIGHTS_KNOWLEDGE_BASE_EN = {
    priorities: {
      title: "Open priorities",
      icon: "🧭",
      meaning: "This queue does not turn your activity into an arbitrary score. It only surfaces signals that may require a decision: overdue tasks, upcoming tasks, at-risk subjects and nearby linked events.",
      getDiagnosis: (d) => d.attentionItems.length
        ? `There are **${d.attentionItems.length} priorities** worth reviewing. ${d.overdueTasks ? `You have **${d.overdueTasks} overdue tasks**. ` : ""}${d.dueSoonTasks ? `There are also **${d.dueSoonTasks} tasks due within 7 days**.` : ""}`
        : "No immediate priorities were detected with the current data.",
      getCurrentAdvice: (d) => d.attentionItems.length
        ? { situation: "Active attention queue", phrase: "Do not try to solve everything at once.", advice: "Start with the overdue task or the subject with the closest deadline. Then log a short session and review the queue again." }
        : { situation: "No immediate alerts", phrase: "Your calendar shows no urgent blockers.", advice: "Use this margin to keep small sessions going and anticipate the next deadline before it becomes urgent." },
      scenarios: [
        { range: "Overdue tasks", label: "Urgent", text: "Work whose due date has already passed.", tip: "Resolve or explicitly reschedule it." },
        { range: "Next 7 days", label: "Plan", text: "Work or events that can shape your week.", tip: "Reserve a concrete session in the calendar." },
        { range: "Academic risk", label: "Reinforce", text: "Subjects affected by coverage, difficulty or inactivity.", tip: "Prioritize the next study block." }
      ]
    },
    score: {
      title: "Global Performance Score",
      icon: "🏆",
      meaning: "A composite executive indicator (0-100) summarizing your overall development health. It weights daily goal adherence (30%), pace consistency (25%), subject/hobby diversification (20%), mood and energy (15%), and active streak (10%). It measures quality and sustainability, not just brute hours.",
      getDiagnosis: (d) => `Your current score is **${d.globalScore}/100**, placing you in the **${d.globalScore >= 90 ? "Elite Performance" : (d.globalScore >= 75 ? "Consistent & Optimal" : (d.globalScore >= 55 ? "Good Pace" : "In Development"))}** tier.`,
      getCurrentAdvice: (d) => {
        if (d.globalScore >= 90) return { situation: "Score ≥ 90 (Elite Tier)", phrase: "Your discipline, continuity, and balance are outstanding.", advice: "Avoid forcing more hours; your key challenge now is protecting recovery and sustaining this pace without burnout." };
        if (d.globalScore >= 75) return { situation: "Score 75 - 89 (Optimal Tier)", phrase: "You are advancing steadily across almost all areas.", advice: "Check if any subject is lagging behind or if specific days show sharp drops to reach the elite level." };
        if (d.globalScore >= 55) return { situation: "Score 55 - 74 (Good Pace)", phrase: "You have regular activity but with noticeable fluctuations.", advice: "Ensure minimum 30-45 minute sessions on low-energy days to build a rock-solid baseline score." };
        return { situation: "Score < 55 (In Development)", phrase: "You are in an early phase or dealing with erratic momentum.", advice: "Set a very achievable daily target in Settings (e.g. 1-2 hours) to accumulate quick wins and gain traction." };
      },
      scenarios: [
        { range: "≥ 90 pts", label: "Elite", text: "Exceptional balance, high goal fidelity, and healthy recovery.", tip: "Consolidate the rhythm and avoid extreme self-criticism." },
        { range: "75 - 89 pts", label: "Optimal", text: "Very consistent productivity with minor isolated dips.", tip: "Address secondary topics and keep weekends balanced." },
        { range: "55 - 74 pts", label: "Good Pace", text: "Active progress with sporadic zero-days or loose targets.", tip: "Lock in a guaranteed daily minimum and avoid postponing difficult tasks." },
        { range: "< 55 pts", label: "In Development", text: "Scattered pace or insufficient logs to stabilize metrics.", tip: "Lower the starting target and log small daily blocks." }
      ]
    },
    regularity: {
      title: "Regularity Index",
      icon: "🌊",
      meaning: "Evaluates how stable your daily study hours are day over day. Analyzes variance against your average. Rewards steady continuous flow and penalizes the rollercoaster cramming effect (8-hour cram days followed by zero-days).",
      getDiagnosis: (d) => `Your regularity index is **${d.regularityScore}%**. Your daily average for this period is **${App.Utils.formatTime(d.meanDaily)}/day**.`,
      getCurrentAdvice: (d) => {
        if (d.regularityScore >= 80) return { situation: "Regularity ≥ 80% (Steady Flow)", phrase: "Your daily commitment is exceptionally uniform.", advice: "This is the most effective approach for long-term retention: digestible daily doses without cognitive fatigue." };
        if (d.regularityScore >= 60) return { situation: "Regularity 60 - 79% (Moderate)", phrase: "Acceptable pace with understandable weekend fluctuations.", advice: "Ensure rest days don't completely zero out if you have pending review backlogs." };
        return { situation: "Regularity < 60% (Peaks & Valleys)", phrase: "Sharp alternating pattern between marathon sessions and empty days.", advice: "Cap maximum hours on intense days and set a 30-minute floor on quiet days to prevent burnout." };
      },
      scenarios: [
        { range: "≥ 80%", label: "Consistent", text: "Progress without spikes or crashes; habit is shielded.", tip: "Optimal for memory retention and peace of mind." },
        { range: "60 - 79%", label: "Flexible", text: "Moderate fluctuations with good overall weekly rhythm.", tip: "Maintain momentum immediately following weekends." },
        { range: "< 60%", label: "Erratic", text: "Binge-studying followed by cognitive fatigue and blank days.", tip: "Set 30-minute minimum sessions to protect momentum." }
      ]
    },
    goal: {
      title: "Daily Target & Time Goals",
      icon: "🎯",
      meaning: "Measures what percentage of evaluated days you achieve or exceed your daily targeted study hours configured in Settings. You can also configure specific targets per subject and hobby.",
      getDiagnosis: (d) => d.dailyGoal > 0
        ? `Your daily target is **${d.dailyGoal}h**. You achieved it on **${d.goalMetDays} of ${d.elapsedDays} days** (**${d.goalPct}%** fulfillment).`
        : "You currently have no numerical daily target set in Settings.",
      getCurrentAdvice: (d) => {
        if (d.dailyGoal <= 0) return { situation: "No Target Set", phrase: "You are not yet measuring progress against a defined daily goal.", advice: "Click 'Settings' on the top card to set a realistic goal (e.g. 3h, 5h or whatever fits your term)." };
        if (d.goalPct >= 80) return { situation: "Fulfillment ≥ 80%", phrase: "You reach your daily goal with ease and disciplined execution.", advice: "Your commitment is solid. If you feel comfortable, consider slightly raising your target in Settings." };
        if (d.goalPct >= 50) return { situation: "Fulfillment 50 - 79%", phrase: "You reach your goal on half or more of all days.", advice: "Identify what roadblocks arise on missed days to eliminate recurrent distractions." };
        return { situation: "Fulfillment < 50%", phrase: "The current target exceeds your sustained real-world capacity.", advice: "Adjust the goal to a more realistic figure in Settings to generate frequent morale-boosting wins." };
      },
      scenarios: [
        { range: "≥ 80%", label: "Mastered", text: "Goal is fully integrated into your natural daily routine.", tip: "Consider adding 30-45 minutes if seeking higher demand." },
        { range: "50 - 79%", label: "In Progress", text: "Good forward progress with occasional interrupted days.", tip: "Protect priority time blocks during the earliest part of the day." },
        { range: "< 50%", label: "Mismatched", text: "Target set too high compared to calendar reality.", tip: "Lower the goal in Settings to restore the feeling of achievement." }
      ]
    },
    trend: {
      title: "Weekly Trend (Week-over-Week)",
      icon: "📈",
      meaning: "Compares your logged study volume from the current week against the previous full week. Reveals whether your work inertia is accelerating, stabilizing, or slowing down.",
      getDiagnosis: (d) => `This week you have logged **${App.Utils.formatTime(d.curWeek ? d.curWeek.total : 0)}** versus **${App.Utils.formatTime(d.prevWeek ? d.prevWeek.total : 0)}** last week (a change of **${d.wowDeltaHours >= 0 ? "+" : ""}${App.Utils.formatTime(d.wowDeltaHours)}**, **${d.wowDeltaHours >= 0 ? "+" : ""}${d.wowDeltaPct}%**).`,
      getCurrentAdvice: (d) => {
        if (d.wowDeltaHours > 2) return { situation: "Noticeable Growth (> +2h)", phrase: "You are experiencing positive acceleration.", advice: "Ensure this surge is backed by focused blocks rather than rushed late-night sessions." };
        if (d.wowDeltaHours >= -2) return { situation: "Stable Pace (±2h)", phrase: "You are sustaining steady output week over week.", advice: "Consistency between weeks is the greatest asset of a high-performing learner." };
        return { situation: "Decline (> -2h)", phrase: "This week logs less dedication than the previous one.", advice: "If deliberate scheduled rest, this is healthy. If not, schedule a short session to reboot." };
      },
      scenarios: [
        { range: "> +15%", label: "Acceleration", text: "Significant increase in logged time over last week.", tip: "Consolidate new topics without cutting into sleep hours." },
        { range: "± 10%", label: "Stable", text: "Predictable and robust working cadence.", tip: "Keep the exact schedule that is currently serving you." },
        { range: "< -15%", label: "Slowdown", text: "Substantial drop in hours logged.", tip: "Check for accumulated fatigue or restart with a low-friction session." }
      ]
    },
    "weekly-bars": {
      title: "Week-over-Week Comparison",
      icon: "📊",
      meaning: "Displays the chronological evolution of dedicated time week by week, visually separating academic effort (subjects) from personal projects or rest (hobbies). Helps spot high-load cycles and recovery phases.",
      getDiagnosis: (d) => `Your weekly average over recent weeks is **${App.Utils.formatTime(d.weeksList.length ? d.totalHours / Math.max(1, d.weeksList.length) : 0)}/week**.`,
      getCurrentAdvice: (d) => ({
        situation: "Weekly Balance Breakdown",
        phrase: "Observe the ratio between study and hobby bars across each period.",
        advice: "Weeks with 65-80% study and 20-35% hobbies prove the most sustainable. Weeks with 100% study often precede sudden energy crashes."
      }),
      scenarios: [
        { range: "70/30 Ratio", label: "Balanced", text: "Academic focus with ample decompression and hobby time.", tip: "Ideal pattern for preventing long-term burnout." },
        { range: "100/0 Ratio", label: "Overload", text: "Zero time spent on decompression activities.", tip: "Schedule at least one hobby session to refresh cognitive clarity." },
        { range: "Post-deadline dips", label: "Recovery", text: "Very low weeks immediately following high peaks.", tip: "Plan deliberate micro-rests instead of forced exhaustion stops." }
      ]
    },
    diversification: {
      title: "Radial Diversification & Balance",
      icon: "🎯",
      meaning: "Evaluates how evenly your dedicated hours are distributed across all active subjects and hobbies. A balanced distribution ensures complex courses are not ignored until exam week.",
      getDiagnosis: (d) => `You have a **${Math.round(d.diversificationRatio)}%** diversification ratio. You dedicated time to **${d.itemsWithHours} of your ${d.items.length}** configured areas.`,
      getCurrentAdvice: (d) => {
        if (d.diversificationRatio >= 70) return { situation: "Diversification ≥ 70%", phrase: "Very balanced distribution across all commitments.", advice: "Maintain this rotation; interleaving topics strongly reinforces memory consolidation." };
        if (d.diversificationRatio >= 45) return { situation: "Diversification 45 - 69%", phrase: "Effort centered on 2-3 areas while others remain neglected.", advice: "Apply the minimum contact rule: spend at least 30 min per week on each secondary subject." };
        return { situation: "Diversification < 45%", phrase: "Hyper-focus or subjects left completely untouched.", advice: "Check which subjects sit at zero hours; avoiding tough courses creates critical emergencies later." };
      },
      scenarios: [
        { range: "≥ 70%", label: "Balanced", text: "Active contact with virtually all your projects.", tip: "High overall system health and retention." },
        { range: "45 - 69%", label: "Partial Focus", text: "Excessive time allocated to just a few courses.", tip: "Schedule short contact sessions for at-risk subjects." },
        { range: "< 45%", label: "Skewed", text: "Multiple subjects with zero accumulated dedication.", tip: "Unlock an initial low-friction review session immediately." }
      ]
    },
    mood: {
      title: "Energy / Mood vs Effort Correlation",
      icon: "⚡",
      meaning: "Cross-references your daily star rating (1★ to 5★) with actual recorded study hours. Uncovers whether your primary engine is motivation or pressure, and warns of chronic fatigue.",
      getDiagnosis: (d) => {
        const highCount = d.moodData[5].count + d.moodData[4].count;
        const lowCount = d.moodData[2].count + d.moodData[1].count;
        return `You logged **${highCount} days** with high energy (4-5★) and **${lowCount} days** with low or demanding mood (1-2★).`;
      },
      getCurrentAdvice: (d) => {
        const highCount = d.moodData[5].count + d.moodData[4].count;
        const highAvg = highCount > 0 ? (d.moodData[5].hours + d.moodData[4].hours) / highCount : 0;
        const lowCount = d.moodData[2].count + d.moodData[1].count;
        const lowAvg = lowCount > 0 ? (d.moodData[2].hours + d.moodData[1].hours) / lowCount : 0;
        if (highCount > 0 && lowCount > 0 && highAvg > lowAvg) {
          return { situation: "Wellbeing-Output Synergy", phrase: "Your hours naturally increase when feeling motivated and rested.", advice: "Protecting sleep, exercise, and hobbies directly boosts academic returns." };
        }
        if (highCount > 0 && lowCount > 0 && lowAvg > highAvg) {
          return { situation: "Pressure-Driven Fatigue Alert", phrase: "You log the most hours on days with lowest satisfaction.", advice: "Beware presenteeism: studying while exhausted dramatically reduces information retention." };
        }
        return { situation: "Stable Rhythm", phrase: "You sustain steady output irrespective of daily mood swings.", advice: "Continue rating daily to enrich long-term insights." };
      },
      scenarios: [
        { range: "Strong Positive", label: "Wellbeing Engine", text: "Best performance occurs when rested and cheerful.", tip: "Prioritize health habits to fuel study capacity." },
        { range: "Negative", label: "Overload", text: "More hours on 1-2★ days due to emergencies or stress.", tip: "Schedule mandatory recovery breaks to prevent burnout." },
        { range: "Neutral", label: "Disciplined", text: "Steady hours regardless of fluctuating feelings.", tip: "Great work ethic and strong procrastination control." }
      ]
    },
    weekday: {
      title: "Weekly Work Pattern",
      icon: "📅",
      meaning: "Aggregates total hours by day of the week (Monday through Sunday) to highlight your natural peak concentration days and habitual rest or distraction periods.",
      getDiagnosis: (d) => {
        let bestDay = "Monday";
        let maxH = 0;
        Object.values(d.weekdayTotals).forEach(w => { if (w.hours > maxH) { maxH = w.hours; bestDay = w.name; } });
        return `Your highest volume day is **${bestDay}** (**${App.Utils.formatTime(maxH)}** total).`;
      },
      getCurrentAdvice: (d) => ({
        situation: "Strategic Week Schedule",
        phrase: "Knowing your natural peak days lets you place the hardest tasks at the right moment.",
        advice: "Schedule complex new concepts on peak days and reserve quiet days for mechanical tasks or rest."
      }),
      scenarios: [
        { range: "Early Week Peak", label: "Strong Start", text: "Monday and Tuesday shoulder the heaviest burden.", tip: "Capitalize on initial energy for tough topics." },
        { range: "Weekend Peak", label: "Deadline Mode", text: "Fridays or weekends heavily loaded.", tip: "Try moving tasks forward to protect weekend recovery." },
        { range: "Even Distribution", label: "Uniform Pace", text: "Similar workload across all days of the week.", tip: "Ensure you maintain at least one full day of real disconnection." }
      ]
    },
    health: {
      title: "Strategic Diagnosis by Subject",
      icon: "🩺",
      meaning: "Real-time evaluation of each subject's health crossing: dedicated hours, days since last contact, course difficulty, and overdue checklist tasks.",
      getDiagnosis: (d) => `You are currently tracking **${d.activeSubjects.length} active subjects** in this period.`,
      getCurrentAdvice: (d) => ({
        situation: "Forgetting Curve Prioritization",
        phrase: "Memory retention drops sharply after 5-7 days without topic contact.",
        advice: "Prioritize subjects flagged as 'High Priority' or 'Needs Review' with a brief review before restart costs spike."
      }),
      scenarios: [
        { range: "Up to date", label: "Healthy", text: "Recent review and sufficient hours logged.", tip: "Maintain regular spaced review intervals." },
        { range: "Needs Review", label: "Medium Alert", text: "Over 5 days without contact or progress under 50%.", tip: "Schedule a 45-minute refresher this week." },
        { range: "High Priority", label: "Critical", text: "Challenging subject with overdue tasks or weeks idle.", tip: "Unlock immediately with a quick review of the main outline." }
      ]
    },
    "tracker-adherence": {
      title: "Routine Adherence Rate",
      icon: "📋",
      meaning: "Measures the completion rate of your habits against total scheduled daily commitments in the evaluated period. A healthy rate proves habits are integrated without overloading you.",
      getDiagnosis: (d) => `Your adherence rate is **${d.adherenceRate}%** (${d.totalChecksDone} checks of ${d.totalScheduled} scheduled). You were active on **${d.activeDays} of ${d.totalDays} days**.`,
      getCurrentAdvice: (d) => {
        if (d.adherenceRate >= 80) return { situation: "Adherence ≥ 80% (Anchored Habit)", phrase: "Your routine system functions with fluid consistency.", advice: "Protect this momentum and resist the temptation to crowd your list with too many new habits." };
        if (d.adherenceRate >= 50) return { situation: "Adherence 50 - 79% (Moderate Continuity)", phrase: "Good progress with occasional days of lapse.", advice: "Review which specific habits get skipped and lower their initial barrier." };
        return { situation: "Adherence < 50% (System Friction)", phrase: "Completion rate is lower than optimal.", advice: "Trim your habits down to 2-3 essential actions until daily momentum returns." };
      },
      scenarios: [
        { range: "≥ 80%", label: "Consolidated", text: "Habits executed automatically almost daily.", tip: "Protect momentum and avoid habit fatigue." },
        { range: "50 - 79%", label: "In Progress", text: "Stable execution with dips during busy weeks.", tip: "Prepare contingency plans for intense days." },
        { range: "< 50%", label: "Overload", text: "Too much friction or too many habits at once.", tip: "Prune secondary habits and focus on 1-2 vitals." }
      ]
    },
    "tracker-streak": {
      title: "Average Streak & Continuity",
      icon: "🔥",
      meaning: "Evaluates uninterrupted consecutive days completing your habits. Unbroken chains build powerful psychological inertia and eliminate startup friction.",
      getDiagnosis: (d) => `Your current average streak is **${d.avgStreak} days**. Your longest streak in this period is **${d.maxActiveStreak} days**.`,
      getCurrentAdvice: (d) => {
        if (d.avgStreak >= 7) return { situation: "Streak ≥ 7 days (Full Momentum)", phrase: "You have impeccable continuity.", advice: "Inertia works in your favor. Remember the golden rule: never miss two days in a row." };
        if (d.avgStreak >= 3) return { situation: "Streak 3 - 6 days (Active Chain)", phrase: "You are consolidating consecutive days.", advice: "The leap from 3 to 7 days carries the most mental friction. Stay focused on today's target." };
        return { situation: "Streak < 3 days (Fragile Chain)", phrase: "Frequent breaks interrupt continuity.", advice: "Focus exclusively on your easiest habit and secure a 3-day streak to gain confidence." };
      },
      scenarios: [
        { range: "≥ 14 days", label: "Automated", text: "Habit is woven into your daily identity.", tip: "Celebrate milestones without getting complacent." },
        { range: "4 - 13 days", label: "Consolidating", text: "Solid chain requiring mindful attention.", tip: "Never let 2 consecutive days slip." },
        { range: "1 - 3 days", label: "Early Stage", text: "Vulnerable to unexpected events and low energy.", tip: "Lower difficulty to the absolute bare minimum." }
      ]
    },
    "tracker-wow": {
      title: "Weekly Habit Evolution (WoW)",
      icon: "📈",
      meaning: "Compares total completed habits between the current week and the previous week. Informs you if consistency is climbing or sliding.",
      getDiagnosis: (d) => `This week you completed **${d.curWeek ? d.curWeek.checks : 0} habits** compared to **${d.prevWeek ? d.prevWeek.checks : 0}** last week (a change of **${d.wowDeltaChecks >= 0 ? "+" : ""}${d.wowDeltaChecks}**, **${d.wowDeltaChecks >= 0 ? "+" : ""}${d.wowDeltaPct}%**).`,
      getCurrentAdvice: (d) => {
        if (d.wowDeltaChecks > 0) return { situation: "Positive Trend", phrase: "You are actively improving weekly discipline.", advice: "Use this wave of motivation to cement your morning routines." };
        if (d.wowDeltaChecks === 0) return { situation: "Weekly Stability", phrase: "You maintain the exact same check volume.", advice: "Stability is great; ensure habits are completed before nighttime." };
        return { situation: "Weekly Dip", phrase: "Fewer habits completed than last week.", advice: "Don't fret; check if exam crunches intervened and calibrate expectations." };
      },
      scenarios: [
        { range: "Increase > +20%", label: "Acceleration", text: "Greater discipline and focus on routines.", tip: "Make sure this remains sustainable long term." },
        { range: "Change ± 10%", label: "Consistent", text: "Reliable and steady habit tracking.", tip: "Keep your trusted environmental cues." },
        { range: "Decline > -20%", label: "Lost Focus", text: "Friction or neglected habit list.", tip: "Reactivate the easiest habit in the tracker first." }
      ]
    },
    "tracker-star": {
      title: "Star Habit vs At-Risk Habit",
      icon: "⭐",
      meaning: "Contrasts your highest-performing habit (mastered) with the one showing the lowest completion rate. Allows using your strong habit as an anchor to pull up the lagging one.",
      getDiagnosis: (d) => d.starHabit
        ? `Your star habit is **${d.starHabit.emoji} ${d.starHabit.name}** with a **${d.starHabit.adherencePct}% completion rate** (${d.starHabit.checks} days).${d.atRiskHabit && d.atRiskHabit.id !== d.starHabit.id ? ` Your habit with highest room for improvement is **${d.atRiskHabit.emoji} ${d.atRiskHabit.name}** (${d.atRiskHabit.adherencePct}%).` : ""}`
        : "Not enough habit data yet to classify your routines.",
      getCurrentAdvice: (d) => {
        if (!d.starHabit) return { situation: "No Data", phrase: "Check off habits in the Tracker to unlock performance insights.", advice: "Head to the Tracker tab and complete this month's checks." };
        return {
          situation: "Habit Stacking Technique",
          phrase: `Execute your at-risk habit immediately after ${d.starHabit.name}.`,
          advice: "Harness the momentum of your anchored habit to seamlessly trigger the harder action."
        };
      },
      scenarios: [
        { range: "Success ≥ 85%", label: "Star Habit", text: "Habit is naturally ingrained in your daily rhythm.", tip: "Use as an anchor to launch new routines." },
        { range: "Success 40 - 70%", label: "Moderate Habit", text: "Variable adherence depending on daily energy.", tip: "Attach to an exact, non-negotiable time of day." },
        { range: "Success < 40%", label: "At-Risk Habit", text: "High rate of avoidance or forgetfulness.", tip: "Halve the requirements to make it effortless." }
      ]
    },
    "tracker-weekly-bars": {
      title: "Weekly Habit Completion Comparison",
      icon: "📊",
      meaning: "Visualizes the evolution of completed habits week by week. Detects high-discipline cycles and low-energy valleys.",
      getDiagnosis: (d) => `Across analyzed weeks, you completed a total of **${d.totalChecksDone} habits**.`,
      getCurrentAdvice: (d) => ({
        situation: "Weekly Cycle Analysis",
        phrase: "Observe if dips align with heavy deadlines or routine disruptions.",
        advice: "When anticipating an intense exam week, switch to a minimal survival mode for essential habits instead of ditching all of them."
      }),
      scenarios: [
        { range: "High Weeks", label: "Consistency", text: "High volume of habits executed continuously.", tip: "Protect rest to maintain high stamina." },
        { range: "Low Weeks", label: "Interruption", text: "Noticeable drops due to travel or work crunches.", tip: "Restart with the shortest habit upon returning." }
      ]
    },
    "tracker-weekday": {
      title: "Habit Distribution by Weekday",
      icon: "📅",
      meaning: "Aggregates all checks by day of the week (Monday through Sunday) to pinpoint which days offer highest adherence and where focus drops off.",
      getDiagnosis: (d) => {
        let bestDay = "Monday";
        let maxC = 0;
        Object.values(d.weekdayTotals).forEach(w => { if (w.checks > maxC) { maxC = w.checks; bestDay = w.name; } });
        return `Your highest habit completion day is **${bestDay}** (**${maxC} total checks**).`;
      },
      getCurrentAdvice: (d) => ({
        situation: "Weekly Routine Alignment",
        phrase: "Weekends frequently disrupt routines that rely on fixed weekdays.",
        advice: "Design a dedicated weekend trigger if you notice your habits plummet on Saturday or Sunday."
      }),
      scenarios: [
        { range: "Weekend Drop", label: "Disconnection Effect", text: "Saturday and Sunday drop by more than 50%.", tip: "Set a 5-minute lightweight weekend version." },
        { range: "Even Spread", label: "Shielded Routine", text: "Consistent completion from Monday to Sunday.", tip: "Congratulations; your system is resilient regardless of work or free days." }
      ]
    },
    "tracker-health": {
      title: "Habit Health Matrix",
      icon: "🩺",
      meaning: "Detailed diagnostic of each habit: adherence rate, total completed days, and current uninterrupted streak.",
      getDiagnosis: (d) => `You have **${d.totalHabits} habits** tracked in your routine matrix.`,
      getCurrentAdvice: (d) => ({
        situation: "Preventative Habit Care",
        phrase: "Habits marked 'At Risk' need streamlining before being completely abandoned.",
        advice: "If a habit remains at risk for multiple days, lower its monthly goal in the Tracker or reduce the per-session expectation."
      }),
      scenarios: [
        { range: "Consolidated (≥ 70%)", label: "Healthy", text: "Solid habit with deep roots.", tip: "Maintain current logging without changes." },
        { range: "In Progress (40-69%)", label: "Moderate Care", text: "Partial execution with missed days.", tip: "Remove friction at the start of the action." },
        { range: "At Risk (< 40%)", label: "Risk of Abandonment", text: "Few logs during this period.", tip: "Redesign or temporarily pause." }
      ]
    }
  };

  // --- CÁLCULO DE DATOS DEL DASHBOARD DE TRACKER / HÁBITOS ---
  function calculateTrackerDashboardData(keys) {
    const rawHabits = (App.State.state?.routineTracker?.habits || []);
    const habits = rawHabits.map(h => ({
      id: h.id,
      name: h.name || "Hábito",
      emoji: h.emoji || "⭐",
      goal: Math.max(1, Number(h.goal) || 30)
    }));

    const monthlyChecks = App.State.state?.routineTracker?.monthlyChecks || {};
    const totalHabits = habits.length;
    const todayKey = App.Utils.getTodayDateKey();
    const pastKeys = keys.filter(k => k <= todayKey);
    const evalKeys = [...(pastKeys.length ? pastKeys : keys)].sort();
    const totalDays = evalKeys.length || 1;

    const isCheckDone = (mKey, habitId, dayNum) => {
      if (App.Stats && typeof App.Stats.isHabitDayChecked === "function") {
        return App.Stats.isHabitDayChecked(monthlyChecks, mKey, habitId, dayNum);
      }
      const parts = String(mKey).split("-").map(Number);
      const padded = parts.length === 2 ? `${parts[0]}-${String(parts[1]).padStart(2, "0")}` : mKey;
      const unpadded = parts.length === 2 ? `${parts[0]}-${parts[1]}` : mKey;
      const monthData = monthlyChecks[mKey] || monthlyChecks[padded] || monthlyChecks[unpadded];
      const entry = monthData && monthData[habitId];
      if (!entry) return false;
      if (Array.isArray(entry)) return entry.includes(dayNum) || entry.includes(String(dayNum));
      return Boolean(entry[dayNum]);
    };

    let totalChecksDone = 0;
    let perfectDays = 0;
    let zeroDays = 0;
    const habitStats = {};
    habits.forEach(h => {
      habitStats[h.id] = {
        ...h,
        checks: 0,
        checksByDate: {},
        currentStreak: 0,
        maxStreak: 0,
        adherencePct: 0,
        last7dChecks: 0,
        prev7dChecks: 0,
        trendDelta: 0,
        weakestWeekday: null,
        studyHoursLift: null,
        ratingLift: null,
        dowHits: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
        dowOcc: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 }
      };
    });

    const weekdayTotals = {
      1: { name: "Lunes", short: "Lun", checks: 0, occurrences: 0, possible: 0, ratePct: 0 },
      2: { name: "Martes", short: "Mar", checks: 0, occurrences: 0, possible: 0, ratePct: 0 },
      3: { name: "Miércoles", short: "Mié", checks: 0, occurrences: 0, possible: 0, ratePct: 0 },
      4: { name: "Jueves", short: "Jue", checks: 0, occurrences: 0, possible: 0, ratePct: 0 },
      5: { name: "Viernes", short: "Vie", checks: 0, occurrences: 0, possible: 0, ratePct: 0 },
      6: { name: "Sábado", short: "Sáb", checks: 0, occurrences: 0, possible: 0, ratePct: 0 },
      0: { name: "Domingo", short: "Dom", checks: 0, occurrences: 0, possible: 0, ratePct: 0 }
    };

    const refEndDate = App.Utils.parseKey(evalKeys[evalKeys.length - 1] || todayKey);
    const d7 = new Date(refEndDate);
    d7.setDate(d7.getDate() - 6);
    const minLast7Key = App.Utils.toDateKey(d7);
    const d14 = new Date(refEndDate);
    d14.setDate(d14.getDate() - 13);
    const minPrev7Key = App.Utils.toDateKey(d14);

    const weeksMap = {};
    const daysWithAnyCheck = new Set();
    const dailyAdherenceRaw = [];

    evalKeys.forEach(k => {
      const mKey = k.slice(0, 7);
      const dayNum = parseInt(k.slice(8, 10), 10);
      const dateObj = App.Utils.parseKey(k);
      const dow = dateObj.getDay();

      if (weekdayTotals[dow]) {
        weekdayTotals[dow].occurrences++;
        weekdayTotals[dow].possible += totalHabits;
      }

      const weekInfo = getISOWeekInfo(k);
      if (!weeksMap[weekInfo.weekKey]) {
        weeksMap[weekInfo.weekKey] = {
          ...weekInfo,
          checks: 0,
          daysCount: 0
        };
      }
      weeksMap[weekInfo.weekKey].daysCount++;

      let dayChecksCount = 0;
      habits.forEach(h => {
        habitStats[h.id].dowOcc[dow]++;
        const isDone = isCheckDone(mKey, h.id, dayNum);
        if (isDone) {
          totalChecksDone++;
          habitStats[h.id].checks++;
          habitStats[h.id].checksByDate[k] = true;
          habitStats[h.id].dowHits[dow]++;
          if (k >= minLast7Key) habitStats[h.id].last7dChecks++;
          else if (k >= minPrev7Key) habitStats[h.id].prev7dChecks++;
          weekdayTotals[dow].checks++;
          weeksMap[weekInfo.weekKey].checks++;
          dayChecksCount++;
        }
      });

      if (totalHabits > 0) {
        if (dayChecksCount === totalHabits) perfectDays++;
        if (dayChecksCount === 0) zeroDays++;
      }

      if (dayChecksCount > 0) {
        daysWithAnyCheck.add(k);
      }

      dailyAdherenceRaw.push({
        key: k,
        done: dayChecksCount,
        total: totalHabits,
        pct: totalHabits > 0 ? Math.round((dayChecksCount / totalHabits) * 100) : 0
      });
    });

    Object.values(weekdayTotals).forEach(w => {
      w.ratePct = w.possible > 0 ? Math.round((w.checks / w.possible) * 100) : 0;
    });

    const dailyAdherenceSeries = dailyAdherenceRaw.slice(-35).map((pt, idx, arr) => {
      const startIdx = Math.max(0, idx - 6);
      let sum = 0;
      for (let j = startIdx; j <= idx; j++) sum += arr[j].pct;
      return { ...pt, ma7: Math.round(sum / (idx - startIdx + 1)) };
    });

    const sortedKeysAsc = evalKeys;
    const daysState = App.State.state?.days || {};
    let totalScheduled = 0;
    habits.forEach(h => {
      const hs = habitStats[h.id];
      let streak = 0;
      let maxS = 0;
      sortedKeysAsc.forEach(k => {
        if (hs.checksByDate[k]) {
          streak++;
          if (streak > maxS) maxS = streak;
        } else {
          streak = 0;
        }
      });
      hs.maxStreak = maxS;

      // Preserve yesterday's streak if today is still in progress
      let curS = 0;
      let startIdx = sortedKeysAsc.length - 1;
      if (startIdx >= 0 && sortedKeysAsc[startIdx] === todayKey && !hs.checksByDate[todayKey]) {
        startIdx--;
      }
      for (let i = startIdx; i >= 0; i--) {
        const k = sortedKeysAsc[i];
        if (hs.checksByDate[k]) curS++;
        else break;
      }
      hs.currentStreak = curS;
      const expectedChecks = Math.max(1, Math.min(totalDays, Math.round((Math.min(31, h.goal) / 30) * totalDays)));
      totalScheduled += expectedChecks;
      // Uncapped adherence percentage when exceeding target
      hs.adherencePct = Math.round((hs.checks / expectedChecks) * 100);
      hs.trendDelta = hs.last7dChecks - hs.prev7dChecks;

      // Weakest weekday
      let worstDow = null;
      let worstRate = 101;
      [1, 2, 3, 4, 5, 6, 0].forEach(d => {
        if (hs.dowOcc[d] > 0) {
          const r = (hs.dowHits[d] / hs.dowOcc[d]) * 100;
          if (r < worstRate) {
            worstRate = r;
            worstDow = { name: weekdayTotals[d].short, ratePct: Math.round(r) };
          }
        }
      });
      hs.weakestWeekday = worstDow;

      // Cross-domain lift (study hours & rating when habit checked vs unchecked)
      let cH = 0, cN = 0, cR = 0, cRN = 0;
      let uH = 0, uN = 0, uR = 0, uRN = 0;
      sortedKeysAsc.forEach(k => {
        const dayObj = daysState[k];
        const dayHours = App.Stats?.getDayTotal ? App.Stats.getDayTotal(k) : 0;
        const dayRating = Number(dayObj?.rating) || 0;
        if (hs.checksByDate[k]) {
          cH += dayHours; cN++;
          if (dayRating > 0) { cR += dayRating; cRN++; }
        } else {
          uH += dayHours; uN++;
          if (dayRating > 0) { uR += dayRating; uRN++; }
        }
      });
      if (cN >= 2 && uN >= 2) {
        hs.studyHoursLift = Math.round(((cH / cN) - (uH / uN)) * 100) / 100;
        if (cRN >= 1 && uRN >= 1) {
          hs.ratingLift = Math.round(((cR / cRN) - (uR / uRN)) * 100) / 100;
        }
      }
    });

    const adherenceRate = totalScheduled > 0 ? Math.round((totalChecksDone / totalScheduled) * 100) : 0;

    const habitsList = Object.values(habitStats).sort((a, b) => b.adherencePct - a.adherencePct || b.checks - a.checks);
    const starHabit = habitsList.length > 0 && habitsList[0].checks > 0 ? habitsList[0] : null;
    const atRiskHabit = habitsList.length > 1 ? habitsList[habitsList.length - 1] : (habitsList.length === 1 && habitsList[0].checks === 0 ? habitsList[0] : null);

    const avgStreak = habitsList.length > 0 ? Math.round(habitsList.reduce((acc, h) => acc + h.currentStreak, 0) / habitsList.length) : 0;
    const maxActiveStreak = habitsList.length > 0 ? Math.max(0, ...habitsList.map(h => h.maxStreak)) : 0;

    const weeksList = Object.values(weeksMap).sort((a, b) => a.weekKey.localeCompare(b.weekKey));
    const curWeekKey = getISOWeekInfo(App.Utils.getTodayDateKey()).weekKey;
    const curWeek = weeksMap[curWeekKey] || (weeksList.length ? weeksList[weeksList.length - 1] : null);
    const curWeekIdx = weeksList.findIndex(w => w.weekKey === curWeekKey);
    const prevWeek = curWeekIdx > 0 ? weeksList[curWeekIdx - 1] : (weeksList.length > 1 ? weeksList[weeksList.length - 2] : null);

    const curWeekChecks = curWeek ? curWeek.checks : 0;
    const prevWeekChecks = prevWeek ? prevWeek.checks : 0;
    const wowDeltaChecks = curWeekChecks - prevWeekChecks;
    const wowDeltaPct = prevWeekChecks > 0 ? Math.round((wowDeltaChecks / prevWeekChecks) * 100) : (curWeekChecks > 0 ? 100 : 0);

    const weekdayValues = [1, 2, 3, 4, 5, 6, 0].map(d => weekdayTotals[d]).filter(w => w.possible > 0);
    const bestWeekday = weekdayValues.length ? [...weekdayValues].sort((a, b) => b.ratePct - a.ratePct)[0] : null;
    const weakestWeekday = weekdayValues.length ? [...weekdayValues].sort((a, b) => a.ratePct - b.ratePct)[0] : null;

    const trackerPractical = App.Stats?.calculateTrackerPracticalMetrics
      ? App.Stats.calculateTrackerPracticalMetrics(App.State.state)
      : {
          consistency: { currentStreak: avgStreak, recordStreak: maxActiveStreak },
          velocity: { velocityWeekly: curWeekChecks, targetWeekly: totalHabits * 7, paceRatioPct: adherenceRate },
          balance: { balanceScore: adherenceRate, activeHabitsCount: totalHabits },
          radar: { neglectedCount: atRiskHabit ? 1 : 0, highestRiskSubject: atRiskHabit?.name }
        };

    return {
      habits,
      totalHabits,
      totalDays,
      totalChecksDone,
      totalScheduled,
      adherenceRate,
      activeDays: daysWithAnyCheck.size,
      perfectDays,
      zeroDays,
      avgStreak,
      maxActiveStreak,
      habitsList,
      starHabit,
      atRiskHabit,
      weekdayTotals,
      bestWeekday,
      weakestWeekday,
      dailyAdherenceSeries,
      weeksList,
      curWeek,
      prevWeek,
      wowDeltaChecks,
      wowDeltaPct,
      practicalMetrics: trackerPractical
    };
  }

  // --- INFORME SEMANAL INTERACTIVO (WEEKLY REPORT ENGINE) ---
  function getAvailableWeeks() {
    const allKeys = App.Stats?.getStatsRangeKeys ? App.Stats.getStatsRangeKeys() : Object.keys(App.State.state?.days || {}).sort();
    const todayKey = App.Utils.getTodayDateKey();
    const weeksMap = {};
    [...allKeys, todayKey].forEach(k => {
      if (!k) return;
      const w = getISOWeekInfo(k);
      if (!weeksMap[w.weekKey]) weeksMap[w.weekKey] = w;
    });
    return Object.values(weeksMap).sort((a, b) => a.weekKey.localeCompare(b.weekKey));
  }

  function calculateWeeklyReportData(targetWeekKey = null) {
    const availableWeeks = getAvailableWeeks();
    const todayKey = App.Utils.getTodayDateKey();
    const todayWeekKey = getISOWeekInfo(todayKey).weekKey;
    const resolvedWeek = (targetWeekKey && availableWeeks.find(w => w.weekKey === targetWeekKey))
      || availableWeeks.find(w => w.weekKey === todayWeekKey)
      || availableWeeks[availableWeeks.length - 1]
      || getISOWeekInfo(todayKey);

    const activeSubjects = App.State.subjects || [];
    const activeTracks = App.State.EXTRA_TRACKS || [];
    const rawHabits = App.State.state?.routineTracker?.habits || [];
    const monthlyChecks = App.State.state?.routineTracker?.monthlyChecks || {};
    const allTasks = App.State.state?.checklistTasks || [];
    const dailyGoal = Number(App.State.state?.settings?.dailyGoal) || 0;
    const isEn = App.I18n?.getCurrentLanguage?.() === "en";
    const locale = isEn ? "en-US" : "es-ES";

    const monDate = App.Utils.parseKey(resolvedWeek.mondayKey);
    const weekKeys = [];
    const prevWeekKeys = [];
    const nextWeekKeys = [];

    for (let i = 0; i < 7; i++) {
      const dCur = new Date(monDate);
      dCur.setDate(monDate.getDate() + i);
      weekKeys.push(App.Utils.toDateKey(dCur));

      const dPrev = new Date(monDate);
      dPrev.setDate(monDate.getDate() - 7 + i);
      prevWeekKeys.push(App.Utils.toDateKey(dPrev));

      const dNext = new Date(monDate);
      dNext.setDate(monDate.getDate() + 7 + i);
      nextWeekKeys.push(App.Utils.toDateKey(dNext));
    }

    const collectEventsForKey = (k) => {
      const list = [
        ...(App.Calendar?.getVisibleStaticEvents?.(k) || []).map(item => item.event),
        ...(App.State.state?.days?.[k]?.customEvents || [])
      ];
      return list;
    };

    const itemTotalsCur = {};
    const itemTotalsPrev = {};
    const itemDaysCur = {};
    const itemMeta = {};
    activeSubjects.forEach(s => {
      itemTotalsCur[s.name] = 0;
      itemTotalsPrev[s.name] = 0;
      itemDaysCur[s.name] = 0;
      itemMeta[s.name] = { name: s.name, color: s.color || "var(--accent)", type: "subject" };
    });
    activeTracks.forEach(t => {
      const key = `track:${t.key}`;
      itemTotalsCur[key] = 0;
      itemTotalsPrev[key] = 0;
      itemDaysCur[key] = 0;
      itemMeta[key] = { name: t.label, color: t.color || "#06b6d4", type: "track" };
    });

    let totalHours = 0, studyHours = 0, trackHours = 0, activeDays = 0, goalMetDays = 0;
    let ratingSum = 0, ratedDays = 0, totalBlocks = 0, notesDays = 0;
    let habitsDone = 0;
    const notesLog = [];
    const weekEvents = [];

    const days = weekKeys.map((k, idx) => {
      const day = App.DayPanel.ensureDay(k);
      const dateObj = App.Utils.parseKey(k);
      const shortDay = dateObj.toLocaleDateString(locale, { weekday: "short" });
      const segments = [];
      let dStudy = 0, dTracks = 0;

      activeSubjects.forEach(s => {
        const h = Number(day.subjects?.[s.name]) || 0;
        if (h > 0) {
          dStudy += h;
          itemTotalsCur[s.name] = (itemTotalsCur[s.name] || 0) + h;
          itemDaysCur[s.name] = (itemDaysCur[s.name] || 0) + 1;
          segments.push({ name: s.name, hours: h, color: s.color || "var(--accent)", type: "subject" });
        }
      });

      activeTracks.forEach(t => {
        const h = Number(day.extra?.[t.key]) || Number(day[t.key]) || 0;
        if (h > 0) {
          dTracks += h;
          const mKey = `track:${t.key}`;
          itemTotalsCur[mKey] = (itemTotalsCur[mKey] || 0) + h;
          itemDaysCur[mKey] = (itemDaysCur[mKey] || 0) + 1;
          segments.push({ name: t.label, hours: h, color: t.color || "#06b6d4", type: "track" });
        }
      });

      const dayTotal = dStudy + dTracks;
      totalHours += dayTotal;
      studyHours += dStudy;
      trackHours += dTracks;
      if (dayTotal > 0) activeDays++;
      const goalMet = dailyGoal > 0 ? dayTotal >= dailyGoal : dayTotal > 0;
      if (dailyGoal > 0 && dayTotal >= dailyGoal) goalMetDays++;

      const blocks = extractDayBlocks(day, activeSubjects, activeTracks);
      totalBlocks += blocks.length;

      const rating = Number(day.rating) || 0;
      if (rating >= 1 && rating <= 5) { ratingSum += rating; ratedDays++; }

      const noteText = typeof day.notes === "string" ? day.notes.trim() : "";
      if (noteText) {
        notesDays++;
        notesLog.push({ dateKey: k, label: `${shortDay} ${dateObj.getDate()}`, text: noteText });
      }

      const dayHabitsChecked = [];
      rawHabits.forEach(h => {
        if (isHabitCheckedOnDate(monthlyChecks, k, h.id)) {
          habitsDone++;
          dayHabitsChecked.push({ id: h.id, name: h.name, emoji: h.emoji || "•" });
        }
      });

      const dayEvents = collectEventsForKey(k);
      dayEvents.forEach(ev => weekEvents.push({ dateKey: k, label: `${shortDay} ${dateObj.getDate()}`, text: ev.text || ev.title || "", type: ev.type || "other" }));

      const tasksCompleted = allTasks.filter(t => t.completed && t.completedAt && t.completedAt.startsWith(k));

      return {
        dateKey: k,
        dayIndex: idx,
        shortDay,
        dayNum: dateObj.getDate(),
        total: dayTotal,
        study: dStudy,
        tracks: dTracks,
        goalMet,
        rating,
        note: noteText,
        segments,
        blocksCount: blocks.length,
        habitsChecked: dayHabitsChecked,
        habitsDone: dayHabitsChecked.length,
        habitsTotal: rawHabits.length,
        events: dayEvents,
        tasksCompleted
      };
    });

    // Previous week baseline
    let prevTotalHours = 0, prevStudyHours = 0, prevTrackHours = 0, prevActiveDays = 0;
    let prevRatingSum = 0, prevRatedDays = 0, prevHabitsDone = 0;
    prevWeekKeys.forEach(k => {
      const day = App.DayPanel.ensureDay(k);
      let dS = 0, dT = 0;
      activeSubjects.forEach(s => {
        const h = Number(day.subjects?.[s.name]) || 0;
        if (h > 0) { dS += h; itemTotalsPrev[s.name] = (itemTotalsPrev[s.name] || 0) + h; }
      });
      activeTracks.forEach(t => {
        const h = Number(day.extra?.[t.key]) || Number(day[t.key]) || 0;
        if (h > 0) { dT += h; itemTotalsPrev[`track:${t.key}`] = (itemTotalsPrev[`track:${t.key}`] || 0) + h; }
      });
      const dTot = dS + dT;
      prevTotalHours += dTot;
      prevStudyHours += dS;
      prevTrackHours += dT;
      if (dTot > 0) prevActiveDays++;
      const r = Number(day.rating) || 0;
      if (r >= 1 && r <= 5) { prevRatingSum += r; prevRatedDays++; }
      rawHabits.forEach(h => { if (isHabitCheckedOnDate(monthlyChecks, k, h.id)) prevHabitsDone++; });
    });

    const tasksCompletedCount = days.reduce((acc, d) => acc + d.tasksCompleted.length, 0);
    const prevTasksCompletedCount = allTasks.filter(t => t.completed && t.completedAt && prevWeekKeys.some(k => t.completedAt.startsWith(k))).length;

    const avgRating = ratedDays > 0 ? ratingSum / ratedDays : 0;
    const prevAvgRating = prevRatedDays > 0 ? prevRatingSum / prevRatedDays : 0;
    const habitsTarget = rawHabits.reduce((acc, h) => acc + Math.max(1, Math.round((Math.min(31, Number(h.goal) || 30) / 30) * 7)), 0);
    const habitsPct = habitsTarget > 0 ? Math.round((habitsDone / habitsTarget) * 100) : 0;
    const prevHabitsPct = habitsTarget > 0 ? Math.round((prevHabitsDone / habitsTarget) * 100) : 0;

    const deltaHours = Math.round((totalHours - prevTotalHours) * 100) / 100;
    const deltaHoursPct = prevTotalHours > 0 ? Math.round((deltaHours / prevTotalHours) * 100) : (totalHours > 0 ? 100 : 0);

    const itemDeltas = Object.keys(itemMeta).map(key => {
      const cur = itemTotalsCur[key] || 0;
      const prev = itemTotalsPrev[key] || 0;
      return {
        ...itemMeta[key],
        thisWeek: cur,
        prevWeek: prev,
        delta: Math.round((cur - prev) * 100) / 100,
        sharePct: totalHours > 0 ? Math.round((cur / totalHours) * 100) : 0,
        daysActive: itemDaysCur[key] || 0
      };
    }).filter(it => it.thisWeek > 0 || it.prevWeek > 0).sort((a, b) => b.thisWeek - a.thisWeek || Math.abs(b.delta) - Math.abs(a.delta));

    const habitMatrix = rawHabits.map(h => {
      const checks = weekKeys.map(k => isHabitCheckedOnDate(monthlyChecks, k, h.id));
      const done = checks.filter(Boolean).length;
      const prevDone = prevWeekKeys.filter(k => isHabitCheckedOnDate(monthlyChecks, k, h.id)).length;
      const weeklyGoal = Math.max(1, Math.round((Math.min(31, Number(h.goal) || 30) / 30) * 7));
      return {
        id: h.id,
        name: h.name,
        emoji: h.emoji || "•",
        checks,
        done,
        weeklyGoal,
        pct: Math.round((done / weeklyGoal) * 100),
        delta: done - prevDone
      };
    });

    // Next week lookahead
    const nextWeekEvents = [];
    nextWeekKeys.forEach(k => {
      const dateObj = App.Utils.parseKey(k);
      const label = `${dateObj.toLocaleDateString(locale, { weekday: "short" })} ${dateObj.getDate()}`;
      collectEventsForKey(k).forEach(ev => nextWeekEvents.push({ dateKey: k, label, text: ev.text || ev.title || "", type: ev.type || "other" }));
    });
    const nextWeekTasks = allTasks.filter(t => !t.completed && t.dueDate && nextWeekKeys.includes(t.dueDate));

    // Factual Weekly Signals (purely data-backed, zero fluff)
    const weeklySignals = [];
    const sortedDaysByTotal = [...days].sort((a, b) => b.total - a.total);
    if (sortedDaysByTotal[0] && sortedDaysByTotal[0].total > 0) {
      const best = sortedDaysByTotal[0];
      const weakest = sortedDaysByTotal[sortedDaysByTotal.length - 1];
      weeklySignals.push(isEn
        ? `Peak output on ${best.shortDay} ${best.dayNum} (${App.Utils.formatTime(best.total)}), vs ${weakest.shortDay} ${weakest.dayNum} (${App.Utils.formatTime(weakest.total)}).`
        : `Mayor volumen el ${best.shortDay} ${best.dayNum} (${App.Utils.formatTime(best.total)}), frente a ${weakest.shortDay} ${weakest.dayNum} (${App.Utils.formatTime(weakest.total)}).`
      );
    }
    if (itemDeltas.length > 0) {
      const biggestShift = [...itemDeltas].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0];
      if (biggestShift && Math.abs(biggestShift.delta) >= 0.25) {
        const sign = biggestShift.delta > 0 ? "+" : "";
        weeklySignals.push(isEn
          ? `Largest shift vs last week: ${biggestShift.name} (${sign}${App.Utils.formatTime(biggestShift.delta)}).`
          : `Mayor variación semanal: ${biggestShift.name} (${sign}${App.Utils.formatTime(biggestShift.delta)}).`
        );
      }
    }
    const wkdayHours = days.slice(0, 5).reduce((a, d) => a + d.total, 0) / 5;
    const wkendHours = days.slice(5, 7).reduce((a, d) => a + d.total, 0) / 2;
    if (totalHours > 0) {
      weeklySignals.push(isEn
        ? `Weekday avg ${App.Utils.formatTime(wkdayHours)}/day vs weekend avg ${App.Utils.formatTime(wkendHours)}/day.`
        : `Media entre semana ${App.Utils.formatTime(wkdayHours)}/día frente a ${App.Utils.formatTime(wkendHours)}/día en fin de semana.`
      );
    }
    if (rawHabits.length > 0) {
      const highHabitDays = days.filter(d => d.habitsDone / rawHabits.length >= 0.7);
      const lowHabitDays = days.filter(d => d.habitsDone / rawHabits.length < 0.5);
      if (highHabitDays.length > 0 && lowHabitDays.length > 0) {
        const highAvg = highHabitDays.reduce((a, d) => a + d.total, 0) / highHabitDays.length;
        const lowAvg = lowHabitDays.reduce((a, d) => a + d.total, 0) / lowHabitDays.length;
        weeklySignals.push(isEn
          ? `Days with ≥70% habits averaged ${App.Utils.formatTime(highAvg)} vs ${App.Utils.formatTime(lowAvg)} on lower-habit days.`
          : `Los días con ≥70% de hábitos promediaron ${App.Utils.formatTime(highAvg)} frente a ${App.Utils.formatTime(lowAvg)} el resto.`
        );
      }
    }

    return {
      week: resolvedWeek,
      availableWeeks,
      weekKeys,
      days,
      totalHours,
      studyHours,
      trackHours,
      prevTotalHours,
      deltaHours,
      deltaHoursPct,
      activeDays,
      prevActiveDays,
      goalMetDays,
      dailyGoal,
      avgRating,
      prevAvgRating,
      ratedDays,
      habitsDone,
      prevHabitsDone,
      habitsTarget,
      habitsPct,
      prevHabitsPct,
      tasksCompletedCount,
      prevTasksCompletedCount,
      totalBlocks,
      avgBlockDuration: totalBlocks > 0 ? totalHours / totalBlocks : 0,
      notesDays,
      notesLog,
      weekEvents,
      itemDeltas,
      habitMatrix,
      nextWeekEvents,
      nextWeekTasks,
      weeklySignals
    };
  }

  // --- RENDERIZADORES DE GRÁFICOS Y TABLAS DE TRACKER ---
  function renderTrackerWeeklyBarChartSvg(weeksList, totalHabits) {
    if (!weeksList.length || totalHabits === 0) {
      return `<div class="insights-empty-chart">No hay registros de hábitos en este periodo.</div>`;
    }
    const maxPossiblePerWeek = Math.max(1, 7 * totalHabits);
    const maxChecksInPeriod = Math.max(1, ...weeksList.map(w => w.checks));
    const maxVal = Math.max(maxChecksInPeriod, maxPossiblePerWeek);

    const svgWidth = 560;
    const svgHeight = 180;
    const padBottom = 28;
    const padTop = 18;
    const chartHeight = svgHeight - padBottom - padTop;
    const count = weeksList.length;
    const colWidth = Math.min(60, Math.floor((svgWidth - 40) / Math.max(1, count)));
    const barWidth = Math.max(12, Math.floor(colWidth * 0.48));

    let barsSvg = "";
    let labelsSvg = "";

    weeksList.forEach((w, i) => {
      const xCenter = 30 + i * colWidth + colWidth / 2;
      const hChecks = (w.checks / maxVal) * chartHeight;
      const yChecks = padTop + (chartHeight - hChecks);

      barsSvg += `
        <g class="chart-bar-group tracker-bar-group" data-week-checks="${w.checks}" data-week-range="${App.Utils.escapeHtml(w.rangeLabel)}">
          <rect x="${xCenter - barWidth / 2}" y="${padTop}" width="${barWidth}" height="${chartHeight}" rx="4" fill="rgba(255,255,255,0.03)" />
          <rect x="${xCenter - barWidth / 2}" y="${yChecks}" width="${barWidth}" height="${Math.max(2, hChecks)}" rx="4" fill="#10b981" />
          <text x="${xCenter}" y="${Math.max(padTop + 10, yChecks - 4)}" text-anchor="middle" fill="var(--ink)" font-size="9" font-weight="700">${w.checks}</text>
        </g>
      `;

      labelsSvg += `
        <text x="${xCenter}" y="${svgHeight - 8}" text-anchor="middle" fill="var(--muted)" font-size="9">${App.Utils.escapeHtml(w.shortLabel)}</text>
      `;
    });

    return `
      <div class="weekly-chart-wrapper">
        <svg viewBox="0 0 ${svgWidth} ${svgHeight}" class="weekly-bars-svg" preserveAspectRatio="xMidYMid meet">
          ${barsSvg}
          ${labelsSvg}
        </svg>
        <div class="weekly-chart-status" id="trackerWeeklyChartStatusStrip">
          <span>Pasa el cursor sobre una semana para ver los hábitos completados.</span>
        </div>
      </div>
    `;
  }

  function renderTrackerWeekdayDistribution(weekdayTotals) {
    const daysOrder = [1, 2, 3, 4, 5, 6, 0];
    const maxVal = Math.max(1, ...daysOrder.map(d => weekdayTotals[d].checks));

    let bestDow = 1;
    let maxChecks = 0;
    daysOrder.forEach(d => {
      if (weekdayTotals[d].checks > maxChecks) {
        maxChecks = weekdayTotals[d].checks;
        bestDow = d;
      }
    });

    let barsHtml = "";
    daysOrder.forEach(d => {
      const item = weekdayTotals[d];
      const pct = maxVal > 0 ? (item.checks / maxVal) * 100 : 0;
      const isBest = d === bestDow && item.checks > 0;

      barsHtml += `
        <div class="weekday-bar-row ${isBest ? "highlight-best" : ""}">
          <span class="weekday-name">${item.short}</span>
          <div class="weekday-track">
            <div class="weekday-fill" style="width: ${pct}%; background: #10b981;"></div>
          </div>
          <span class="weekday-val">${item.checks > 0 ? `${item.checks} checks` : "—"}</span>
          ${isBest ? `<span class="weekday-best-badge" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">Pico</span>` : ""}
        </div>
      `;
    });

    return `
      <div class="weekday-distribution-card">
        <div class="weekday-list">
          ${barsHtml}
        </div>
        <div class="weekday-footer-note">
          <span>Día con mayor adherencia a hábitos: <strong>${weekdayTotals[bestDow].name}</strong> (${weekdayTotals[bestDow].checks} completados)</span>
        </div>
      </div>
    `;
  }

  function renderTrackerHabitsHealthTable(habitsList) {
    if (!habitsList.length) {
      return `<div class="insights-empty-chart">No hay hábitos configurados en el Tracker.</div>`;
    }

    let rowsHtml = "";
    habitsList.forEach(h => {
      let statusBadge = `<span class="health-badge healthy" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">Consolidado</span>`;
      if (h.adherencePct < 40) {
        statusBadge = `<span class="health-badge danger" style="background: rgba(239, 68, 68, 0.15); color: #ef4444;">En Riesgo</span>`;
      } else if (h.adherencePct < 70) {
        statusBadge = `<span class="health-badge warning" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b;">En Progreso</span>`;
      }

      rowsHtml += `
        <div class="health-table-row">
          <div class="health-cell-name">
            <span style="font-size: 1.25rem; margin-right: 6px;">${App.Utils.escapeHtml(h.emoji || "⭐")}</span>
            <div>
              <strong>${App.Utils.escapeHtml(h.name)}</strong>
              <small>Objetivo mensual: ${h.goal} días</small>
            </div>
          </div>
          <div class="health-cell-hours">
            <strong>${h.checks}</strong>
            <small>días completados</small>
          </div>
          <div class="health-cell-recency">
            <span>${h.currentStreak > 0 ? `🔥 ${h.currentStreak} días` : "0 días"}</span>
            <small style="display:block; color:var(--muted); font-size:0.72rem;">Máx: ${h.maxStreak}d</small>
          </div>
          <div class="health-cell-status">
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="flex: 1; height: 6px; background: var(--line); border-radius: 999px; overflow: hidden; min-width: 50px;">
                <div style="width: ${h.adherencePct}%; height: 100%; background: #10b981; border-radius: 999px;"></div>
              </div>
              <strong style="font-size: 0.8rem; min-width: 35px;">${h.adherencePct}%</strong>
              ${statusBadge}
            </div>
          </div>
        </div>
      `;
    });

    return `
      <div class="health-table-wrapper">
        <div class="health-table-header">
          <span>Hábito</span>
          <span>Cumplimiento</span>
          <span>Racha Actual</span>
          <span>Adherencia & Estado</span>
        </div>
        ${rowsHtml}
      </div>
    `;
  }

  function renderTrackerActionableDirectives(data) {
    const directives = [];

    // Pilar 1: Adherencia & Volumen
    if (data.adherenceRate >= 75) {
      directives.push({
        pillar: "SISTEMA & DISCIPLINA",
        icon: "🎯",
        title: `Excelente adherencia general (${data.adherenceRate}%)`,
        desc: `Has cumplido ${data.totalChecksDone} registros de tus rutinas. Tu sistema de hábitos está bien calibrado. Evita añadir más de 1 nuevo hábito al mismo tiempo para no saturar tu fuerza de voluntad.`
      });
    } else if (data.adherenceRate >= 45) {
      directives.push({
        pillar: "SISTEMA & DISCIPLINA",
        icon: "⚡",
        title: `Adherencia moderada (${data.adherenceRate}%)`,
        desc: `Mantienes un cumplimiento regular pero con interrupciones. Prueba a anclar tus hábitos débiles a momentos fijos del día (por ejemplo, justo antes de empezar a estudiar o antes de cenar).`
      });
    } else {
      directives.push({
        pillar: "SISTEMA & DISCIPLINA",
        icon: "📌",
        title: "Simplifica la fricción inicial",
        desc: `Tu tasa de adherencia (${data.adherenceRate}%) indica resistencia. Reduce el tamaño de los hábitos difíciles a su versión mínima (regla de los 2 minutos) para facilitar la ejecución diaria.`
      });
    }

    // Pilar 2: Hábito Estrella y Racha
    if (data.starHabit) {
      directives.push({
        pillar: "INERCIA & HÁBITO ANCLA",
        icon: "⭐",
        title: `Apalanca "${data.starHabit.name}" (${data.starHabit.adherencePct}%)`,
        desc: `Este es tu hábito más sólido con ${data.starHabit.checks} días completados y racha de ${data.starHabit.currentStreak} días. Úsalo como 'hábito ancla': realiza tu hábito más difícil inmediatamente después de cumplir este.`
      });
    } else {
      directives.push({
        pillar: "INERCIA & ARRANQUE",
        icon: "🔥",
        title: "Enfócate en una primera racha de 3 días",
        desc: "El mayor esfuerzo se concentra en romper la inercia del día cero. Elige un solo hábito sencillo en el Tracker y comprométete a completarlo 3 días seguidos."
      });
    }

    // Pilar 3: Patrón de Fines de Semana vs Días Laborables
    const wkdayChecks = (data.weekdayTotals[1].checks + data.weekdayTotals[2].checks + data.weekdayTotals[3].checks + data.weekdayTotals[4].checks + data.weekdayTotals[5].checks) / 5;
    const wkendChecks = (data.weekdayTotals[6].checks + data.weekdayTotals[0].checks) / 2;

    if (wkendChecks < wkdayChecks * 0.5 && wkdayChecks > 0) {
      directives.push({
        pillar: "FINES DE SEMANA",
        icon: "🏖️",
        title: "Alerta de desconexión en fin de semana",
        desc: `Tus hábitos caen notablemente los sábados y domingos respecto a entre semana. Establece una versión simplificada de fin de semana para no reiniciar las rachas cada lunes.`
      });
    } else if (data.wowDeltaChecks > 0) {
      directives.push({
        pillar: "TENDENCIA SEMANAL",
        icon: "📈",
        title: `Crecimiento semanal positivo (+${data.wowDeltaChecks} checks)`,
        desc: `Has incrementado un ${data.wowDeltaPct}% tus registros frente a la semana pasada. Esta inercia positiva refuerza tu autodisciplina; mantén el ritmo sin sobreexigirte.`
      });
    } else {
      directives.push({
        pillar: "ESTABILIDAD SEMANAL",
        icon: "🌊",
        title: "Consistencia de Lunes a Domingo",
        desc: `Tu distribución semanal es equilibrada. Mantener este reparto previene el estrés de recuperación y asienta los hábitos en tu identidad a largo plazo.`
      });
    }

    return `
      <div class="insights-tips-grid">
        ${directives.slice(0, 3).map(d => `
          <div class="insights-tip-card">
            <span class="insights-tip-icon">${d.icon}</span>
            <div>
              <span class="insights-pillar-badge" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">${App.Utils.escapeHtml(d.pillar)}</span>
              <h4>${App.Utils.escapeHtml(d.title)}</h4>
              <p>${App.Utils.escapeHtml(d.desc)}</p>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  }

  // --- MODAL DETALLADO DINÁMICO (3 PESTAÑAS: SIGNIFICADO, DIAGNÓSTICO, CONSEJOS) ---
  function openInsightsDetailModal(type, data) {
    const modal = document.getElementById("insightsDetailModal");
    if (!modal) return;

    const isEn = App.I18n?.getCurrentLanguage ? App.I18n.getCurrentLanguage() === "en" : false;
    const kb = isEn ? (INSIGHTS_KNOWLEDGE_BASE_EN[type] || INSIGHTS_KNOWLEDGE_BASE[type]) : INSIGHTS_KNOWLEDGE_BASE[type];
    const info = kb;
    if (!info) return;

    if (!data) {
      const keys = getFilteredRangeKeys();
      if (type.startsWith("tracker-")) {
        data = calculateTrackerDashboardData(keys);
      } else {
        data = calculateDashboardData(keys);
      }
    }

    const iconEl = document.getElementById("insightsDetailIcon");
    const titleEl = document.getElementById("insightsDetailTitle");
    const meaningEl = document.getElementById("insightsDetailMeaning");
    const statusEl = document.getElementById("insightsDetailStatus");
    const scenariosEl = document.getElementById("insightsDetailScenarios");

    if (iconEl) iconEl.textContent = info.icon;
    if (titleEl) titleEl.textContent = info.title;
    if (meaningEl) meaningEl.textContent = info.meaning;

    if (statusEl) {
      const diagText = typeof info.getDiagnosis === "function" ? info.getDiagnosis(data) : "";
      const currentAdv = typeof info.getCurrentAdvice === "function" ? info.getCurrentAdvice(data) : null;

      statusEl.innerHTML = `
        <p style="margin: 0 0 10px 0; font-size: 0.92rem; color: var(--ink); line-height: 1.45;">
          ${App.Utils.escapeHtml(diagText).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}
        </p>
        ${currentAdv ? `
          <div class="current-advice-box">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
              <span style="font-size: 0.76rem; font-weight: 850; text-transform: uppercase; letter-spacing: 0.06em; color: var(--accent);">${isEn ? "Diagnostic" : "Diagnóstico"}: ${App.Utils.escapeHtml(currentAdv.situation)}</span>
            </div>
            <strong style="font-size: 0.88rem; color: var(--ink); display: block; margin-bottom: 4px;">"${App.Utils.escapeHtml(currentAdv.phrase)}"</strong>
            <p style="margin: 0; font-size: 0.82rem; color: var(--muted); line-height: 1.4;">${App.Utils.escapeHtml(currentAdv.advice)}</p>
          </div>
        ` : ""}
      `;
    }

    if (scenariosEl && Array.isArray(info.scenarios)) {
      scenariosEl.innerHTML = info.scenarios.map(sc => `
        <div class="scenario-item">
          <div class="scenario-badge-col">
            <span class="scenario-range">${App.Utils.escapeHtml(sc.range)}</span>
            <span class="scenario-label">${App.Utils.escapeHtml(sc.label)}</span>
          </div>
          <div class="scenario-desc-col">
            <p style="margin: 0 0 2px 0; font-size: 0.82rem; color: var(--ink); font-weight: 700;">${App.Utils.escapeHtml(sc.text)}</p>
            <p style="margin: 0; font-size: 0.78rem; color: var(--muted);">${App.Utils.escapeHtml(sc.tip)}</p>
          </div>
        </div>
      `).join("");
    }

    // Dynamic tabs logic: meaning vs status vs scenarios
    const tabChips = modal.querySelectorAll(".insights-tab-chip");
    const paneMeaning = document.getElementById("insightsPaneMeaning");
    const paneStatus = document.getElementById("insightsPaneStatus");
    const paneScenarios = document.getElementById("insightsPaneScenarios");

    function setModalActiveTab(tabKey) {
      tabChips.forEach(chip => {
        const isThis = chip.getAttribute("data-modal-tab") === tabKey;
        chip.classList.toggle("active", isThis);
        chip.setAttribute("aria-selected", isThis ? "true" : "false");
        chip.setAttribute("tabindex", isThis ? "0" : "-1");
      });
      if (paneMeaning) {
        paneMeaning.style.display = tabKey === "meaning" ? "block" : "none";
        paneMeaning.hidden = tabKey !== "meaning";
      }
      if (paneStatus) {
        paneStatus.style.display = tabKey === "status" ? "block" : "none";
        paneStatus.hidden = tabKey !== "status";
      }
      if (paneScenarios) {
        paneScenarios.style.display = tabKey === "scenarios" ? "block" : "none";
        paneScenarios.hidden = tabKey !== "scenarios";
      }
    }

    const chipArr = Array.from(tabChips);
    chipArr.forEach((chip, idx) => {
      chip.setAttribute("role", "tab");
      chip.onclick = (e) => {
        e.preventDefault();
        setModalActiveTab(chip.getAttribute("data-modal-tab"));
      };
      chip.onkeydown = (e) => {
        let nextIdx = -1;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % chipArr.length;
        else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + chipArr.length) % chipArr.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = chipArr.length - 1;
        if (nextIdx >= 0) {
          e.preventDefault();
          setModalActiveTab(chipArr[nextIdx].getAttribute("data-modal-tab"));
          chipArr[nextIdx].focus();
        }
      };
    });

    setModalActiveTab("status");
    modal.hidden = false;
  }

  function closeInsightsDetailModal() {
    const modal = document.getElementById("insightsDetailModal");
    if (modal) modal.hidden = true;
  }

  // --- HELPER FORMATTERS FOR ANALYTICS ---
  function formatDeltaPill(deltaVal, formatter, suffix = "") {
    if (deltaVal === null || deltaVal === undefined || Number.isNaN(deltaVal)) {
      return `<span class="delta-pill flat">—</span>`;
    }
    const cls = deltaVal > 0.01 ? "up" : (deltaVal < -0.01 ? "down" : "flat");
    const sign = deltaVal > 0.01 ? "+" : "";
    const formatted = typeof formatter === "function" ? formatter(deltaVal) : `${deltaVal}`;
    return `<span class="delta-pill ${cls}">${sign}${formatted}${suffix}</span>`;
  }

  function renderDailyMovingAvgSvg(dailySeries, dailyGoal, isEn) {
    if (!dailySeries || !dailySeries.length) {
      return `<div class="insights-empty-chart">${isEn ? "No daily logs in this range." : "Sin registros diarios en este rango."}</div>`;
    }
    const width = 640;
    const height = 210;
    const padL = 36, padR = 14, padT = 18, padB = 28;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;
    const maxVal = Math.max(dailyGoal || 0, 2, ...dailySeries.map(d => Math.max(d.total, d.ma7))) * 1.15;
    const colW = chartW / dailySeries.length;
    const barW = Math.max(3, Math.min(14, colW * 0.62));

    let grid = "";
    [0, 0.5, 1].forEach(r => {
      const y = padT + chartH - r * chartH;
      const val = Math.round(r * maxVal * 10) / 10;
      grid += `<line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="var(--glass-border-subtle)" stroke-dasharray="3,3" stroke-width="1" />
        <text x="${padL - 6}" y="${y + 3}" fill="var(--muted)" font-size="9.5" text-anchor="end">${val}h</text>`;
    });

    let goalLine = "";
    if (dailyGoal > 0 && dailyGoal <= maxVal) {
      const gy = padT + chartH - (dailyGoal / maxVal) * chartH;
      goalLine = `<line x1="${padL}" y1="${gy}" x2="${width - padR}" y2="${gy}" stroke="var(--accent)" stroke-opacity="0.45" stroke-dasharray="4,3" stroke-width="1.2" />`;
    }

    let bars = "";
    const maPts = [];
    dailySeries.forEach((d, i) => {
      const xc = padL + i * colW + colW / 2;
      const h = (d.total / maxVal) * chartH;
      const y = padT + chartH - h;
      const maY = padT + chartH - (d.ma7 / maxVal) * chartH;
      maPts.push(`${xc.toFixed(1)},${maY.toFixed(1)}`);
      bars += `<rect x="${(xc - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1.5, h).toFixed(1)}" rx="2.5" fill="var(--accent)" fill-opacity="${d.goalMet ? "0.78" : "0.38"}"><title>${d.key}: ${App.Utils.formatTime(d.total)} (MA7: ${App.Utils.formatTime(d.ma7)})</title></rect>`;
    });

    const firstDate = dailySeries[0]?.key?.slice(5) || "";
    const midDate = dailySeries[Math.floor(dailySeries.length / 2)]?.key?.slice(5) || "";
    const lastDate = dailySeries[dailySeries.length - 1]?.key?.slice(5) || "";

    return `
      <div class="chart-svg-container">
        <svg viewBox="0 0 ${width} ${height}" class="insights-bar-svg" preserveAspectRatio="xMidYMid meet">
          ${grid}
          ${goalLine}
          ${bars}
          <polyline fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${maPts.join(" ")}" />
          <text x="${padL}" y="${height - 8}" fill="var(--muted)" font-size="9.5" text-anchor="start">${firstDate}</text>
          <text x="${padL + chartW / 2}" y="${height - 8}" fill="var(--muted)" font-size="9.5" text-anchor="middle">${midDate}</text>
          <text x="${width - padR}" y="${height - 8}" fill="var(--muted)" font-size="9.5" text-anchor="end">${lastDate}</text>
        </svg>
      </div>
    `;
  }

  function renderIntensityDistributionCard(data, isEn) {
    const counts = data.intensityCounts || [0, 0, 0, 0, 0];
    const total = Math.max(1, counts.reduce((a, b) => a + b, 0));
    const [l1, l2, l3] = data.intensityLevels || [1, 3, 7, 10];
    const colors = ["rgba(128,128,128,0.18)", "var(--level-1)", "var(--level-2)", "var(--level-3)", "var(--level-4)"];
    const labels = [
      isEn ? "0h (Rest)" : "0h (Pausa)",
      `< ${l1}h`,
      `${l1}–${l2}h`,
      `${l2}–${l3}h`,
      `${l3}h+`
    ];

    const segs = counts.map((c, idx) => {
      const w = (c / total) * 100;
      return `<div class="intensity-seg" style="width: ${w.toFixed(1)}%; background: ${colors[idx]};" title="${labels[idx]}: ${c} ${isEn ? "days" : "días"}"></div>`;
    }).join("");

    const legend = counts.map((c, idx) => `
      <div class="intensity-legend-item">
        <span class="intensity-legend-dot" style="background: ${colors[idx]};"></span>
        <span>${labels[idx]}: <strong>${c}d</strong></span>
      </div>
    `).join("");

    const best7Text = data.best7DayWindow?.total > 0
      ? `${App.Utils.formatTime(data.best7DayWindow.total)}`
      : "—";
    const best7Sub = data.best7DayWindow?.startKey
      ? `${data.best7DayWindow.startKey.slice(5)} → ${data.best7DayWindow.endKey.slice(5)}`
      : "";

    return `
      <div style="display: flex; flex-direction: column; gap: 14px;">
        <div>
          <div class="intensity-dist-bar">${segs}</div>
          <div class="intensity-legend-grid" style="margin-top: 10px;">${legend}</div>
        </div>
        <div class="analytics-stat-grid">
          <div class="analytics-stat-cell">
            <span>${isEn ? "Best 7-day rolling window" : "Mejor ventana móvil 7d"}</span>
            <strong>${best7Text}</strong>
            ${best7Sub ? `<small style="font-size:0.7rem;color:var(--muted);">${best7Sub}</small>` : ""}
          </div>
          <div class="analytics-stat-cell">
            <span>${isEn ? "Weekday vs weekend avg" : "Media L–V vs fin de semana"}</span>
            <strong>${App.Utils.formatTime(data.weekdayAvg)} / ${App.Utils.formatTime(data.weekendAvg)}</strong>
            <small style="font-size:0.7rem;color:var(--muted);">${isEn ? "Weekend ratio" : "Ratio finde"}: ${data.weekendRatioPct}%</small>
          </div>
          <div class="analytics-stat-cell">
            <span>${isEn ? "Active day rate" : "Días activos"}</span>
            <strong>${data.activeDays}/${data.elapsedDays} (${data.activeRatePct}%)</strong>
            <small style="font-size:0.7rem;color:var(--muted);">${isEn ? "Avg gap" : "Pausa media"}: ${data.avgRecoveryGap} d</small>
          </div>
          <div class="analytics-stat-cell">
            <span>${isEn ? `Deep work days (≥${data.deepWorkThreshold}h)` : `Jornadas intensas (≥${data.deepWorkThreshold}h)`}</span>
            <strong>${data.deepWorkDays} ${isEn ? "days" : "días"}</strong>
            <small style="font-size:0.7rem;color:var(--muted);">${isEn ? "Volatility CV" : "Volatilidad CV"}: ${data.cvPct}%</small>
          </div>
        </div>
      </div>
    `;
  }

  function renderCrossDomainSynergyCard(data, isEn) {
    const syn = data.habitSynergy || { hasHabits: false, habitImpactList: [] };
    if (!syn.hasHabits) {
      return `<div class="insights-empty-chart">${isEn ? "Configure habits in the Tracker to measure how routines affect focus hours and mood." : "Configura hábitos en el Tracker para medir su impacto real en tus horas de estudio y energía."}</div>`;
    }

    const liftHours = syn.highHabitDaysCount > 0 && syn.lowHabitDaysCount > 0
      ? Math.round((syn.highHabitDayAvgHours - syn.lowHabitDayAvgHours) * 100) / 100
      : null;

    const rowsHtml = syn.habitImpactList.slice(0, 4).map(h => {
      const maxAbs = Math.max(0.5, ...syn.habitImpactList.slice(0, 4).map(x => Math.abs(x.hoursDelta)));
      const widthPct = Math.min(100, Math.round((Math.abs(h.hoursDelta) / maxAbs) * 100));
      const positive = h.hoursDelta >= 0;
      const barColor = positive ? "#10b981" : "#f59e0b";
      const sign = positive ? "+" : "";
      const ratingNote = h.ratingDelta !== null ? ` · ${h.ratingDelta >= 0 ? "+" : ""}${h.ratingDelta}★` : "";
      return `
        <div class="synergy-lift-row">
          <span class="synergy-lift-name" title="${App.Utils.escapeHtml(h.name)}">${App.Utils.escapeHtml(h.emoji)} ${App.Utils.escapeHtml(h.name)}</span>
          <div class="synergy-lift-bar-wrap">
            <div class="synergy-lift-bar-fill" style="width: ${widthPct}%; background: ${barColor};"></div>
          </div>
          <span class="delta-pill ${positive ? "up" : "down"}">${sign}${App.Utils.formatTime(h.hoursDelta)}${ratingNote}</span>
        </div>
      `;
    }).join("");

    return `
      <div style="display: flex; flex-direction: column; gap: 12px;">
        <div class="synergy-summary-pair">
          <div class="synergy-compare-box">
            <small>${isEn ? "Days with ≥70% habits" : "Días con ≥70% hábitos"} (${syn.highHabitDaysCount}d)</small>
            <strong>${App.Utils.formatTime(syn.highHabitDayAvgHours)}/d</strong>
            <small>${syn.highHabitDayAvgRating > 0 ? `${syn.highHabitDayAvgRating.toFixed(1)} ★` : (isEn ? "No ratings" : "Sin valoración")}</small>
          </div>
          <div class="synergy-compare-box">
            <small>${isEn ? "Days with <40% habits" : "Días con <40% hábitos"} (${syn.lowHabitDaysCount}d)</small>
            <strong>${App.Utils.formatTime(syn.lowHabitDayAvgHours)}/d</strong>
            <small>${liftHours !== null ? `${isEn ? "Net lift" : "Efecto neto"}: ${liftHours >= 0 ? "+" : ""}${App.Utils.formatTime(liftHours)}` : (syn.lowHabitDayAvgRating > 0 ? `${syn.lowHabitDayAvgRating.toFixed(1)} ★` : "—")}</small>
          </div>
        </div>
        ${rowsHtml ? `<div class="synergy-lift-list">${rowsHtml}</div>` : `<div class="insights-empty-chart">${isEn ? "Log more checked and unchecked days to isolate per-habit lift." : "Registra más días con y sin checks para aislar el impacto por hábito."}</div>`}
      </div>
    `;
  }

  function renderDeepMoodCard(data, isEn) {
    const baseHtml = renderMoodCorrelationVisual(data.moodData);
    const rText = data.moodCorrelationR !== null ? `${data.moodCorrelationR >= 0 ? "+" : ""}${data.moodCorrelationR}` : "—";
    const sweetText = data.sweetSpotBracket ? `${data.sweetSpotBracket.label} (${data.sweetSpotBracket.avgRating}★)` : "—";
    const hangoverText = data.hangoverStats?.afterPeakCount > 0
      ? `${App.Utils.formatTime(data.hangoverStats.afterPeakHours)} vs ${App.Utils.formatTime(data.hangoverStats.afterModHours)}`
      : "—";
    const notesText = data.notesStats?.notesDays > 0
      ? `${App.Utils.formatTime(data.notesStats.avgHoursWithNotes)} (${data.notesStats.notesDays}d)`
      : "0d";

    return `
      <div style="display: flex; flex-direction: column; gap: 12px;">
        ${baseHtml}
        <div class="analytics-stat-grid">
          <div class="analytics-stat-cell">
            <span>${isEn ? "Pearson correlation (r)" : "Correlación Pearson (r)"}</span>
            <strong>${rText}</strong>
          </div>
          <div class="analytics-stat-cell">
            <span>${isEn ? "Optimal load bracket" : "Franja óptima de ánimo"}</span>
            <strong>${sweetText}</strong>
          </div>
          <div class="analytics-stat-cell">
            <span>${isEn ? `Day after ≥${data.hangoverStats?.peakThreshold || 4}h peak` : `Día tras pico ≥${data.hangoverStats?.peakThreshold || 4}h`}</span>
            <strong>${hangoverText}</strong>
          </div>
          <div class="analytics-stat-cell">
            <span>${isEn ? "Days with journal notes" : "Días con notas"}</span>
            <strong>${notesText}</strong>
          </div>
        </div>
      </div>
    `;
  }

  function renderDeepSubjectsTable(data, isEn) {
    const rows = data.subjectAnalytics || [];
    if (!rows.length) {
      return `<div class="insights-empty-chart">${isEn ? "No subjects configured in this scope." : "No hay asignaturas configuradas en este periodo."}</div>`;
    }

    const body = rows.map(s => {
      const trendHtml = formatDeltaPill(s.trendDelta, (v) => App.Utils.formatTime(v));
      const recencyText = s.daysSinceLast === 0
        ? (isEn ? "Today" : "Hoy")
        : (s.daysSinceLast === 1 ? (isEn ? "Yesterday" : "Ayer") : (s.daysSinceLast !== null ? `${s.daysSinceLast}d` : "—"));
      const goalHtml = s.goal > 0
        ? `<div class="subject-goal-mini">
            <div class="subject-goal-track"><div class="subject-goal-fill" style="width:${Math.min(100, s.goalPct || 0)}%; background:${App.Utils.escapeHtml(s.color)};"></div></div>
            <span>${s.goalPct}%</span>
          </div>`
        : `<span style="color:var(--muted);">—</span>`;
      const examHtml = s.nextExam
        ? `<span>${s.nextExam.daysUntil}d</span>${s.requiredPerDay ? ` <small style="color:var(--muted);">(${s.requiredPerDay}h/d)</small>` : ""}`
        : `<span style="color:var(--muted);">—</span>`;
      let statusCls = "healthy", statusLbl = isEn ? "On track" : "Al día";
      if (s.riskScore >= 70) { statusCls = "danger"; statusLbl = isEn ? "Priority" : "Prioritaria"; }
      else if (s.riskScore >= 40) { statusCls = "warning"; statusLbl = isEn ? "Watch" : "Reforzar"; }

      return `
        <tr>
          <td>
            <div class="subject-cell-title">
              <span class="health-color-indicator" style="background:${App.Utils.escapeHtml(s.color)}"></span>
              <div>
                <strong>${App.Utils.escapeHtml(s.name)}</strong>
                <div style="font-size:0.71rem;color:var(--muted);">${isEn ? "Diff" : "Dif."} ${s.difficulty}/5 · ${s.activeDays}d</div>
              </div>
            </div>
          </td>
          <td><strong>${App.Utils.formatTime(s.hours)}</strong> <small style="color:var(--muted);">(${s.sharePct}%)</small></td>
          <td>${goalHtml}</td>
          <td>${trendHtml}</td>
          <td>${recencyText}</td>
          <td>${s.pendingTasks}${s.overdueTasks > 0 ? ` <small class="text-red">(${s.overdueTasks}!)</small>` : ""}</td>
          <td>${examHtml}</td>
          <td><span class="health-badge ${statusCls}">${statusLbl}</span></td>
        </tr>
      `;
    }).join("");

    return `
      <div class="deep-table-scroll">
        <table class="subject-deep-table">
          <thead>
            <tr>
              <th>${App.Utils.escapeHtml(data.subSingular)}</th>
              <th>${isEn ? "Hours (Share)" : "Horas (Peso)"}</th>
              <th>${isEn ? "Goal" : "Meta"}</th>
              <th>${isEn ? "7d Trend" : "Tendencia 7d"}</th>
              <th>${isEn ? "Last" : "Último"}</th>
              <th>${isEn ? "Tasks" : "Tareas"}</th>
              <th>${isEn ? "Exam" : "Examen"}</th>
              <th>${isEn ? "Status" : "Estado"}</th>
            </tr>
          </thead>
          <tbody>${body}</tbody>
        </table>
      </div>
    `;
  }

  // --- RENDERIZADO DEL CUERPO DE ESTUDIO & CALENDARIO ---
  function renderStudyDashboardHtml(data, tierText, tierColor, wowPositive, wowDeltaText, wowPctText) {
    const isEn = App.I18n?.getCurrentLanguage ? App.I18n.getCurrentLanguage() === "en" : false;
    const sMetrics = data.streakMetrics || { currentStreak: 0, recordStreak: 0 };
    const vMetrics = data.velocityMetrics || { velocityWeekly: 0, targetWeekly: 0, paceRatioPct: 0, projectedHoursCourse: 0, isPaceOptimal: true };
    const bMetrics = data.balanceMetrics || { lbiScore: 70, studyRatioPct: 70, tracksRatioPct: 30, status: "optimal" };
    const rMetrics = data.radarMetrics || { neglectedCount: 0, alertCount: 0, highestRiskScore: 0, highestRiskSubject: null };

    const cOptimal = sMetrics.currentStreak >= 7;
    const cGood = sMetrics.currentStreak >= 1;
    const cBadge = cOptimal ? (isEn ? "Optimal Streak" : "Racha óptima") : (cGood ? (isEn ? "In Progress" : "En curso") : (isEn ? "Reset" : "Reinicio"));
    const cBadgeClass = cOptimal ? "badge-green" : (cGood ? "badge-amber" : "badge-red");

    const vOptimal = vMetrics.isPaceOptimal || vMetrics.paceRatioPct >= 90;
    const vGood = vMetrics.paceRatioPct >= 65;
    const vBadge = vOptimal ? (isEn ? "On Track" : "Ritmo óptimo") : (vGood ? (isEn ? "Pace Deficit" : "Déficit leve") : (isEn ? "Lagging" : "Déficit alto"));
    const vBadgeClass = vOptimal ? "badge-green" : (vGood ? "badge-amber" : "badge-red");

    const bOptimal = bMetrics.status === "optimal";
    const bBurnout = bMetrics.status === "burnout_risk";
    const bBadge = bOptimal ? (isEn ? "Balanced (70/30)" : "Equilibrado") : (bBurnout ? (isEn ? "Burnout Risk" : "Saturación") : (isEn ? "Low Activation" : "Baja activación"));
    const bBadgeClass = bOptimal ? "badge-green" : (bBurnout ? "badge-red" : "badge-amber");

    const rOptimal = rMetrics.neglectedCount === 0;
    const rBadge = rOptimal ? (isEn ? "Under Control" : "Bajo control") : `${rMetrics.neglectedCount} ${isEn ? "at risk" : "en riesgo"}`;
    const rBadgeClass = rOptimal ? "badge-green" : "badge-red";

    const studyPct = data.totalHours > 0 ? Math.round((data.totalStudy / data.totalHours) * 100) : 0;
    const surplusPrefix = data.goalSurplusHours >= 0 ? "+" : "";

    return `
      <!-- 4 PRACTICAL METRIC CARDS (CONECTADAS AL MODAL DE DIAGNÓSTICO) -->
      <section class="insights-kpi-ribbon practical-metrics-ribbon" aria-label="${isEn ? "Core Practical Metrics" : "Métricas Prácticas Principales"}">
        <article class="insights-kpi-card practical-metric-card insights-clickable-card" data-metric-id="consistency" data-insight-type="consistency" tabindex="0" role="button" aria-label="${isEn ? "View consistency and streaks details" : "Ver detalle de consistencia y rachas"}">
          <div class="kpi-head">
            <span class="kpi-label">${isEn ? "Consistency & Streaks" : "Consistencia y rachas"}</span>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span class="kpi-badge ${cBadgeClass}">${cBadge}</span>
              <span class="kpi-info-icon">${svgIcon("info")}</span>
            </div>
          </div>
          <div class="kpi-main-val">
            <span class="kpi-big-num">${sMetrics.currentStreak}</span>
            <span class="kpi-denom">${isEn ? "days" : "días"}</span>
          </div>
          <div class="kpi-progress-bar">
            <div class="kpi-progress-fill" style="width: ${Math.min(100, Math.round((sMetrics.currentStreak / Math.max(7, sMetrics.recordStreak || 7)) * 100))}%; background: var(--accent);"></div>
          </div>
          <span class="kpi-subtext">${isEn ? `Min ${data.dailyGoal > 0 ? data.dailyGoal : 0.5}h/d · Record ${sMetrics.recordStreak}d` : `Mín. ${data.dailyGoal > 0 ? data.dailyGoal : 0.5}h/día · Récord ${sMetrics.recordStreak}d`}</span>
        </article>

        <article class="insights-kpi-card practical-metric-card insights-clickable-card" data-metric-id="velocity" data-insight-type="velocity" tabindex="0" role="button" aria-label="${isEn ? "View velocity and study projections" : "Ver detalle de ritmo y proyección"}">
          <div class="kpi-head">
            <span class="kpi-label">${isEn ? "Study Velocity & Pace" : "Ritmo y proyección"}</span>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span class="kpi-badge ${vBadgeClass}">${vBadge}</span>
              <span class="kpi-info-icon">${svgIcon("info")}</span>
            </div>
          </div>
          <div class="kpi-main-val">
            <span class="kpi-big-num">${vMetrics.velocityWeekly}</span>
            <span class="kpi-denom">${isEn ? "h/wk" : "h/sem"}</span>
          </div>
          <div class="kpi-progress-bar">
            <div class="kpi-progress-fill" style="width: ${Math.min(100, vMetrics.paceRatioPct || 0)}%; background: ${vOptimal ? "#10b981" : "#f59e0b"};"></div>
          </div>
          <span class="kpi-subtext">${isEn ? `Target ${vMetrics.targetWeekly} h/wk · Projected ${vMetrics.projectedHoursCourse}h` : `Meta ${vMetrics.targetWeekly} h/sem · Proy. ${vMetrics.projectedHoursCourse}h`}</span>
        </article>

        <article class="insights-kpi-card practical-metric-card insights-clickable-card" data-metric-id="balance" data-insight-type="balance" tabindex="0" role="button" aria-label="${isEn ? "View life balance index" : "Ver detalle de balance de vida"}">
          <div class="kpi-head">
            <span class="kpi-label">${isEn ? "Life Balance (70/30)" : "Balance de vida (70/30)"}</span>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span class="kpi-badge ${bBadgeClass}">${bBadge}</span>
              <span class="kpi-info-icon">${svgIcon("info")}</span>
            </div>
          </div>
          <div class="kpi-main-val">
            <span class="kpi-big-num">${bMetrics.lbiScore}%</span>
            <span class="kpi-denom">LBI</span>
          </div>
          <div class="kpi-progress-bar">
            <div class="kpi-progress-fill" style="width: ${bMetrics.lbiScore}%; background: ${bOptimal ? "#06b6d4" : (bBurnout ? "#ef4444" : "#f59e0b")};"></div>
          </div>
          <span class="kpi-subtext">${isEn ? `${bMetrics.studyRatioPct}% Study / ${bMetrics.tracksRatioPct}% Recharge` : `${bMetrics.studyRatioPct}% Estudio / ${bMetrics.tracksRatioPct}% Recarga`}</span>
        </article>

        <article class="insights-kpi-card practical-metric-card insights-clickable-card" data-metric-id="radar" data-insight-type="radar" tabindex="0" role="button" aria-label="${isEn ? "View neglected subjects radar" : "Ver detalle de radar de materias"}">
          <div class="kpi-head">
            <span class="kpi-label">${isEn ? "Subjects Risk Radar" : "Radar de materias"}</span>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span class="kpi-badge ${rBadgeClass}">${rBadge}</span>
              <span class="kpi-info-icon">${svgIcon("info")}</span>
            </div>
          </div>
          <div class="kpi-main-val">
            <span class="kpi-big-num">${rMetrics.neglectedCount}</span>
            <span class="kpi-denom">${isEn ? "at risk" : "en riesgo"}</span>
          </div>
          <div class="kpi-progress-bar">
            <div class="kpi-progress-fill" style="width: ${Math.min(100, (rMetrics.highestRiskScore || 0))}%; background: ${rOptimal ? "#10b981" : "#ef4444"};"></div>
          </div>
          <span class="kpi-subtext">${rMetrics.highestRiskSubject ? (isEn ? `${rMetrics.highestRiskSubject} (Risk ${rMetrics.highestRiskScore})` : `${rMetrics.highestRiskSubject} (Riesgo ${rMetrics.highestRiskScore})`) : (isEn ? "All active subjects balanced" : "Todas las materias al día")}</span>
        </article>
      </section>

      <!-- HIGH-DENSITY STATISTICAL TELEMETRY STRIP -->
      <section class="analytics-telemetry-strip" aria-label="${isEn ? "Statistical Telemetry" : "Telemetría Estadística"}">
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Total Logged" : "Volumen total"}</span><span class="delta-pill ${wowPositive ? "up" : "down"}">${wowPctText}</span></div>
          <div class="analytics-telemetry-val">${App.Utils.formatTime(data.totalHours)}</div>
          <div class="analytics-telemetry-sub">${studyPct}% ${App.Utils.escapeHtml(data.subPlural.toLowerCase())} · ${100 - studyPct}% ${App.Utils.escapeHtml(data.hobPlural.toLowerCase())}</div>
        </div>
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Median / P90 Active" : "Mediana / P90 activo"}</span></div>
          <div class="analytics-telemetry-val">${App.Utils.formatTime(data.medianActiveDay)}</div>
          <div class="analytics-telemetry-sub">P90: ${App.Utils.formatTime(data.p90ActiveDay)} · ${isEn ? "Peak" : "Pico"}: ${App.Utils.formatTime(data.bestDay?.total || 0)}</div>
        </div>
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Focus Blocks" : "Bloques registrados"}</span></div>
          <div class="analytics-telemetry-val">${data.totalBlocks}</div>
          <div class="analytics-telemetry-sub">${isEn ? "Avg" : "Media"} ${App.Utils.formatTime(data.avgBlockDuration)} · ${data.avgBlocksPerActiveDay}/${isEn ? "active d" : "día activo"}</div>
        </div>
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Goal Bank" : "Banco de meta"}</span></div>
          <div class="analytics-telemetry-val">${data.dailyGoal > 0 ? `${surplusPrefix}${App.Utils.formatTime(data.goalSurplusHours)}` : `${data.regularityScore}%`}</div>
          <div class="analytics-telemetry-sub">${data.dailyGoal > 0 ? `${data.goalMetDays}/${data.elapsedDays} ${isEn ? "days met" : "días cumplidos"} (${data.goalPct}%)` : (isEn ? "Regularity score (no daily goal)" : "Regularidad (sin meta diaria)")}</div>
        </div>
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Concentration (HHI)" : "Dispersión (HHI)"}</span></div>
          <div class="analytics-telemetry-val">${data.effectiveAreas} ${isEn ? "areas" : "áreas"}</div>
          <div class="analytics-telemetry-sub">${data.itemsWithHours}/${data.items.length} ${isEn ? "active" : "activas"} · Top ${Math.round(data.topSharePct)}%</div>
        </div>
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Tasks Closed" : "Tareas cerradas"}</span></div>
          <div class="analytics-telemetry-val">${data.completedTasksInRange}</div>
          <div class="analytics-telemetry-sub">${data.tasksVelocityPerWeek}/${isEn ? "wk" : "sem"}${data.tasksOnTimeRatePct !== null ? ` · ${data.tasksOnTimeRatePct}% ${isEn ? "on time" : "en plazo"}` : ""}</div>
        </div>
      </section>

      <!-- DAILY TREND + INTENSITY DISTRIBUTION -->
      <section class="insights-grid-two">
        <article class="insights-card">
          <div class="insights-card-head flex-between">
            <div>
              <h3>${svgIcon("activity")} ${isEn ? "Daily Activity & 7-Day Moving Average" : "Actividad diaria y media móvil de 7 días"}</h3>
              <p class="insights-card-subtitle">${isEn ? "Daily hours (bars) overlaid with 7-day rolling average (amber)" : "Horas diarias (barras) frente a la tendencia suavizada de 7 días (ámbar)"}</p>
            </div>
            <span class="kpi-badge">${App.Utils.formatTime(data.meanActiveDay)}/${isEn ? "active d" : "día activo"}</span>
          </div>
          ${renderDailyMovingAvgSvg(data.dailySeries, data.dailyGoal, isEn)}
        </article>

        <article class="insights-card">
          <div class="insights-card-head flex-between">
            <div>
              <h3>${svgIcon("layers")} ${isEn ? "Intensity Distribution & Rhythm" : "Distribución de intensidad y ritmo"}</h3>
              <p class="insights-card-subtitle">${isEn ? "Calendar heat levels, rolling peak, and weekday/weekend contrast" : "Reparto por niveles de calor, mejor semana móvil y contraste laboral/finde"}</p>
            </div>
            <span class="kpi-badge">${data.globalScore}/100 · ${tierText}</span>
          </div>
          ${renderIntensityDistributionCard(data, isEn)}
        </article>
      </section>

      <!-- WEEKLY COMPARISON & RADIAL DIVERSIFICATION -->
      <section class="insights-grid-two">
        <article class="insights-card insights-clickable-card" data-insight-type="weekly-bars" tabindex="0" role="button">
          <div class="insights-card-head flex-between">
            <div>
              <h3>${svgIcon("chart")} ${isEn ? "Week-over-Week Evolution" : "Evolución semana a semana"}</h3>
              <p class="insights-card-subtitle">${isEn ? "Weekly hours split between study and hobbies" : "Horas semanales desglosadas entre estudio y hobbies"}</p>
            </div>
            <div class="insights-chart-legend">
              <span class="legend-item"><span class="legend-color-dot" style="background:var(--accent);"></span>${App.Utils.escapeHtml(data.subPlural)}</span>
              <span class="legend-item"><span class="legend-color-dot" style="background:#06b6d4;"></span>${App.Utils.escapeHtml(data.hobPlural)}</span>
            </div>
          </div>
          ${renderWeeklyBarChartSvg(data.weeksList, data.dailyGoal)}
        </article>

        <article class="insights-card insights-clickable-card" data-insight-type="diversification" tabindex="0" role="button">
          <div class="insights-card-head">
            <h3>${svgIcon("scale")} ${isEn ? "Time Allocation & Balance" : "Reparto proporcional y equilibrio"}</h3>
            <p class="insights-card-subtitle">${isEn ? `Effective areas: ${data.effectiveAreas} · Active coverage ${Math.round(data.diversificationRatio)}%` : `Áreas efectivas: ${data.effectiveAreas} · Cobertura activa ${Math.round(data.diversificationRatio)}%`}</p>
          </div>
          ${renderRadialDiversificationSvg(data.items, data.totalHours, data.diversificationRatio)}
        </article>
      </section>

      <!-- CROSS-DOMAIN SYNERGY & MOOD CORRELATION -->
      <section class="insights-grid-two">
        <article class="insights-card">
          <div class="insights-card-head flex-between">
            <div>
              <h3>${svgIcon("zap")} ${isEn ? "Habit ↔ Focus Cross-Domain Synergy" : "Sinergia hábitos ↔ estudio y ánimo"}</h3>
              <p class="insights-card-subtitle">${isEn ? "Measured difference in hours and rating when habits are completed" : "Diferencia real en horas y valoración según el cumplimiento de hábitos"}</p>
            </div>
            <span class="kpi-badge">${isEn ? "Cross-signal" : "Señal cruzada"}</span>
          </div>
          ${renderCrossDomainSynergyCard(data, isEn)}
        </article>

        <article class="insights-card insights-clickable-card" data-insight-type="mood" tabindex="0" role="button">
          <div class="insights-card-head flex-between">
            <div>
              <h3>${svgIcon("sparkles")} ${isEn ? "Energy, Mood & Recovery" : "Energía, valoración y recuperación"}</h3>
              <p class="insights-card-subtitle">${isEn ? "Rating vs volume, Pearson r, optimal bracket, and post-peak carryover" : "Valoración frente a horas, correlación r, franja óptima y resaca post-pico"}</p>
            </div>
            <span class="kpi-badge">${data.ratedDays}/${data.elapsedDays} ${isEn ? "rated" : "valorados"}</span>
          </div>
          ${renderDeepMoodCard(data, isEn)}
        </article>
      </section>

      <!-- WEEKDAY PRECISION & PRIORITY QUEUE -->
      <section class="insights-grid-two">
        <article class="insights-card insights-clickable-card" data-insight-type="weekday" tabindex="0" role="button">
          <div class="insights-card-head">
            <h3>${svgIcon("calendar")} ${isEn ? "Effort by Day of the Week" : "Distribución por día de la semana"}</h3>
            <p class="insights-card-subtitle">${isEn ? "Cumulative hours and active days Monday through Sunday" : "Carga acumulada y consistencia de lunes a domingo"}</p>
          </div>
          ${renderWeekdayDistribution(data.weekdayTotals)}
        </article>

        <article class="insights-card insights-priority-card">
          <div class="insights-card-head flex-between">
            <div>
              <h3>${svgIcon("alert")} ${isEn ? "Open Priorities" : "Prioridades abiertas"}</h3>
              <p class="insights-card-subtitle">${isEn ? "Overdue tasks, at-risk subjects, and upcoming 7d events" : "Tareas vencidas, materias en riesgo y eventos próximos a 7 días"}</p>
            </div>
            <span class="kpi-badge">${data.eventSummary.next7Days} ${isEn ? "events in 7d" : "eventos en 7d"}</span>
          </div>
          <div class="insights-priority-list">
            ${data.attentionItems.length ? data.attentionItems.map(item => `
              <div class="insights-priority-item">
                <span class="insights-priority-dot ${item.kind}"></span>
                <strong>${App.Utils.escapeHtml(item.title)}</strong>
                <span>${App.Utils.escapeHtml(item.detail)}</span>
              </div>
            `).join("") : `<div class="insights-empty-chart">${isEn ? "No immediate blockers detected." : "Sin bloqueos inmediatos detectados."}</div>`}
          </div>
        </article>
      </section>

      <!-- DEEP SUBJECT MATRIX -->
      <section class="insights-card insights-clickable-card" data-insight-type="health" tabindex="0" role="button">
        <div class="insights-card-head flex-between">
          <div>
            <h3>${svgIcon("book")} ${isEn ? `${data.subSingular} Matrix & Exam Readiness` : `Matriz de ${data.subPlural.toLowerCase()} y preparación`}</h3>
            <p class="insights-card-subtitle">${isEn ? "Hours, goal coverage, 7-day momentum, pending tasks, and exam pace" : "Horas, cobertura de meta, variación semanal, tareas pendientes y ritmo a examen"}</p>
          </div>
        </div>
        ${renderDeepSubjectsTable(data, isEn)}
      </section>
    `;
  }

  // --- RENDERIZADO DEL INFORME SEMANAL INTERACTIVO ---
  function renderWeeklyDayInspectorHtml(day, isEn) {
    if (!day) return "";
    const segChips = day.segments.map(s => `
      <span class="weekly-inspector-chip">
        <span style="width:8px;height:8px;border-radius:50%;background:${App.Utils.escapeHtml(s.color)};"></span>
        <span>${App.Utils.escapeHtml(s.name)}</span>
        <strong>${App.Utils.formatTime(s.hours)}</strong>
      </span>
    `).join("");

    const habitChips = day.habitsChecked.map(h => `
      <span class="weekly-inspector-chip">${App.Utils.escapeHtml(h.emoji)} ${App.Utils.escapeHtml(h.name)}</span>
    `).join("");

    const ratingStars = day.rating > 0 ? "★".repeat(day.rating) + "☆".repeat(5 - day.rating) : (isEn ? "Unrated" : "Sin valorar");

    return `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
        <strong>${App.Utils.escapeHtml(day.shortDay)} ${day.dayNum} (${day.dateKey}) · ${App.Utils.formatTime(day.total)}</strong>
        <span style="font-size:0.78rem;color:var(--muted);">${ratingStars} · ${day.blocksCount} ${isEn ? "blocks" : "bloques"} · ${day.habitsDone}/${day.habitsTotal} ${isEn ? "habits" : "hábitos"}</span>
      </div>
      ${segChips ? `<div class="weekly-inspector-chips">${segChips}</div>` : `<div style="font-size:0.78rem;color:var(--muted);">${isEn ? "No study or hobby hours logged on this day." : "Sin horas de estudio o hobbies registradas este día."}</div>`}
      ${habitChips ? `<div class="weekly-inspector-chips">${habitChips}</div>` : ""}
      ${day.note ? `<div style="font-size:0.78rem;color:var(--ink);opacity:0.88;">“${App.Utils.escapeHtml(day.note)}”</div>` : ""}
    `;
  }

  function renderWeeklyReportHtml(wData) {
    const isEn = App.I18n?.getCurrentLanguage?.() === "en";
    const weeks = wData.availableWeeks || [];
    const curIdx = weeks.findIndex(w => w.weekKey === wData.week.weekKey);
    const hasPrev = curIdx > 0;
    const hasNext = curIdx >= 0 && curIdx < weeks.length - 1;
    const prevKey = hasPrev ? weeks[curIdx - 1].weekKey : "";
    const nextKey = hasNext ? weeks[curIdx + 1].weekKey : "";

    const weekOptions = weeks.map(w => `
      <option value="${App.Utils.escapeHtml(w.weekKey)}" ${w.weekKey === wData.week.weekKey ? "selected" : ""}>
        ${App.Utils.escapeHtml(w.shortLabel)} · ${App.Utils.escapeHtml(w.rangeLabel)}
      </option>
    `).join("");

    const maxDayTotal = Math.max(wData.dailyGoal || 0, 1, ...wData.days.map(d => d.total));
    const goalLinePct = wData.dailyGoal > 0 ? Math.min(100, Math.round((wData.dailyGoal / maxDayTotal) * 100)) : 0;

    const defaultInspectDay = [...wData.days].sort((a, b) => b.total - a.total)[0] || wData.days[0];

    const dayColumnsHtml = wData.days.map(d => {
      const segsHtml = d.segments.map(s => {
        const hPct = maxDayTotal > 0 ? (s.hours / maxDayTotal) * 100 : 0;
        return `<div class="weekly-day-seg" style="height:${hPct.toFixed(1)}%;background:${App.Utils.escapeHtml(s.color)};" title="${App.Utils.escapeHtml(s.name)}: ${App.Utils.formatTime(s.hours)}"></div>`;
      }).join("");
      const isSelected = defaultInspectDay && d.dateKey === defaultInspectDay.dateKey;
      const habitMini = d.habitsTotal > 0 ? `${d.habitsDone}/${d.habitsTotal}` : "—";
      return `
        <div class="weekly-day-col ${isSelected ? "active" : ""}" data-weekly-day="${d.dateKey}" tabindex="0" role="button" aria-label="${d.shortDay} ${d.dayNum}: ${App.Utils.formatTime(d.total)}">
          <span class="weekly-day-hours">${d.total > 0 ? App.Utils.formatTime(d.total) : "0h"}</span>
          <div class="weekly-day-bar-track">
            ${goalLinePct > 0 ? `<div style="position:absolute;left:0;right:0;bottom:${goalLinePct}%;border-top:1.5px dashed var(--accent);opacity:0.55;pointer-events:none;"></div>` : ""}
            ${segsHtml}
          </div>
          <span class="weekly-day-label">${App.Utils.escapeHtml(d.shortDay)} ${d.dayNum}</span>
          <div class="weekly-day-meta">
            <span>${d.rating > 0 ? `${d.rating}★` : "—"}</span>
            <span>${habitMini}</span>
          </div>
        </div>
      `;
    }).join("");

    const itemRowsHtml = wData.itemDeltas.length ? wData.itemDeltas.map(it => `
      <tr>
        <td>
          <div class="subject-cell-title">
            <span class="health-color-indicator" style="background:${App.Utils.escapeHtml(it.color)}"></span>
            <strong>${App.Utils.escapeHtml(it.name)}</strong>
          </div>
        </td>
        <td><strong>${App.Utils.formatTime(it.thisWeek)}</strong></td>
        <td style="color:var(--muted);">${App.Utils.formatTime(it.prevWeek)}</td>
        <td>${formatDeltaPill(it.delta, (v) => App.Utils.formatTime(v))}</td>
        <td>${it.daysActive}/7</td>
      </tr>
    `).join("") : `<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:18px;">${isEn ? "No logged hours during this week or the prior week." : "Sin horas registradas en esta semana ni en la anterior."}</td></tr>`;

    const habitRowsHtml = wData.habitMatrix.length ? wData.habitMatrix.map(h => `
      <div class="weekly-habit-row">
        <span class="synergy-lift-name" title="${App.Utils.escapeHtml(h.name)}">${App.Utils.escapeHtml(h.emoji)} ${App.Utils.escapeHtml(h.name)}</span>
        ${h.checks.map((ok, i) => `<span class="weekly-habit-dot ${ok ? "done" : ""}" title="${wData.days[i]?.shortDay || ""}">${ok ? "✓" : "·"}</span>`).join("")}
        <span style="font-weight:750;font-variant-numeric:tabular-nums;">${h.done}/${h.weeklyGoal} (${h.pct}%)</span>
      </div>
    `).join("") : `<div class="insights-empty-chart">${isEn ? "No habits configured." : "No hay hábitos configurados."}</div>`;

    const signalsHtml = wData.weeklySignals.length
      ? wData.weeklySignals.map(s => `<div class="weekly-signal-item">${App.Utils.escapeHtml(s)}</div>`).join("")
      : `<div class="insights-empty-chart">${isEn ? "Log hours or habits this week to generate weekly signals." : "Registra horas o hábitos esta semana para extraer señales."}</div>`;

    const recapItems = [
      ...wData.weekEvents.map(e => `<div class="weekly-log-item"><small>${App.Utils.escapeHtml(e.label)} · ${isEn ? "Event" : "Evento"}</small>${App.Utils.escapeHtml(e.text)}</div>`),
      ...wData.notesLog.map(n => `<div class="weekly-log-item"><small>${App.Utils.escapeHtml(n.label)} · ${isEn ? "Note" : "Nota"}</small>${App.Utils.escapeHtml(n.text)}</div>`),
      ...wData.nextWeekEvents.map(e => `<div class="weekly-log-item"><small>${App.Utils.escapeHtml(e.label)} · ${isEn ? "Next week" : "Próxima semana"}</small>${App.Utils.escapeHtml(e.text)}</div>`),
      ...wData.nextWeekTasks.map(t => `<div class="weekly-log-item"><small>${t.dueDate} · ${isEn ? "Upcoming task" : "Tarea próxima"}</small>${App.Utils.escapeHtml(t.text || t.title || "")}</div>`)
    ].slice(0, 8).join("");

    const studyPct = wData.totalHours > 0 ? Math.round((wData.studyHours / wData.totalHours) * 100) : 0;

    return `
      <!-- WEEK NAVIGATION BAR -->
      <section class="weekly-nav-bar" aria-label="${isEn ? "Week selector" : "Selector de semana"}">
        <div class="weekly-nav-controls">
          <button type="button" class="weekly-nav-btn" id="weeklyPrevBtn" data-week-key="${App.Utils.escapeHtml(prevKey)}" ${hasPrev ? "" : "disabled"} aria-label="${isEn ? "Previous week" : "Semana anterior"}">${svgIcon("chevronLeft")}</button>
          <select id="insightsWeekSelect" class="insights-period-select" aria-label="${isEn ? "Select week" : "Seleccionar semana"}">${weekOptions}</select>
          <button type="button" class="weekly-nav-btn" id="weeklyNextBtn" data-week-key="${App.Utils.escapeHtml(nextKey)}" ${hasNext ? "" : "disabled"} aria-label="${isEn ? "Next week" : "Semana siguiente"}">${svgIcon("chevronRight")}</button>
        </div>
        <div class="weekly-nav-controls">
          <button type="button" class="weekly-nav-btn" id="weeklyJumpPrevBtn" data-week-key="${App.Utils.escapeHtml(prevKey)}" ${hasPrev ? "" : "disabled"}>${isEn ? "Previous" : "Semana anterior"}</button>
          <button type="button" class="weekly-nav-btn" id="weeklyJumpCurrentBtn" data-week-key="${App.Utils.escapeHtml(weeks[weeks.length - 1]?.weekKey || "")}">${isEn ? "Latest week" : "Última semana"}</button>
        </div>
      </section>

      <!-- 6-KPI WEEKLY TELEMETRY STRIP -->
      <section class="analytics-telemetry-strip">
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Weekly Total" : "Total semanal"}</span>${formatDeltaPill(wData.deltaHours, (v) => App.Utils.formatTime(v))}</div>
          <div class="analytics-telemetry-val">${App.Utils.formatTime(wData.totalHours)}</div>
          <div class="analytics-telemetry-sub">${studyPct}% ${isEn ? "study" : "estudio"} · ${100 - studyPct}% hobbies</div>
        </div>
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Active Days" : "Días activos"}</span>${formatDeltaPill(wData.activeDays - wData.prevActiveDays)}</div>
          <div class="analytics-telemetry-val">${wData.activeDays}/7</div>
          <div class="analytics-telemetry-sub">${wData.dailyGoal > 0 ? `${wData.goalMetDays}/7 ${isEn ? "met goal" : "meta cumplida"}` : `${wData.totalBlocks} ${isEn ? "blocks" : "bloques"}`}</div>
        </div>
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Habit Rate" : "Adherencia hábitos"}</span>${formatDeltaPill(wData.habitsPct - wData.prevHabitsPct, null, "%")}</div>
          <div class="analytics-telemetry-val">${wData.habitsPct}%</div>
          <div class="analytics-telemetry-sub">${wData.habitsDone}/${wData.habitsTarget} ${isEn ? "checks" : "registros"}</div>
        </div>
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Mean Rating" : "Valoración media"}</span>${wData.avgRating > 0 && wData.prevAvgRating > 0 ? formatDeltaPill(Math.round((wData.avgRating - wData.prevAvgRating) * 10) / 10) : ""}</div>
          <div class="analytics-telemetry-val">${wData.avgRating > 0 ? `${wData.avgRating.toFixed(1)} ★` : "—"}</div>
          <div class="analytics-telemetry-sub">${wData.ratedDays}/7 ${isEn ? "rated days" : "días valorados"}</div>
        </div>
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Tasks Closed" : "Tareas cerradas"}</span>${formatDeltaPill(wData.tasksCompletedCount - wData.prevTasksCompletedCount)}</div>
          <div class="analytics-telemetry-val">${wData.tasksCompletedCount}</div>
          <div class="analytics-telemetry-sub">${wData.nextWeekTasks.length} ${isEn ? "due next week" : "para próxima sem."}</div>
        </div>
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Avg Session" : "Media por bloque"}</span></div>
          <div class="analytics-telemetry-val">${wData.totalBlocks > 0 ? App.Utils.formatTime(wData.avgBlockDuration) : "—"}</div>
          <div class="analytics-telemetry-sub">${wData.notesDays}/7 ${isEn ? "days with notes" : "días con notas"}</div>
        </div>
      </section>

      <!-- INTERACTIVE 7-DAY BREAKDOWN + INSPECTOR -->
      <section class="insights-card">
        <div class="insights-card-head flex-between">
          <div>
            <h3>${svgIcon("chart")} ${isEn ? `7-Day Breakdown (${wData.week.rangeLabel})` : `Desglose diario (${wData.week.rangeLabel})`}</h3>
            <p class="insights-card-subtitle">${isEn ? "Hover or select a day to inspect subjects, habits, rating, and notes" : "Pasa el cursor o pulsa un día para inspeccionar materias, hábitos, valoración y notas"}</p>
          </div>
        </div>
        <div class="weekly-day-grid" id="weeklyDayGrid">${dayColumnsHtml}</div>
        <div class="weekly-day-inspector" id="weeklyDayInspector">${renderWeeklyDayInspectorHtml(defaultInspectDay, isEn)}</div>
      </section>

      <!-- SUBJECT WOW DELTAS & 7-DAY HABIT MATRIX -->
      <section class="insights-grid-two">
        <article class="insights-card">
          <div class="insights-card-head">
            <h3>${svgIcon("book")} ${isEn ? "Subject & Hobby Week-over-Week" : "Variación por materia y hobby"}</h3>
            <p class="insights-card-subtitle">${isEn ? "Selected week vs previous week" : "Semana seleccionada frente a la semana anterior"}</p>
          </div>
          <div class="deep-table-scroll">
            <table class="subject-deep-table weekly-delta-table">
              <thead>
                <tr>
                  <th>${isEn ? "Area" : "Área"}</th>
                  <th>${isEn ? "Week" : "Semana"}</th>
                  <th>${isEn ? "Prev" : "Anterior"}</th>
                  <th>${isEn ? "Delta" : "Cambio"}</th>
                  <th>${isEn ? "Days" : "Días"}</th>
                </tr>
              </thead>
              <tbody>${itemRowsHtml}</tbody>
            </table>
          </div>
        </article>

        <article class="insights-card">
          <div class="insights-card-head">
            <h3>${svgIcon("check")} ${isEn ? "7-Day Habit Grid" : "Matriz semanal de hábitos"}</h3>
            <p class="insights-card-subtitle">${isEn ? "Daily checkmarks Mon–Sun and weekly target %" : "Registro diario de lunes a domingo y porcentaje sobre objetivo semanal"}</p>
          </div>
          <div class="weekly-habit-matrix">${habitRowsHtml}</div>
        </article>
      </section>

      <!-- WEEKLY SIGNALS & NOTES / LOOKAHEAD -->
      <section class="weekly-horizon-grid">
        <article class="insights-card">
          <div class="insights-card-head">
            <h3>${svgIcon("activity")} ${isEn ? "Weekly Signals" : "Lectura de la semana"}</h3>
            <p class="insights-card-subtitle">${isEn ? "Factual patterns extracted from this week's logs" : "Patrones cuantitativos extraídos de los registros de esta semana"}</p>
          </div>
          <div class="weekly-signal-list">${signalsHtml}</div>
        </article>

        <article class="insights-card">
          <div class="insights-card-head">
            <h3>${svgIcon("calendar")} ${isEn ? "Notes, Events & Next Week" : "Notas, eventos y próxima semana"}</h3>
            <p class="insights-card-subtitle">${isEn ? "Logged context and upcoming deadlines in the next 7 days" : "Contexto guardado y entregas o eventos de los próximos 7 días"}</p>
          </div>
          <div class="weekly-log-list">${recapItems || `<div class="insights-empty-chart">${isEn ? "No notes, events, or upcoming deadlines." : "Sin notas, eventos ni entregas próximas registradas."}</div>`}</div>
        </article>
      </section>
    `;
  }

  // --- RENDERIZADO DEL CUERPO DE HÁBITOS & TRACKER ---
  function renderTrackerDailyAdherenceSvg(series, isEn) {
    if (!series || !series.length) {
      return `<div class="insights-empty-chart">${isEn ? "No daily habit logs in this range." : "Sin registros diarios de hábitos en este periodo."}</div>`;
    }
    const width = 560, height = 180, padL = 32, padR = 12, padT = 16, padB = 26;
    const chartW = width - padL - padR, chartH = height - padT - padB;
    const colW = chartW / series.length;
    const barW = Math.max(3, Math.min(12, colW * 0.58));

    let bars = "";
    const maPts = [];
    series.forEach((pt, i) => {
      const xc = padL + i * colW + colW / 2;
      const h = (Math.min(100, pt.pct) / 100) * chartH;
      const y = padT + chartH - h;
      const maY = padT + chartH - (Math.min(100, pt.ma7) / 100) * chartH;
      maPts.push(`${xc.toFixed(1)},${maY.toFixed(1)}`);
      bars += `<rect x="${(xc - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1.5, h).toFixed(1)}" rx="2.5" fill="#10b981" fill-opacity="0.45"><title>${pt.key}: ${pt.done}/${pt.total} (${pt.pct}%)</title></rect>`;
    });

    return `
      <div class="chart-svg-container">
        <svg viewBox="0 0 ${width} ${height}" class="weekly-bars-svg" preserveAspectRatio="xMidYMid meet">
          <line x1="${padL}" y1="${padT}" x2="${width - padR}" y2="${padT}" stroke="var(--glass-border-subtle)" stroke-dasharray="3,3" />
          <line x1="${padL}" y1="${padT + chartH / 2}" x2="${width - padR}" y2="${padT + chartH / 2}" stroke="var(--glass-border-subtle)" stroke-dasharray="3,3" />
          <text x="${padL - 5}" y="${padT + 4}" fill="var(--muted)" font-size="9" text-anchor="end">100%</text>
          <text x="${padL - 5}" y="${padT + chartH / 2 + 3}" fill="var(--muted)" font-size="9" text-anchor="end">50%</text>
          ${bars}
          <polyline fill="none" stroke="#10b981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${maPts.join(" ")}" />
          <text x="${padL}" y="${height - 7}" fill="var(--muted)" font-size="9" text-anchor="start">${series[0]?.key?.slice(5) || ""}</text>
          <text x="${width - padR}" y="${height - 7}" fill="var(--muted)" font-size="9" text-anchor="end">${series[series.length - 1]?.key?.slice(5) || ""}</text>
        </svg>
      </div>
    `;
  }

  function renderTrackerDashboardHtml(tData) {
    const isEn = App.I18n?.getCurrentLanguage ? App.I18n.getCurrentLanguage() === "en" : false;
    if (tData.totalHabits === 0) {
      return `
        <div class="insights-card" style="text-align: center; padding: 50px 20px;">
          <h3 style="margin-bottom: 8px; justify-content: center;">${isEn ? "No habits configured yet" : "Aún no tienes hábitos configurados"}</h3>
          <p style="color: var(--muted); max-width: 460px; margin: 0 auto 20px auto; font-size: 0.92rem;">
            ${isEn ? "Add daily routines in the Tracker tab to unlock adherence analytics, streaks, and cross-domain synergy." : "Añade tus primeras rutinas en la pestaña Tracker para desbloquear adherencia, rachas y sinergia con estudio."}
          </p>
          <button type="button" class="primary-button" id="insightsGoToTrackerBtn">${isEn ? "Open Habits Tracker" : "Ir a Tracker de Hábitos"}</button>
        </div>
      `;
    }

    const tPract = tData.practicalMetrics || (App.Stats?.calculateTrackerPracticalMetrics ? App.Stats.calculateTrackerPracticalMetrics(App.State.state) : {
      consistency: { currentStreak: tData.avgStreak, recordStreak: tData.maxActiveStreak },
      velocity: { velocityWeekly: tData.curWeek ? tData.curWeek.checks : 0, targetWeekly: tData.totalHabits * 7, paceRatioPct: tData.adherenceRate },
      balance: { balanceScore: tData.adherenceRate, activeHabitsCount: tData.totalHabits },
      radar: { neglectedCount: tData.atRiskHabit ? 1 : 0, highestRiskSubject: tData.atRiskHabit?.name }
    });

    const tCOptimal = tPract.consistency.currentStreak >= 7;
    const tCBadge = tCOptimal ? (isEn ? "Optimal Streak" : "Racha óptima") : (tPract.consistency.currentStreak >= 1 ? (isEn ? "In Progress" : "En curso") : (isEn ? "Reset" : "Reinicio"));
    const tCBadgeClass = tCOptimal ? "badge-green" : (tPract.consistency.currentStreak >= 1 ? "badge-amber" : "badge-red");

    const tVOptimal = tPract.velocity.paceRatioPct >= 75;
    const tVBadge = tVOptimal ? (isEn ? "Optimal Pace" : "Ritmo óptimo") : (isEn ? "Pace Deficit" : "Déficit leve");
    const tVBadgeClass = tVOptimal ? "badge-green" : "badge-amber";

    const tBOptimal = tPract.balance.balanceScore >= 75;
    const tBBadge = tBOptimal ? (isEn ? "High Discipline" : "Alta constancia") : (tPract.balance.balanceScore >= 50 ? (isEn ? "In Progress" : "En curso") : (isEn ? "Low Frequency" : "Baja frecuencia"));
    const tBBadgeClass = tBOptimal ? "badge-green" : (tPract.balance.balanceScore >= 50 ? "badge-amber" : "badge-red");

    const tROptimal = tPract.radar.neglectedCount === 0;
    const tRBadge = tROptimal ? (isEn ? "Under Control" : "Bajo control") : `${tPract.radar.neglectedCount} ${isEn ? "at risk" : "en riesgo"}`;
    const tRBadgeClass = tROptimal ? "badge-green" : "badge-red";

    const impactRows = tData.habitsList.filter(h => h.studyHoursLift !== null).map(h => {
      const pos = h.studyHoursLift >= 0;
      const sign = pos ? "+" : "";
      const ratingNote = h.ratingLift !== null ? ` · ${h.ratingLift >= 0 ? "+" : ""}${h.ratingLift}★` : "";
      return `
        <div class="synergy-lift-row">
          <span class="synergy-lift-name">${App.Utils.escapeHtml(h.emoji)} ${App.Utils.escapeHtml(h.name)}</span>
          <span style="font-size:0.74rem;color:var(--muted);">${isEn ? "Focus lift" : "Efecto en horas"}</span>
          <span class="delta-pill ${pos ? "up" : "down"}">${sign}${App.Utils.formatTime(h.studyHoursLift)}${ratingNote}</span>
        </div>
      `;
    }).join("");

    const habitTableRows = tData.habitsList.map(h => {
      let badgeCls = "healthy", badgeLbl = isEn ? "Solid" : "Consolidado";
      if (h.adherencePct < 40) { badgeCls = "danger"; badgeLbl = isEn ? "At risk" : "En riesgo"; }
      else if (h.adherencePct < 70) { badgeCls = "warning"; badgeLbl = isEn ? "Building" : "En progreso"; }

      return `
        <tr>
          <td>
            <div class="subject-cell-title">
              <span>${App.Utils.escapeHtml(h.emoji || "•")}</span>
              <div>
                <strong>${App.Utils.escapeHtml(h.name)}</strong>
                <div style="font-size:0.71rem;color:var(--muted);">${isEn ? "Target" : "Objetivo"}: ${h.goal} d/mes</div>
              </div>
            </div>
          </td>
          <td><strong>${h.checks}</strong></td>
          <td>
            <div class="subject-goal-mini">
              <div class="subject-goal-track"><div class="subject-goal-fill" style="width:${Math.min(100, h.adherencePct)}%;background:#10b981;"></div></div>
              <span>${h.adherencePct}%</span>
            </div>
          </td>
          <td>${h.currentStreak}d <small style="color:var(--muted);">(máx ${h.maxStreak}d)</small></td>
          <td>${formatDeltaPill(h.trendDelta)}</td>
          <td>${h.weakestWeekday ? `${h.weakestWeekday.name} (${h.weakestWeekday.ratePct}%)` : "—"}</td>
          <td><span class="health-badge ${badgeCls}">${badgeLbl}</span></td>
        </tr>
      `;
    }).join("");

    return `
      <!-- KPI RIBBON TRACKER -->
      <section class="insights-kpi-ribbon practical-metrics-ribbon" aria-label="${isEn ? "Core Habit Practical Metrics" : "Indicadores Clave de Hábitos"}">
        <article class="insights-kpi-card practical-metric-card insights-clickable-card" data-metric-id="tracker-consistency" data-insight-type="tracker-consistency" tabindex="0" role="button">
          <div class="kpi-head">
            <span class="kpi-label">${isEn ? "Habit Consistency" : "Consistencia de rutinas"}</span>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span class="kpi-badge ${tCBadgeClass}">${tCBadge}</span>
              <span class="kpi-info-icon">${svgIcon("info")}</span>
            </div>
          </div>
          <div class="kpi-main-val"><span class="kpi-big-num">${tPract.consistency.currentStreak}</span><span class="kpi-denom">${isEn ? "days" : "días"}</span></div>
          <div class="kpi-progress-bar"><div class="kpi-progress-fill" style="width: ${Math.min(100, Math.round((tPract.consistency.currentStreak / Math.max(7, tPract.consistency.recordStreak || 7)) * 100))}%; background: #10b981;"></div></div>
          <span class="kpi-subtext">${isEn ? `Record ${tPract.consistency.recordStreak}d` : `Récord ${tPract.consistency.recordStreak}d`}</span>
        </article>

        <article class="insights-kpi-card practical-metric-card insights-clickable-card" data-metric-id="tracker-velocity" data-insight-type="tracker-velocity" tabindex="0" role="button">
          <div class="kpi-head">
            <span class="kpi-label">${isEn ? "Weekly Habit Velocity" : "Ritmo semanal de hábitos"}</span>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span class="kpi-badge ${tVBadgeClass}">${tVBadge}</span>
              <span class="kpi-info-icon">${svgIcon("info")}</span>
            </div>
          </div>
          <div class="kpi-main-val"><span class="kpi-big-num">${tPract.velocity.velocityWeekly}</span><span class="kpi-denom">${isEn ? "checks/wk" : "checks/sem"}</span></div>
          <div class="kpi-progress-bar"><div class="kpi-progress-fill" style="width: ${Math.min(100, tPract.velocity.paceRatioPct || 0)}%; background: ${tVOptimal ? "#10b981" : "#f59e0b"};"></div></div>
          <span class="kpi-subtext">${isEn ? `Target ${tPract.velocity.targetWeekly}/wk` : `Meta ${tPract.velocity.targetWeekly}/sem`}</span>
        </article>

        <article class="insights-kpi-card practical-metric-card insights-clickable-card" data-metric-id="tracker-balance" data-insight-type="tracker-balance" tabindex="0" role="button">
          <div class="kpi-head">
            <span class="kpi-label">${isEn ? "Routine Balance" : "Equilibrio de rutinas"}</span>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span class="kpi-badge ${tBBadgeClass}">${tBBadge}</span>
              <span class="kpi-info-icon">${svgIcon("info")}</span>
            </div>
          </div>
          <div class="kpi-main-val"><span class="kpi-big-num">${tPract.balance.balanceScore}%</span><span class="kpi-denom">${isEn ? "adherence" : "adherencia"}</span></div>
          <div class="kpi-progress-bar"><div class="kpi-progress-fill" style="width: ${Math.min(100, tPract.balance.balanceScore)}%; background: #06b6d4;"></div></div>
          <span class="kpi-subtext">${tPract.balance.activeHabitsCount} ${isEn ? "active habits" : "hábitos activos"}</span>
        </article>

        <article class="insights-kpi-card practical-metric-card insights-clickable-card" data-metric-id="tracker-radar" data-insight-type="tracker-radar" tabindex="0" role="button">
          <div class="kpi-head">
            <span class="kpi-label">${isEn ? "At-Risk Habits" : "Hábitos en riesgo"}</span>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span class="kpi-badge ${tRBadgeClass}">${tRBadge}</span>
              <span class="kpi-info-icon">${svgIcon("info")}</span>
            </div>
          </div>
          <div class="kpi-main-val"><span class="kpi-big-num">${tPract.radar.neglectedCount}</span><span class="kpi-denom">${isEn ? "at risk" : "en riesgo"}</span></div>
          <div class="kpi-progress-bar"><div class="kpi-progress-fill" style="width: ${Math.min(100, tPract.radar.neglectedCount * 33)}%; background: ${tROptimal ? "#10b981" : "#ef4444"};"></div></div>
          <span class="kpi-subtext">${tPract.radar.highestRiskSubject || (isEn ? "All routines running smoothly" : "Todas las rutinas al día")}</span>
        </article>
      </section>

      <!-- HABIT TELEMETRY STRIP -->
      <section class="analytics-telemetry-strip">
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Global Adherence" : "Adherencia global"}</span>${formatDeltaPill(tData.wowDeltaPct, null, "%")}</div>
          <div class="analytics-telemetry-val">${tData.adherenceRate}%</div>
          <div class="analytics-telemetry-sub">${tData.totalChecksDone}/${tData.totalScheduled} ${isEn ? "checks" : "registros"}</div>
        </div>
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Perfect Days (100%)" : "Días perfectos (100%)"}</span></div>
          <div class="analytics-telemetry-val">${tData.perfectDays}</div>
          <div class="analytics-telemetry-sub">${isEn ? "Zero days" : "Días en blanco"}: ${tData.zeroDays}</div>
        </div>
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Best Streak" : "Racha máxima"}</span></div>
          <div class="analytics-telemetry-val">${tData.maxActiveStreak}d</div>
          <div class="analytics-telemetry-sub">${isEn ? "Mean active" : "Media actual"}: ${tData.avgStreak}d</div>
        </div>
        <div class="analytics-telemetry-tile">
          <div class="analytics-telemetry-head"><span>${isEn ? "Best vs Weakest Day" : "Día más fuerte vs débil"}</span></div>
          <div class="analytics-telemetry-val">${tData.bestWeekday ? `${tData.bestWeekday.short} ${tData.bestWeekday.ratePct}%` : "—"}</div>
          <div class="analytics-telemetry-sub">${tData.weakestWeekday ? `${isEn ? "Lowest" : "Menor"}: ${tData.weakestWeekday.short} (${tData.weakestWeekday.ratePct}%)` : "—"}</div>
        </div>
      </section>

      <!-- DAILY ADHERENCE & WEEKLY BARS -->
      <section class="insights-grid-two">
        <article class="insights-card">
          <div class="insights-card-head">
            <h3>${svgIcon("activity")} ${isEn ? "Daily Adherence & 7-Day Average" : "Adherencia diaria y media móvil 7d"}</h3>
            <p class="insights-card-subtitle">${isEn ? "Daily completion % with 7-day rolling trend" : "Porcentaje de cumplimiento diario y tendencia de 7 días"}</p>
          </div>
          ${renderTrackerDailyAdherenceSvg(tData.dailyAdherenceSeries, isEn)}
        </article>

        <article class="insights-card insights-clickable-card" data-insight-type="tracker-weekly-bars" tabindex="0" role="button">
          <div class="insights-card-head">
            <h3>${svgIcon("chart")} ${isEn ? "Weekly Habit Volume" : "Volumen semanal de hábitos"}</h3>
            <p class="insights-card-subtitle">${isEn ? "Checks completed week over week" : "Hábitos completados semana tras semana"}</p>
          </div>
          ${renderTrackerWeeklyBarChartSvg(tData.weeksList, tData.totalHabits)}
        </article>
      </section>

      <!-- WEEKDAY DISTRIBUTION & CROSS-DOMAIN HABIT LIFT -->
      <section class="insights-grid-two">
        <article class="insights-card insights-clickable-card" data-insight-type="tracker-weekday" tabindex="0" role="button">
          <div class="insights-card-head">
            <h3>${svgIcon("calendar")} ${isEn ? "Compliance by Weekday" : "Cumplimiento por día de la semana"}</h3>
            <p class="insights-card-subtitle">${isEn ? "Total checks across Monday through Sunday" : "Distribución acumulada de lunes a domingo"}</p>
          </div>
          ${renderTrackerWeekdayDistribution(tData.weekdayTotals)}
        </article>

        <article class="insights-card">
          <div class="insights-card-head">
            <h3>${svgIcon("zap")} ${isEn ? "Habit Impact on Study & Mood" : "Impacto de cada hábito en estudio y ánimo"}</h3>
            <p class="insights-card-subtitle">${isEn ? "Average daily hours & rating delta on days checked vs missed" : "Diferencia media de horas y valoración entre días cumplidos y omitidos"}</p>
          </div>
          <div class="synergy-lift-list">${impactRows || `<div class="insights-empty-chart">${isEn ? "Needs ≥2 checked and ≥2 missed days per habit." : "Requiere al menos 2 días marcados y 2 sin marcar por hábito."}</div>`}</div>
        </article>
      </section>

      <!-- HABIT HEALTH MATRIX -->
      <section class="insights-card insights-clickable-card" data-insight-type="tracker-health" tabindex="0" role="button">
        <div class="insights-card-head">
          <h3>${svgIcon("check")} ${isEn ? "Habit Health Matrix" : "Matriz detallada de hábitos"}</h3>
          <p class="insights-card-subtitle">${isEn ? "Uncapped adherence %, streaks, 7-day trend, and weakest weekday" : "Adherencia real sin tope, rachas, tendencia 7d y día más flojo"}</p>
        </div>
        <div class="deep-table-scroll">
          <table class="subject-deep-table">
            <thead>
              <tr>
                <th>${isEn ? "Habit" : "Hábito"}</th>
                <th>${isEn ? "Checks" : "Registros"}</th>
                <th>${isEn ? "Adherence" : "Adherencia"}</th>
                <th>${isEn ? "Streak" : "Racha"}</th>
                <th>${isEn ? "7d Trend" : "Tendencia 7d"}</th>
                <th>${isEn ? "Weakest Day" : "Día débil"}</th>
                <th>${isEn ? "Status" : "Estado"}</th>
              </tr>
            </thead>
            <tbody>${habitTableRows}</tbody>
          </table>
        </div>
      </section>
    `;
  }

  // --- RENDERIZADO GLOBAL DEL INFORME AVANZADO (ESTUDIO, SEMANAL & TRACKER) ---
  function renderInsightsDashboard() {
    const container = document.getElementById("insightsDashboardContainer");
    if (!container) return;

    const keys = getFilteredRangeKeys();
    const data = calculateDashboardData(keys);
    const tData = calculateTrackerDashboardData(keys);
    const wData = activeInsightsCategory === "weekly" ? calculateWeeklyReportData(selectedWeekKey) : null;

    const isEn = App.I18n?.getCurrentLanguage ? App.I18n.getCurrentLanguage() === "en" : false;
    let tierText = isEn ? "In Development" : "En desarrollo";
    let tierColor = "#94a3b8";
    if (data.globalScore >= 90) { tierText = isEn ? "Elite" : "Élite"; tierColor = "var(--accent)"; }
    else if (data.globalScore >= 75) { tierText = isEn ? "Consistent" : "Consistente"; tierColor = "#10b981"; }
    else if (data.globalScore >= 55) { tierText = isEn ? "Good Pace" : "Buen ritmo"; tierColor = "#06b6d4"; }
    else if (data.globalScore >= 35) { tierText = isEn ? "Building" : "En desarrollo"; tierColor = "#f59e0b"; }

    const wowPositive = data.wowDeltaHours >= 0;
    const wowDeltaText = `${wowPositive ? "+" : ""}${App.Utils.formatTime(data.wowDeltaHours)}`;
    const wowPctText = `${wowPositive ? "+" : ""}${data.wowDeltaPct}%`;

    const allPeriods = App.State.academicPeriods || [];
    const periodsOptionsHtml = allPeriods.map(p => `
      <option value="${App.Utils.escapeHtml(p.id)}" ${data.currentPeriod && data.currentPeriod.id === p.id && selectedPeriodId !== "all" ? "selected" : ""}>
        ${App.Utils.escapeHtml(p.name)}
      </option>
    `).join("");

    let subtitleText = isEn
      ? "Deep multi-source analysis of study volume, distribution, mood, tasks, and habit synergy"
      : "Análisis integral de volumen, dispersión, estado anímico, tareas y sinergia con hábitos";
    if (activeInsightsCategory === "weekly") {
      subtitleText = isEn
        ? "Day-by-day weekly audit, week-over-week deltas, habits grid, and next-week horizon"
        : "Auditoría semanal día a día, variaciones respecto a la semana previa, hábitos y horizonte";
    } else if (activeInsightsCategory === "tracker") {
      subtitleText = isEn
        ? "Routine adherence, uninterrupted streaks, weekday consistency, and cross-domain impact"
        : "Adherencia real a rutinas, rachas, consistencia por día e impacto en tu enfoque";
    }

    container.innerHTML = `
      <header class="insights-header">
        <div class="insights-title-group">
          <div class="insights-category-switch-pills" role="tablist" aria-label="${isEn ? "Analysis category" : "Categoría de análisis"}">
            <button type="button" class="insights-category-pill ${activeInsightsCategory === "study" ? "active" : ""}" data-insights-category="study">
              ${svgIcon("chart")} <span>${isEn ? "Study & Stats" : "Estudio y métricas"}</span>
            </button>
            <button type="button" class="insights-category-pill ${activeInsightsCategory === "weekly" ? "active" : ""}" data-insights-category="weekly">
              ${svgIcon("calendar")} <span>${isEn ? "Weekly Report" : "Informe semanal"}</span>
            </button>
            <button type="button" class="insights-category-pill ${activeInsightsCategory === "tracker" ? "active" : ""}" data-insights-category="tracker">
              ${svgIcon("check")} <span>${isEn ? "Habits & Tracker" : "Hábitos y tracker"}</span>
            </button>
          </div>

          <div class="insights-badge-row" style="margin-top: 10px;">
            <span class="insights-eyebrow-badge">${activeInsightsCategory === "weekly" ? (isEn ? "Weekly Audit" : "Informe semanal") : (isEn ? "Analytics" : "Analítica avanzada")}</span>
            ${activeInsightsCategory === "study" ? `
              <select id="insightsPeriodSelect" class="insights-period-select" aria-label="${isEn ? "Select academic period" : "Seleccionar periodo académico"}">
                <option value="auto" ${selectedPeriodId === "auto" ? "selected" : ""}>${isEn ? "Current Academic Period" : "Periodo actual automático"}</option>
                <option value="all" ${selectedPeriodId === "all" ? "selected" : ""}>${isEn ? "All History" : "Todo el historial"}</option>
                ${periodsOptionsHtml}
              </select>
            ` : ""}
          </div>
          <h1 class="insights-main-title">${activeInsightsCategory === "weekly" ? (isEn ? "Weekly Report" : "Informe Semanal") : (isEn ? "Performance & Telemetry" : "Rendimiento y Telemetría")}</h1>
          <p class="insights-subtitle">${subtitleText}</p>
        </div>

        ${activeInsightsCategory !== "weekly" ? `
          <div class="insights-controls">
            <div class="insights-filter-group" role="group" aria-label="${isEn ? "Analysis range" : "Rango de análisis"}">
              <button type="button" class="insights-filter-btn ${currentFilter === "current" ? "active" : ""}" data-filter="current">${isEn ? "Selected Period" : "Periodo"}</button>
              <button type="button" class="insights-filter-btn ${currentFilter === "last30" ? "active" : ""}" data-filter="last30">${isEn ? "Last 30d" : "30 días"}</button>
              <button type="button" class="insights-filter-btn ${currentFilter === "last8w" ? "active" : ""}" data-filter="last8w">${isEn ? "Last 8w" : "8 semanas"}</button>
              <button type="button" class="insights-filter-btn ${currentFilter === "all" ? "active" : ""}" data-filter="all">${isEn ? "All" : "Todo"}</button>
            </div>
          </div>
        ` : ""}
      </header>

      ${activeInsightsCategory === "weekly"
        ? renderWeeklyReportHtml(wData)
        : (activeInsightsCategory === "tracker"
          ? renderTrackerDashboardHtml(tData)
          : renderStudyDashboardHtml(data, tierText, tierColor, wowPositive, wowDeltaText, wowPctText))
      }
    `;

    // Hook category switch pills
    container.querySelectorAll(".insights-category-pill").forEach(pill => {
      pill.addEventListener("click", () => {
        const cat = pill.getAttribute("data-insights-category");
        if (cat) setInsightsCategory(cat);
      });
    });

    // Hook filter buttons
    container.querySelectorAll(".insights-filter-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const filter = btn.getAttribute("data-filter");
        if (filter) setInsightsFilter(filter);
      });
    });

    // Hook academic period select (if present)
    const periodSelect = document.getElementById("insightsPeriodSelect");
    if (periodSelect) {
      periodSelect.addEventListener("change", (e) => {
        setSelectedPeriod(e.target.value);
      });
    }

    // Hook Weekly Report navigation and interactive day inspector
    if (wData) {
      const weekSelect = document.getElementById("insightsWeekSelect");
      if (weekSelect) {
        weekSelect.addEventListener("change", (e) => setSelectedWeek(e.target.value));
      }
      ["weeklyPrevBtn", "weeklyNextBtn", "weeklyJumpPrevBtn", "weeklyJumpCurrentBtn"].forEach(btnId => {
        const btn = document.getElementById(btnId);
        if (btn) {
          btn.addEventListener("click", () => {
            const wk = btn.getAttribute("data-week-key");
            if (wk) setSelectedWeek(wk);
          });
        }
      });

      const inspectorEl = document.getElementById("weeklyDayInspector");
      const dayCols = container.querySelectorAll(".weekly-day-col[data-weekly-day]");
      const activateDayCol = (col) => {
        const dateKey = col.getAttribute("data-weekly-day");
        const dayObj = wData.days.find(d => d.dateKey === dateKey);
        if (!dayObj || !inspectorEl) return;
        dayCols.forEach(c => c.classList.toggle("active", c === col));
        inspectorEl.innerHTML = renderWeeklyDayInspectorHtml(dayObj, isEn);
      };
      dayCols.forEach(col => {
        col.addEventListener("mouseenter", () => activateDayCol(col));
        col.addEventListener("click", () => activateDayCol(col));
        col.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            activateDayCol(col);
          }
        });
      });
    }

    // Hook quick button to Goals in Settings
    const goToGoalsBtn = document.getElementById("insightsGoToGoalsBtn");
    if (goToGoalsBtn) {
      goToGoalsBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (App.Settings && typeof App.Settings.openSettingsToGoals === "function") {
          App.Settings.openSettingsToGoals();
        }
      });
    }

    // Hook jump to tracker from empty habits state
    const goToTrackerBtn = document.getElementById("insightsGoToTrackerBtn");
    if (goToTrackerBtn) {
      goToTrackerBtn.addEventListener("click", () => {
        if (App.Tracker && typeof App.Tracker.switchView === "function") {
          App.Tracker.switchView("checklist");
        }
      });
    }

    // Hook practical metrics cards click and keyboard events to open #metricDetailsModal
    container.querySelectorAll("[data-metric-id]").forEach(card => {
      const metricId = card.getAttribute("data-metric-id");
      if (!metricId) return;
      const handleOpen = (e) => {
        if (e.target.closest("button") || e.target.closest("select")) return;
        if (App.Stats && typeof App.Stats.openMetricDetails === "function") {
          App.Stats.openMetricDetails(metricId);
        } else if (typeof openMetricDetailsModal === "function") {
          openMetricDetailsModal(metricId);
        }
      };
      card.addEventListener("click", handleOpen);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleOpen(e);
        }
      });
    });

    // Hook card click events to open Detail Modal for other clickable cards
    container.querySelectorAll(".insights-clickable-card:not([data-metric-id])").forEach(card => {
      const type = card.getAttribute("data-insight-type");
      if (type) {
        const handleOpen = (e) => {
          if (e.target.closest("button") || e.target.closest("select")) return;
          openInsightsDetailModal(type, type.startsWith("tracker-") ? tData : data);
        };
        card.addEventListener("click", handleOpen);
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            if (e.target.closest("button") || e.target.closest("select")) return;
            e.preventDefault();
            handleOpen(e);
          }
        });
      }
    });

    // Hook hover over weekly chart bars to update status strip dynamically
    const statusStrip = document.getElementById("weeklyChartStatusStrip");
    container.querySelectorAll(".study-bar-group, .chart-bar-group:not(.tracker-bar-group)").forEach(group => {
      group.addEventListener("mouseenter", () => {
        if (!statusStrip) return;
        const total = group.getAttribute("data-week-total");
        const study = group.getAttribute("data-week-study");
        const tracks = group.getAttribute("data-week-tracks");
        const range = group.getAttribute("data-week-range");
        if (total && range) {
          statusStrip.innerHTML = `<span>Semana <strong>${range}</strong>: <strong>${total}</strong> totales (${study} estudio · ${tracks} hobbies).</span>`;
        }
      });
    });

    const trackerStatusStrip = document.getElementById("trackerWeeklyChartStatusStrip");
    container.querySelectorAll(".tracker-bar-group").forEach(group => {
      group.addEventListener("mouseenter", () => {
        if (!trackerStatusStrip) return;
        const checks = group.getAttribute("data-week-checks");
        const range = group.getAttribute("data-week-range");
        if (checks && range) {
          trackerStatusStrip.innerHTML = `<span>Semana <strong>${range}</strong>: <strong>${checks}</strong> hábitos completados.</span>`;
        }
      });
    });
  }

  // --- API PRÁCTICA DE MÉTRICAS PARA MILESTONE 2 ---
  function calculateStudyPracticalMetrics(state = App.State?.state) {
    const keys = App.Stats?.getStatsRangeKeys ? App.Stats.getStatsRangeKeys() : (state?.days ? Object.keys(state.days).sort() : []);
    const currentPeriod = getActiveAcademicPeriod();
    const activeSubjects = App.State?.subjects || [];
    const activeTracks = App.State?.EXTRA_TRACKS || [];
    const isHobbyMode = (currentPeriod && activeSubjects.length === 0);
    const endKey = keys[keys.length - 1] || App.Utils.getTodayDateKey();
    const dailyGoal = Number(state?.settings?.dailyGoal) || 0;

    let totalStudy = 0;
    let totalHours = 0;
    const totalsBySubject = {};
    const totalsByTrack = {};
    activeSubjects.forEach(s => totalsBySubject[s.name] = 0);
    activeTracks.forEach(t => totalsByTrack[t.key] = 0);

    keys.forEach(k => {
      const day = App.DayPanel?.ensureDay ? App.DayPanel.ensureDay(k) : (state?.days?.[k] || {});
      let sH = 0;
      let tH = 0;
      activeSubjects.forEach(s => {
        const h = Number(day.subjects?.[s.name]) || 0;
        totalsBySubject[s.name] = (totalsBySubject[s.name] || 0) + h;
        sH += h;
      });
      activeTracks.forEach(t => {
        const h = Number(day.extra?.[t.key]) || Number(day[t.key]) || 0;
        totalsByTrack[t.key] = (totalsByTrack[t.key] || 0) + h;
        tH += h;
      });
      totalStudy += sH;
      totalHours += (sH + tH);
    });

    const streakMetrics = App.Stats?.calculateStreakMetrics
      ? App.Stats.calculateStreakMetrics(keys, endKey, isHobbyMode, dailyGoal)
      : { currentStreak: 0, recordStreak: 0, history14d: [] };
    const velocityMetrics = App.Stats?.calculateStudyVelocity
      ? App.Stats.calculateStudyVelocity(keys, activeSubjects, currentPeriod, endKey)
      : { velocityWeekly: 0, targetWeekly: dailyGoal * 7, paceRatioPct: 100, projectedHoursCourse: 0 };
    const balanceMetrics = App.Stats?.calculateLifeBalance
      ? App.Stats.calculateLifeBalance(totalStudy, totalsByTrack, totalHours)
      : { lbiScore: 70, studyRatioPct: 70, tracksRatioPct: 30, status: "optimal" };
    const radarMetrics = App.Stats?.calculateSubjectRadar
      ? App.Stats.calculateSubjectRadar(activeSubjects, totalsBySubject, keys, endKey)
      : { neglectedCount: 0, highestRiskScore: 0, alertCount: 0, highestRiskSubject: null };

    return {
      consistency: streakMetrics,
      rhythm: velocityMetrics,
      velocity: velocityMetrics,
      balance: balanceMetrics,
      neglected: radarMetrics,
      radar: radarMetrics
    };
  }

  function calculateTrackerPracticalMetricsWrapper(state = App.State?.state) {
    const raw = App.Stats?.calculateTrackerPracticalMetrics
      ? App.Stats.calculateTrackerPracticalMetrics(state)
      : {
          consistency: { currentStreak: 0, recordStreak: 0 },
          velocity: { velocityWeekly: 0, targetWeekly: 0, paceRatioPct: 0 },
          balance: { balanceScore: 0, activeHabitsCount: 0 },
          radar: { neglectedCount: 0, highestRiskSubject: null }
        };

    return {
      consistency: raw.consistency,
      rhythm: raw.velocity,
      velocity: raw.velocity,
      balance: raw.balance,
      neglected: raw.radar,
      radar: raw.radar
    };
  }

  function openMetricDetailsModal(metricKey, mode = "study") {
    if (App.Stats && typeof App.Stats.openMetricDetails === "function") {
      App.Stats.openMetricDetails(metricKey, { mode });
    }
  }

  // Hook global modal close triggers
  document.addEventListener("DOMContentLoaded", () => {
    const closeBtn = document.getElementById("insightsDetailCloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeInsightsDetailModal);

    const backdrop = document.querySelector("[data-close-insights-detail]");
    if (backdrop) backdrop.addEventListener("click", closeInsightsDetailModal);
  });

  // Also bind immediately in case DOM is already ready
  const closeBtn = document.getElementById("insightsDetailCloseBtn");
  if (closeBtn) closeBtn.addEventListener("click", closeInsightsDetailModal);
  const backdrop = document.querySelector("[data-close-insights-detail]");
  if (backdrop) backdrop.addEventListener("click", closeInsightsDetailModal);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeInsightsDetailModal();
  });

  Object.defineProperties(window.App.Insights, {
    renderInsightsDashboard: { get: () => renderInsightsDashboard, set: (v) => renderInsightsDashboard = v, enumerable: true },
    setInsightsFilter: { get: () => setInsightsFilter, set: (v) => setInsightsFilter = v, enumerable: true },
    setSelectedPeriod: { get: () => setSelectedPeriod, set: (v) => setSelectedPeriod = v, enumerable: true },
    setInsightsCategory: { get: () => setInsightsCategory, set: (v) => setInsightsCategory = v, enumerable: true },
    setSelectedWeek: { get: () => setSelectedWeek, set: (v) => setSelectedWeek = v, enumerable: true },
    calculateDashboardData: { get: () => calculateDashboardData, set: (v) => calculateDashboardData = v, enumerable: true },
    calculateTrackerDashboardData: { get: () => calculateTrackerDashboardData, set: (v) => calculateTrackerDashboardData = v, enumerable: true },
    calculateWeeklyReportData: { get: () => calculateWeeklyReportData, set: (v) => calculateWeeklyReportData = v, enumerable: true },
    calculateStudyPracticalMetrics: { get: () => calculateStudyPracticalMetrics, set: (v) => calculateStudyPracticalMetrics = v, enumerable: true },
    calculateTrackerPracticalMetrics: { get: () => calculateTrackerPracticalMetricsWrapper, set: (v) => calculateTrackerPracticalMetricsWrapper = v, enumerable: true },
    openMetricDetailsModal: { get: () => openMetricDetailsModal, set: (v) => openMetricDetailsModal = v, enumerable: true },
    openInsightsDetailModal: { get: () => openInsightsDetailModal, set: (v) => openInsightsDetailModal = v, enumerable: true },
    closeInsightsDetailModal: { get: () => closeInsightsDetailModal, set: (v) => closeInsightsDetailModal = v, enumerable: true }
  });
})();
