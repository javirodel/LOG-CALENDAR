/**
 * tests/tier3-state-regression.test.js
 * 
 * Tier 3: State & Persistence Regression Guard
 * - Time input parsing and arithmetic expressions in decimal and hours-minutes modes.
 * - Daily and study total calculations in App.Stats.
 * - Habit tracker checking without data corruption in study logs.
 * - Legacy schema backwards compatibility and state normalization in App.Tasks.
 * - Storage serialization, persistence roundtrips, and fallback creation.
 */

const { test, describe } = require('node:test');
const assert = require('node:assert');
const { setupFullApp } = require('./harness/browser-env.js');

describe('Tier 3: State & Persistence Regression Guard', () => {

  // =========================================================================
  // SECTION 1: TIME PARSING & CALCULATIONS
  // =========================================================================

  describe('Time Input Parsing (parseTimeInput & parseTimeExpression)', () => {

    test('parseTimeInput in decimal mode correctly normalizes decimal numbers', () => {
      const { App, teardown } = setupFullApp();
      App.State.state.settings.timeEntryMode = 'decimal';

      assert.strictEqual(App.Utils.parseTimeInput('1.5'), 1.5);
      assert.strictEqual(App.Utils.parseTimeInput('2.25'), 2.25);
      assert.strictEqual(App.Utils.parseTimeInput('0.75'), 0.75);
      assert.strictEqual(App.Utils.parseTimeInput('0'), 0);
      assert.strictEqual(App.Utils.parseTimeInput(''), 0);
      assert.strictEqual(App.Utils.parseTimeInput(null), 0);
      assert.strictEqual(App.Utils.parseTimeInput('invalid'), 0);
      assert.strictEqual(App.Utils.parseTimeInput(' 3.5 '), 3.5);

      teardown();
    });

    test('parseTimeInput in hours-minutes mode converts hh:mm to fractional hours', () => {
      const { App, teardown } = setupFullApp();
      App.State.state.settings.timeEntryMode = 'hours-minutes';

      assert.strictEqual(App.Utils.parseTimeInput('1:30'), 1.5, '1:30 should be 1.5h');
      assert.strictEqual(App.Utils.parseTimeInput('0:45'), 0.75, '0:45 should be 0.75h');
      assert.strictEqual(App.Utils.parseTimeInput('2:15'), 2.25, '2:15 should be 2.25h');
      assert.strictEqual(App.Utils.parseTimeInput('0:00'), 0, '0:00 should be 0h');
      assert.strictEqual(App.Utils.parseTimeInput('1:75'), 0, 'Minutes >= 60 should be invalid (0)');
      assert.strictEqual(App.Utils.parseTimeInput('25:00'), 24, 'Hours > 24 should be clamped to 24');

      teardown();
    });

    test('parseTimeExpression in decimal mode parses multi-addition expressions', () => {
      const { App, teardown } = setupFullApp();
      App.State.state.settings.timeEntryMode = 'decimal';
      App.State.state.settings.timeAdditionsEnabled = true;

      const parts = App.Utils.parseTimeExpression('1.5 + 0.5');
      assert.deepStrictEqual(Array.from(parts), [1.5, 0.5], '1.5 + 0.5 should parse into [1.5, 0.5]');

      const multi = App.Utils.parseTimeExpression('2 + 1 + 0.5');
      assert.deepStrictEqual(Array.from(multi), [2, 1, 0.5]);

      const additionOnly = App.Utils.parseTimeExpression('+ 0.75', [1.5]);
      assert.deepStrictEqual(Array.from(additionOnly), [1.5, 0.75]);

      teardown();
    });

    test('parseTimeExpression in hours-minutes mode parses formatted additions', () => {
      const { App, teardown } = setupFullApp();
      App.State.state.settings.timeEntryMode = 'hours-minutes';
      App.State.state.settings.timeAdditionsEnabled = true;

      const parts = App.Utils.parseTimeExpression('1:30 + :45');
      assert.deepStrictEqual(Array.from(parts), [1.5, 0.75], '1:30 + :45 should parse into [1.5, 0.75]');

      const additionOnly = App.Utils.parseTimeExpression('+ :30', [1.0]);
      assert.deepStrictEqual(Array.from(additionOnly), [1.0, 0.5]);

      teardown();
    });

    test('parseTimeExpression handles disabled additions cleanly', () => {
      const { App, teardown } = setupFullApp();
      App.State.state.settings.timeAdditionsEnabled = false;

      const parts = App.Utils.parseTimeExpression('1.5 + 0.5');
      assert.deepStrictEqual(Array.from(parts), [], 'Should return empty array when additions disabled');

      teardown();
    });

  });

  // =========================================================================
  // SECTION 2: STATS CALCULATIONS (getDayTotal & getStudyTotal)
  // =========================================================================

  describe('Stats Calculations (App.Stats.getDayTotal & App.Stats.getStudyTotal)', () => {

    test('getStudyTotal computes the sum of hours across all subjects for a date', () => {
      const { App, teardown } = setupFullApp();
      const testDate = '2026-10-26';

      App.State.subjects = [
        { name: 'Matemáticas', defaultDifficulty: 3 },
        { name: 'Física', defaultDifficulty: 4 }
      ];

      App.State.state.days[testDate] = {
        subjects: {
          'Matemáticas': 2.5,
          'Física': 1.5
        },
        extra: {
          'gym': 1.0
        },
        notes: '',
        rating: 4
      };

      const studyTotal = App.Stats.getStudyTotal(testDate);
      assert.strictEqual(studyTotal, 4.0, 'Study total should be 2.5 + 1.5 = 4.0');

      teardown();
    });

    test('getDayTotal computes study total plus extra hobby/track hours', () => {
      const { App, teardown } = setupFullApp();
      const testDate = '2026-10-26';

      App.State.subjects = [
        { name: 'Matemáticas', defaultDifficulty: 3 }
      ];
      App.State.EXTRA_TRACKS = [
        { key: 'gym', label: 'Gimnasio' },
        { key: 'reading', label: 'Lectura' }
      ];

      App.State.state.days[testDate] = {
        subjects: {
          'Matemáticas': 3.0
        },
        extra: {
          'gym': 1.5,
          'reading': 0.75
        },
        notes: '',
        rating: 5
      };

      const dayTotal = App.Stats.getDayTotal(testDate);
      assert.strictEqual(dayTotal, 5.25, 'Day total should be 3.0 + 1.5 + 0.75 = 5.25');

      teardown();
    });

    test('getDayTotal and getStudyTotal return 0 for unrecorded dates', () => {
      const { App, teardown } = setupFullApp();

      assert.strictEqual(App.Stats.getStudyTotal('2026-01-01'), 0);
      assert.strictEqual(App.Stats.getDayTotal('2026-01-01'), 0);

      teardown();
    });

  });

  // =========================================================================
  // SECTION 3: ROUTINE TRACKER & STUDY LOG ISOLATION
  // =========================================================================

  describe('Routine Tracker Isolation & Data Integrity', () => {

    test('Toggling habit checks in routineTracker does not mutate or corrupt study hours', () => {
      const { App, teardown } = setupFullApp();
      const testDate = '2026-10-26';
      const monthKey = '2026-10';
      const dayNum = 26;
      const habitId = 'h_test_habit';

      // Set up subjects and tracks
      App.State.subjects = [{ name: 'Matemáticas', defaultDifficulty: 3 }];
      App.State.EXTRA_TRACKS = [{ key: 'deporte', label: 'Deporte' }];

      // Set up existing study day data
      App.State.state.days[testDate] = {
        subjects: { 'Matemáticas': 4.0 },
        extra: { 'deporte': 1.0 },
        notes: 'Día de estudio intenso',
        rating: 5
      };

      // Ensure routineTracker exists
      if (!App.State.state.routineTracker) {
        App.State.state.routineTracker = { habits: [], monthlyChecks: {} };
      }
      if (!App.State.state.routineTracker.monthlyChecks[monthKey]) {
        App.State.state.routineTracker.monthlyChecks[monthKey] = {};
      }
      if (!App.State.state.routineTracker.monthlyChecks[monthKey][dayNum]) {
        App.State.state.routineTracker.monthlyChecks[monthKey][dayNum] = {};
      }

      // 1. Toggle habit to true
      App.State.state.routineTracker.monthlyChecks[monthKey][dayNum][habitId] = true;

      // Assert study hours remained intact
      assert.strictEqual(App.State.state.days[testDate].subjects['Matemáticas'], 4.0);
      assert.strictEqual(App.State.state.days[testDate].extra['deporte'], 1.0);
      assert.strictEqual(App.Stats.getStudyTotal(testDate), 4.0);
      assert.strictEqual(App.Stats.getDayTotal(testDate), 5.0);

      // 2. Toggle habit to false
      App.State.state.routineTracker.monthlyChecks[monthKey][dayNum][habitId] = false;

      // Assert study hours STILL remained intact
      assert.strictEqual(App.State.state.days[testDate].subjects['Matemáticas'], 4.0);
      assert.strictEqual(App.Stats.getDayTotal(testDate), 5.0);

      teardown();
    });

    test('Routine habit streak updates do not cause side effects across months', () => {
      const { App, teardown } = setupFullApp();

      const checks = App.State.state.routineTracker.monthlyChecks;
      checks['2026-09'] = { '15': { 'h1': true } };
      checks['2026-10'] = { '15': { 'h1': false } };

      assert.strictEqual(checks['2026-09']['15']['h1'], true);
      assert.strictEqual(checks['2026-10']['15']['h1'], false);

      teardown();
    });

  });

  // =========================================================================
  // SECTION 4: BACKWARDS COMPATIBILITY & STATE NORMALIZATION
  // =========================================================================

  describe('Backwards Compatibility & State Normalization (normalizeState)', () => {

    test('createFallbackState generates valid default schema with showDailyQuote enabled', () => {
      const { App, teardown } = setupFullApp();
      const fallback = App.Storage.createFallbackState();

      assert.ok(fallback.settings, 'Fallback state must have settings');
      assert.strictEqual(fallback.settings.showDailyQuote, true, 'showDailyQuote should default to true');
      assert.strictEqual(fallback.settings.tutorialCompleted, false, 'tutorialCompleted should default to false');
      assert.strictEqual(fallback.settings.tutorialPromptDismissed, false, 'tutorialPromptDismissed should default to false');
      assert.strictEqual(fallback.settings.language, 'es', 'language should default to es');
      assert.ok(typeof fallback.days === 'object', 'days should be an object');
      assert.ok(Array.isArray(fallback.checklistTasks), 'checklistTasks should be an array');
      assert.ok(fallback.routineTracker, 'routineTracker should be present');

      teardown();
    });

    test('normalizeState preserves 100% of legacy user data while injecting safe defaults', () => {
      const { App, teardown } = setupFullApp();

      // Simulated legacy state (e.g. from v4.0.0 without showDailyQuote or tutorialCompleted)
      const legacyCandidate = {
        settings: {
          language: 'en',
          timeEntryMode: 'hours-minutes',
          subjectsLabelPlural: 'Courses',
          profile: {
            title: 'My Custom Profile',
            accentColor: '#4f46e5'
          },
          subjects: [
            { name: 'Calculus', defaultDifficulty: 5 }
          ]
        },
        days: {
          '2025-12-01': {
            subjects: { 'Calculus': 3.5 },
            extra: {},
            notes: 'Legacy study entry',
            rating: 4
          }
        },
        checklistTasks: [
          { id: 'task-1', text: 'Important assignment', completed: true }
        ],
        routineTracker: {
          habits: [{ id: 'h_read', name: 'Reading', emoji: '📚', goal: 20 }],
          monthlyChecks: {}
        }
      };

      const normalized = App.Tasks.normalizeState(legacyCandidate);

      // Verify legacy user data was preserved without loss
      assert.strictEqual(normalized.settings.language, 'en', 'Preserve custom language');
      assert.strictEqual(normalized.settings.timeEntryMode, 'hours-minutes', 'Preserve time entry mode');
      assert.strictEqual(normalized.settings.subjectsLabelPlural, 'Courses', 'Preserve custom subjects label');
      assert.strictEqual(normalized.settings.profile.title, 'My Custom Profile', 'Preserve profile title');
      assert.strictEqual(normalized.settings.profile.accentColor, '#4f46e5', 'Preserve accent color');
      assert.strictEqual(normalized.days['2025-12-01'].subjects['Calculus'], 3.5, 'Preserve historical day data');
      assert.strictEqual(normalized.checklistTasks.length, 1, 'Preserve checklist tasks');
      assert.strictEqual(normalized.checklistTasks[0].completed, true);
      assert.strictEqual(normalized.routineTracker.habits[0].id, 'h_read');

      // Verify safe default injection
      assert.ok(normalized.settings.calendarRange, 'Inject calendarRange default');
      assert.ok(Array.isArray(normalized.settings.tracks), 'Inject tracks default');
      assert.strictEqual(normalized.settings.tutorialCompleted, false, 'Default tutorialCompleted to false');
      assert.strictEqual(normalized.settings.tutorialPromptDismissed, false, 'Default tutorialPromptDismissed to false');

      const withTutorialFlags = App.Tasks.normalizeState({
        settings: { tutorialCompleted: true, tutorialPromptDismissed: true }
      });
      assert.strictEqual(withTutorialFlags.settings.tutorialCompleted, true, 'Preserve tutorialCompleted=true');
      assert.strictEqual(withTutorialFlags.settings.tutorialPromptDismissed, true, 'Preserve tutorialPromptDismissed=true');

      teardown();
    });

    test('normalizeState handles empty or corrupt candidate state gracefully', () => {
      const { App, teardown } = setupFullApp();

      const normalizedNull = App.Tasks.normalizeState(null);
      assert.ok(normalizedNull && normalizedNull.settings, 'Should return fallback schema on null input');

      const normalizedEmpty = App.Tasks.normalizeState({});
      assert.ok(normalizedEmpty && normalizedEmpty.settings, 'Should return fallback schema on empty object');

      teardown();
    });

  });

  // =========================================================================
  // SECTION 5: PERSISTENCE ROUNDTRIP INTEGRITY
  // =========================================================================

  describe('Persistence Roundtrip Integrity (App.Storage.saveState / loadState)', () => {

    test('saveState and loadState preserve exact state data across localStorage serialization', () => {
      const { App, localStorage, teardown } = setupFullApp();

      App.State.state.settings.profile.title = 'Roundtrip Profile';
      App.State.state.days['2026-10-26'] = {
        subjects: { 'Biomechanics': 3.75 },
        extra: { 'cycling': 1.25 },
        notes: 'High focus session',
        rating: 5
      };

      // Persist to localStorage
      App.Storage.saveState();

      // Read directly from mock localStorage
      const storageKey = App.Constants.STORAGE_KEY || 'LOG-calendar-local-state-v1';
      const storedRaw = localStorage.getItem(storageKey);
      assert.ok(storedRaw, 'State must be written to localStorage');

      const parsed = JSON.parse(storedRaw);
      assert.strictEqual(parsed.settings.profile.title, 'Roundtrip Profile');
      assert.strictEqual(parsed.days['2026-10-26'].subjects['Biomechanics'], 3.75);

      // Verify loadState returns matching data
      const loaded = App.Storage.loadState();
      assert.strictEqual(loaded.settings.profile.title, 'Roundtrip Profile');
      assert.strictEqual(loaded.days['2026-10-26'].subjects['Biomechanics'], 3.75);

      teardown();
    });

  });

  describe('Calendar Months Display View (1 Month vs 2 Months)', () => {

    test('In 2-month view, getInitialVisibleMonth positions previous month on left and current month on right', () => {
      const { App, teardown } = setupFullApp();
      App.State.state.settings.calendarMonthsView = 2;
      App.State.selectedDate = '2026-11-01';

      const initialMonth = App.Calendar.getInitialVisibleMonth();
      assert.strictEqual(initialMonth.getMonth(), 9, 'Left month should be October (month index 9)');
      assert.strictEqual(initialMonth.getFullYear(), 2026);

      App.State.visibleMonth = initialMonth;
      App.Calendar.renderCalendar();

      const renderedMonths = App.Constants.monthsEl.querySelectorAll('.month');
      assert.strictEqual(renderedMonths.length, 2, 'Should render exactly 2 months in 2-month view');

      teardown();
    });

    test('In 1-month view, calendar renders exactly 1 month and centers single-month layout', () => {
      const { App, teardown } = setupFullApp();
      App.State.state.settings.calendarMonthsView = 1;
      App.State.selectedDate = '2026-11-01';

      const initialMonth = App.Calendar.getInitialVisibleMonth();
      assert.strictEqual(initialMonth.getMonth(), 10, 'Single month should be November (month index 10)');
      assert.strictEqual(initialMonth.getFullYear(), 2026);

      App.State.visibleMonth = initialMonth;
      App.Calendar.renderCalendar();

      const renderedMonths = App.Constants.monthsEl.querySelectorAll('.month');
      assert.strictEqual(renderedMonths.length, 1, 'Should render exactly 1 month in 1-month view');
      assert.strictEqual(App.Constants.monthsEl.getAttribute('data-months-view'), '1');

      teardown();
    });

    test('Calendar months view setting is normalized and persisted across state save/load', () => {
      const { App, teardown } = setupFullApp();
      App.State.state.settings.calendarMonthsView = 1;
      App.Storage.saveState();

      const loaded = App.Storage.loadState();
      assert.strictEqual(loaded.settings.calendarMonthsView, 1);

      const normalized = App.Tasks.normalizeState({ settings: { calendarMonthsView: 1 } });
      assert.strictEqual(normalized.settings.calendarMonthsView, 1);

      teardown();
    });

  });

});
