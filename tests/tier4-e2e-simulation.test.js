/**
 * tests/tier4-e2e-simulation.test.js
 * 
 * Tier 4: Real-World E2E Simulation Scenarios
 * Opaque-box automated interaction tests simulating actual user actions across:
 * - Scenario 1: Monday Week Transition Workflow (F1, F2, F4, F6)
 * - Scenario 2: Enriched Modal Deep Dive & Tab Switching (F1, F3, F4, F5)
 * - Scenario 3: Instant English/Spanish Locale Toggle (F1, F4, F5, F6, F11)
 * - Scenario 4: Complete 5-Step Tutorial Onboarding Lifecycle (F7, F8, F9, F10, F11)
 * - Scenario 5: Mid-Tour Active Interaction & Clean Recovery (F8, F9, F10, F11)
 * - Scenario 6: Heavy Time Logging & Habit Streak Preservation (State Integrity)
 */

const { test, describe } = require('node:test');
const assert = require('node:assert');
const { setupFullApp } = require('./harness/browser-env.js');

describe('Tier 4: Real-World E2E Simulation Scenarios', () => {

  // =========================================================================
  // SCENARIO 1: MONDAY WEEK TRANSITION WORKFLOW
  // =========================================================================

  test('Scenario 1: Monday Week Transition Workflow updates quote and weekly dynamic', () => {
    const { App, document, teardown } = setupFullApp();

    // 1. User selects Sunday 2026-10-25 (ISO Week 43)
    App.State.selectedDate = '2026-10-25';
    if (App.DayPanel?.renderDailyQuote) {
      App.DayPanel.renderDailyQuote();
    }

    const card = document.getElementById('dailyQuoteCard');
    const quoteText = document.getElementById('dailyQuoteText');
    const quoteAuthor = document.getElementById('dailyQuoteAuthor');

    assert.ok(card, '#dailyQuoteCard should exist');
    assert.strictEqual(card.style.display, 'flex', 'Card should be visible');
    assert.ok(quoteText.textContent.length > 0, 'Sunday quote text should be rendered');
    const sundayText = quoteText.textContent;
    const sundayAuthor = quoteAuthor.textContent;

    // 2. User navigates to Monday 2026-10-26 (ISO Week 44)
    App.State.selectedDate = '2026-10-26';
    if (App.DayPanel?.renderDailyQuote) {
      App.DayPanel.renderDailyQuote();
    }

    const mondayText = quoteText.textContent;
    const mondayAuthor = quoteAuthor.textContent;

    // Assert daily quote text rotated on Monday
    assert.notStrictEqual(sundayText, mondayText, 'Quote text must rotate between Sunday and Monday');

    // Assert weekly focus dynamic updated to Week 44
    const mondayQuoteData = App.I18n.getDailyQuote('2026-10-26');
    assert.strictEqual(mondayQuoteData.weeklyDynamic.week, 44, 'Should transition to Week 44');

    // 3. User navigates to Tuesday 2026-10-27 (Same week, ISO Week 44)
    App.State.selectedDate = '2026-10-27';
    if (App.DayPanel?.renderDailyQuote) {
      App.DayPanel.renderDailyQuote();
    }

    const tuesdayQuoteData = App.I18n.getDailyQuote('2026-10-27');
    assert.strictEqual(tuesdayQuoteData.weeklyDynamic.week, 44, 'Should remain in Week 44 on Tuesday');
    assert.strictEqual(
      tuesdayQuoteData.weeklyDynamic.title,
      mondayQuoteData.weeklyDynamic.title,
      'Weekly dynamic title must be identical from Monday to Tuesday'
    );

    teardown();
  });

  // =========================================================================
  // SCENARIO 2: ENRICHED MODAL DEEP DIVE & TAB SWITCHING
  // =========================================================================

  test('Scenario 2: Clicking daily quote card opens enriched modal with full author & dynamic details', () => {
    const { App, document, teardown } = setupFullApp();

    App.State.selectedDate = '2026-10-26';
    if (App.DayPanel?.renderDailyQuote) {
      App.DayPanel.renderDailyQuote();
    }

    const card = document.getElementById('dailyQuoteCard');
    const modal = document.getElementById('dailyQuoteDetailsModal');
    const closeBtn = document.getElementById('dailyQuoteDetailsCloseBtn');

    assert.ok(modal, '#dailyQuoteDetailsModal should exist');
    assert.strictEqual(modal.hidden, true, 'Modal should initially be hidden');

    // 1. Simulate user clicking the daily quote card
    card.click();

    // 2. Assert modal opens
    assert.strictEqual(modal.hidden, false, 'Modal should be visible after card click');

    // 3. Assert modal fields populated
    const detailsText = document.getElementById('dailyQuoteDetailsText');
    const detailsAuthor = document.getElementById('dailyQuoteDetailsAuthor');
    const detailsBio = document.getElementById('dailyQuoteDetailsBio');
    const detailsWorks = document.getElementById('dailyQuoteDetailsWorks');
    const detailsPeriod = document.getElementById('dailyQuoteDetailsPeriod');

    assert.ok(detailsText && detailsText.textContent.length > 0, 'Modal quote text should be populated');
    assert.ok(detailsAuthor && detailsAuthor.textContent.length > 0, 'Modal author should be populated');
    assert.ok(detailsBio && detailsBio.textContent.length > 0, 'Modal bio should be populated');
    assert.ok(detailsWorks && detailsWorks.textContent.length > 0, 'Modal works should be populated');
    assert.ok(detailsPeriod && detailsPeriod.textContent.length > 0, 'Modal period should be populated');

    // 4. Check for weekly dynamic content in modal if implemented
    const dynamicWhyEl = document.getElementById('dailyQuoteDynamicWhy');
    const dynamicHowEl = document.getElementById('dailyQuoteDynamicHow');
    if (dynamicWhyEl) {
      assert.ok(dynamicWhyEl.textContent.length > 0, 'Modal weekly dynamic why should be populated');
    }
    if (dynamicHowEl) {
      assert.ok(dynamicHowEl.textContent.length > 0, 'Modal weekly dynamic how should be populated');
    }

    // 5. Simulate clicking close button
    if (closeBtn) {
      closeBtn.click();
      assert.strictEqual(modal.hidden, true, 'Modal should be hidden after close button click');
    }

    teardown();
  });

  // =========================================================================
  // SCENARIO 3: INSTANT ENGLISH / SPANISH LOCALE TOGGLE
  // =========================================================================

  test('Scenario 3: Instant English/Spanish Locale Toggle updates both card and modal texts immediately', () => {
    const { App, document, teardown } = setupFullApp();

    App.State.selectedDate = '2026-10-26';
    App.I18n.setLanguage('es');
    if (App.DayPanel?.renderDailyQuote) {
      App.DayPanel.renderDailyQuote();
    }

    const card = document.getElementById('dailyQuoteCard');
    const quoteText = document.getElementById('dailyQuoteText');
    const quoteAuthor = document.getElementById('dailyQuoteAuthor');

    const spanishCardText = quoteText.textContent;
    const spanishAuthorText = quoteAuthor.textContent;

    // 1. Switch language to English
    App.I18n.setLanguage('en');
    if (App.DayPanel?.renderDailyQuote) {
      App.DayPanel.renderDailyQuote();
    }

    const englishCardText = quoteText.textContent;
    const englishAuthorText = quoteAuthor.textContent;

    assert.notStrictEqual(spanishCardText, englishCardText, 'Card quote text should update to English');
    assert.strictEqual(App.State.state.settings.language, 'en', 'Settings language should be en');

    // 2. Open modal in English
    card.click();
    const detailsText = document.getElementById('dailyQuoteDetailsText');
    assert.ok(detailsText.textContent.length > 0, 'Modal should render quote in English');

    // 3. Switch language back to Spanish
    App.I18n.setLanguage('es');
    if (App.DayPanel?.renderDailyQuote) {
      App.DayPanel.renderDailyQuote();
    }

    assert.strictEqual(quoteText.textContent, spanishCardText, 'Card quote text should revert to Spanish');
    assert.strictEqual(App.State.state.settings.language, 'es', 'Settings language should be es');

    teardown();
  });

  // =========================================================================
  // SCENARIO 4: COMPLETE 6-STEP TUTORIAL ONBOARDING LIFECYCLE
  // =========================================================================

  test('Scenario 4: Complete 6-Step Tutorial Onboarding Lifecycle navigates views, supports demo switch, and hides banner', () => {
    const { App, document, localStorage, teardown } = setupFullApp();

    const banner = document.getElementById('onboardingTutorialBanner');
    assert.ok(banner, '#onboardingTutorialBanner should exist');

    const startFn = typeof App.Tutorial?.start === 'function'
      ? () => App.Tutorial.start()
      : () => App.Tutorial.startTour(0);

    // 1. Launch tutorial
    startFn();

    // 2. Assert tour active classes and banner hiding
    assert.ok(
      document.body.classList.contains('tour-active'),
      'body should have tour-active class'
    );
    assert.strictEqual(banner.hidden, true, 'Welcome banner should hide while tour is active');

    const overlay = document.getElementById('guidedTourOverlay');
    assert.ok(overlay, '#guidedTourOverlay should be present in DOM');
    const callout = document.getElementById('guidedTourCallout');
    const tipsList = document.getElementById('guidedTourTips');
    const actionBox = document.getElementById('guidedTourActionBox');
    const demoBtn = document.getElementById('guidedTourSwitchDemoBtn');

    // Step 1 -> Step 2 (Day Panel) -> Step 3 (Subjects) -> Step 4 (Tracker)
    App.Tutorial.nextStep();
    assert.ok(tipsList && tipsList.children.length >= 2, 'Step 2 should render practical tips');
    App.Tutorial.nextStep();
    App.Tutorial.nextStep();

    // Step 5 (Profile Analytics + Demo button)
    App.Tutorial.nextStep();
    assert.strictEqual(actionBox.style.display, 'flex', 'Step 5 should expose Demo Profile switch button');
    if (demoBtn) {
      demoBtn.click();
      assert.strictEqual(App.Storage.getActiveProfileId(), 'demo', 'Clicking demo button should switch to demo profile');
      demoBtn.click();
      assert.notStrictEqual(App.Storage.getActiveProfileId(), 'demo', 'Clicking button again should return to user profile');
    }

    // Step 6 (Settings Storage + browser storage warning callout)
    App.Tutorial.nextStep();
    assert.strictEqual(callout.hidden, false, 'Step 6 must display browser storage warning callout');

    // Step backward to Step 5
    App.Tutorial.prevStep();
    assert.strictEqual(callout.hidden, true, 'Callout should hide when stepping back to Step 5');

    // Finish / End tour
    App.Tutorial.endTour();

    // Assert clean teardown
    assert.strictEqual(
      document.body.classList.contains('tour-active'),
      false,
      'tour-active class should be removed on tour end'
    );
    assert.strictEqual(App.Tutorial.isCompleted(), true, 'isCompleted() should return true after tour completion');
    assert.strictEqual(localStorage.getItem('log_calendar_tour_completed'), 'true');
    assert.strictEqual(banner.hidden, true, 'Welcome banner must remain hidden after completing tour');

    teardown();
  });

  test('Scenario 4b: Welcome banner "No mostrar nunca más" persists opt-out across reloads', () => {
    const { App, document, localStorage, teardown } = setupFullApp();

    const banner = document.getElementById('onboardingTutorialBanner');
    const neverBtn = document.getElementById('onboardingNeverShowBtn');
    assert.ok(banner && neverBtn, 'Welcome banner and opt-out button must exist');

    App.Tutorial.initWelcomePrompt();
    App.Tutorial.resetWelcomePrompt();
    assert.strictEqual(banner.hidden, false, 'Welcome banner should appear on first visit');

    neverBtn.click();
    assert.strictEqual(banner.hidden, true, 'Welcome banner should hide immediately when opt-out is clicked');
    assert.strictEqual(localStorage.getItem('log_calendar_tour_prompt_dismissed'), 'true');

    // Simulate reload check
    App.Tutorial.renderWelcomePrompt();
    assert.strictEqual(banner.hidden, true, 'Welcome banner must stay hidden after reload');

    teardown();
  });

  // =========================================================================
  // SCENARIO 5: MID-TOUR ACTIVE INTERACTION & RECOVERY
  // =========================================================================

  test('Scenario 5: Mid-Tour Active Interaction & Clean Recovery', () => {
    const { App, document, teardown } = setupFullApp();

    const startFn = typeof App.Tutorial?.start === 'function'
      ? () => App.Tutorial.start()
      : () => App.Tutorial.startTour(0);

    startFn();

    // Check tour overlay and card
    const overlay = document.getElementById('guidedTourOverlay');
    const card = document.getElementById('guidedTourCard');
    const closeBtn = document.getElementById('guidedTourCloseBtn');

    assert.ok(overlay, 'Overlay must exist');
    assert.ok(card, 'Tour card must exist');

    // Simulate clicking close button
    if (closeBtn) {
      closeBtn.click();
      assert.strictEqual(
        document.body.classList.contains('tour-active'),
        false,
        'Close button click must cleanly terminate the tour'
      );
    } else {
      App.Tutorial.endTour();
    }

    teardown();
  });

  // =========================================================================
  // SCENARIO 6: HEAVY TIME LOGGING & HABIT STREAK PRESERVATION
  // =========================================================================

  test('Scenario 6: Heavy Time Logging & Habit Streak Preservation verifies end-to-end state integrity', () => {
    const { App, teardown } = setupFullApp();

    App.State.subjects = [
      { name: 'Matemáticas', defaultDifficulty: 3 },
      { name: 'Física', defaultDifficulty: 4 }
    ];
    App.State.EXTRA_TRACKS = [
      { key: 'gym', label: 'Gimnasio' }
    ];

    const daysToLog = ['2026-10-24', '2026-10-25', '2026-10-26'];
    const habitId = 'h_daily_code';

    // 1. Simulate time logging across 3 consecutive days
    daysToLog.forEach((dateKey, index) => {
      // Calculate times: 2.0h Math + 1.5h Physics
      const mathParts = App.Utils.parseTimeExpression('2.0 + 0.5');
      const mathTotal = mathParts.reduce((a, b) => a + b, 0);

      App.State.state.days[dateKey] = {
        subjects: {
          'Matemáticas': mathTotal,
          'Física': 1.5
        },
        extra: {
          'gym': 1.0
        },
        notes: `Day ${index + 1} log`,
        rating: 4
      };

      // Also record habit check in routineTracker
      const [year, month, day] = dateKey.split('-');
      const monthKey = `${year}-${month}`;
      const dayNum = parseInt(day, 10);

      if (!App.State.state.routineTracker.monthlyChecks[monthKey]) {
        App.State.state.routineTracker.monthlyChecks[monthKey] = {};
      }
      if (!App.State.state.routineTracker.monthlyChecks[monthKey][dayNum]) {
        App.State.state.routineTracker.monthlyChecks[monthKey][dayNum] = {};
      }
      App.State.state.routineTracker.monthlyChecks[monthKey][dayNum][habitId] = true;
    });

    // 2. Persist state
    App.Storage.saveState();

    // 3. Verify totals for each day
    daysToLog.forEach((dateKey) => {
      const studyTotal = App.Stats.getStudyTotal(dateKey);
      const dayTotal = App.Stats.getDayTotal(dateKey);

      assert.strictEqual(studyTotal, 4.0, `Study total on ${dateKey} should be 2.5 + 1.5 = 4.0`);
      assert.strictEqual(dayTotal, 5.0, `Day total on ${dateKey} should be 4.0 + 1.0 = 5.0`);
    });

    // 4. Verify routine checks did not corrupt day data
    assert.strictEqual(App.State.state.days['2026-10-26'].subjects['Matemáticas'], 2.5);
    assert.strictEqual(App.State.state.days['2026-10-26'].extra['gym'], 1.0);

    // 5. Verify streak calculation across logged keys
    if (typeof App.Stats?.calculateCurrentStreak === 'function') {
      const streak = App.Stats.calculateCurrentStreak(daysToLog, '2026-10-26');
      assert.strictEqual(streak, 3, 'Streak across 3 active days should be 3');
    }

    teardown();
  });

});
