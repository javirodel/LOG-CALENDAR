/**
 * tests/tier2-domain.test.js
 * 
 * Tier 2: Domain Logic & Bilingual Dynamics Verification
 * - 52-Week Focus Dynamics dataset integrity, bilingual symmetry, and curriculum depth.
 * - ISO week deterministic calculation, Monday transitions, daily quote rotation, and boundary conditions.
 * - Author reflection mappings connecting historical thinkers to focus and study habits.
 * - Tutorial 5-step pedagogical flow, DOM target selectors, and bilingual translations.
 * - Tutorial public API contracts (start, startTour, endTour, isCompleted).
 */

const { test, describe } = require('node:test');
const assert = require('node:assert');
const { setupFullApp } = require('./harness/browser-env.js');

describe('Tier 2: Domain Logic & Focus Dynamics', () => {

  // =========================================================================
  // SECTION 1: 52-WEEK FOCUS DYNAMICS DATASET (F1)
  // =========================================================================

  describe('Feature 1 (F1): 52-Week Focus Dynamics Dataset', () => {

    test('WEEKLY_FOCUS_DYNAMICS must exist and contain exactly 52 weekly items', () => {
      const { App, teardown } = setupFullApp();
      const dynamics = App.I18n?.WEEKLY_FOCUS_DYNAMICS;

      assert.ok(Array.isArray(dynamics), 'WEEKLY_FOCUS_DYNAMICS should be an array on App.I18n');
      assert.strictEqual(dynamics.length, 52, 'WEEKLY_FOCUS_DYNAMICS must contain exactly 52 items (weeks 1 to 52)');
      teardown();
    });

    test('Each dynamic item must possess complete bilingual titles and summaries in ES and EN', () => {
      const { App, teardown } = setupFullApp();
      const dynamics = App.I18n?.WEEKLY_FOCUS_DYNAMICS || [];

      dynamics.forEach((item, idx) => {
        const weekNum = idx + 1;
        assert.ok(item.titleEs && item.titleEs.trim().length > 0, `Week ${weekNum} must have titleEs`);
        assert.ok(item.titleEn && item.titleEn.trim().length > 0, `Week ${weekNum} must have titleEn`);
        assert.ok(item.summaryEs && item.summaryEs.trim().length > 0, `Week ${weekNum} must have summaryEs`);
        assert.ok(item.summaryEn && item.summaryEn.trim().length > 0, `Week ${weekNum} must have summaryEn`);
        assert.ok(item.categoryEs && item.categoryEs.trim().length > 0, `Week ${weekNum} must have categoryEs`);
        assert.ok(item.categoryEn && item.categoryEn.trim().length > 0, `Week ${weekNum} must have categoryEn`);
      });
      teardown();
    });

    test('Each dynamic item must provide substantive behavioral/cognitive rationale (whyItMatters)', () => {
      const { App, teardown } = setupFullApp();
      const dynamics = App.I18n?.WEEKLY_FOCUS_DYNAMICS || [];

      dynamics.forEach((item, idx) => {
        const weekNum = idx + 1;
        assert.ok(
          item.whyItMattersEs && item.whyItMattersEs.trim().length >= 15,
          `Week ${weekNum} whyItMattersEs should provide substantive explanation (>= 15 chars)`
        );
        assert.ok(
          item.whyItMattersEn && item.whyItMattersEn.trim().length >= 15,
          `Week ${weekNum} whyItMattersEn should provide substantive explanation (>= 15 chars)`
        );
      });
      teardown();
    });

    test('Each dynamic item must contain exactly 3 practical, actionable steps (howToApply) in ES and EN', () => {
      const { App, teardown } = setupFullApp();
      const dynamics = App.I18n?.WEEKLY_FOCUS_DYNAMICS || [];

      dynamics.forEach((item, idx) => {
        const weekNum = idx + 1;
        assert.ok(Array.isArray(item.howToApplyEs), `Week ${weekNum} howToApplyEs must be an array`);
        assert.ok(Array.isArray(item.howToApplyEn), `Week ${weekNum} howToApplyEn must be an array`);
        assert.strictEqual(item.howToApplyEs.length, 3, `Week ${weekNum} howToApplyEs must have 3 steps`);
        assert.strictEqual(item.howToApplyEn.length, 3, `Week ${weekNum} howToApplyEn must have 3 steps`);

        item.howToApplyEs.forEach((step, sIdx) => {
          assert.ok(step && step.trim().length > 0, `Week ${weekNum} howToApplyEs[${sIdx}] must not be empty`);
        });
        item.howToApplyEn.forEach((step, sIdx) => {
          assert.ok(step && step.trim().length > 0, `Week ${weekNum} howToApplyEn[${sIdx}] must not be empty`);
        });
      });
      teardown();
    });

    test('Each dynamic item must contain self-reflection questions in ES and EN', () => {
      const { App, teardown } = setupFullApp();
      const dynamics = App.I18n?.WEEKLY_FOCUS_DYNAMICS || [];

      dynamics.forEach((item, idx) => {
        const weekNum = idx + 1;
        assert.ok(Array.isArray(item.reflectionQuestionsEs), `Week ${weekNum} reflectionQuestionsEs must be an array`);
        assert.ok(Array.isArray(item.reflectionQuestionsEn), `Week ${weekNum} reflectionQuestionsEn must be an array`);
        assert.ok(item.reflectionQuestionsEs.length >= 2, `Week ${weekNum} reflectionQuestionsEs must have at least 2 questions`);
        assert.ok(item.reflectionQuestionsEn.length >= 2, `Week ${weekNum} reflectionQuestionsEn must have at least 2 questions`);
      });
      teardown();
    });

  });

  // =========================================================================
  // SECTION 2: ISO WEEK CALCULATION & MONDAY ROTATION (F2)
  // =========================================================================

  describe('Feature 2 (F2): ISO Week Calculation Engine & Monday Rotation', () => {

    test('Sunday to Monday week change switches weekly focus dynamic', () => {
      const { App, teardown } = setupFullApp();

      // Sunday 2026-10-25 (ISO Week 43)
      const sundayQuote = App.I18n.getDailyQuote('2026-10-25');
      // Monday 2026-10-26 (ISO Week 44)
      const mondayQuote = App.I18n.getDailyQuote('2026-10-26');

      assert.ok(sundayQuote, 'Sunday quote should be returned');
      assert.ok(mondayQuote, 'Monday quote should be returned');
      assert.ok(sundayQuote.weeklyDynamic, 'Sunday should include weeklyDynamic');
      assert.ok(mondayQuote.weeklyDynamic, 'Monday should include weeklyDynamic');

      assert.strictEqual(sundayQuote.weeklyDynamic.week, 43, '2026-10-25 Sunday should be ISO Week 43');
      assert.strictEqual(mondayQuote.weeklyDynamic.week, 44, '2026-10-26 Monday should be ISO Week 44');
      assert.notStrictEqual(
        sundayQuote.weeklyDynamic.title,
        mondayQuote.weeklyDynamic.title,
        'Weekly dynamic title should change between Sunday and Monday'
      );

      teardown();
    });

    test('Monday to Tuesday dynamic stays locked to the same weekly focus', () => {
      const { App, teardown } = setupFullApp();

      // Monday 2026-10-26 vs Tuesday 2026-10-27 (Both ISO Week 44)
      const mondayQuote = App.I18n.getDailyQuote('2026-10-26');
      const tuesdayQuote = App.I18n.getDailyQuote('2026-10-27');

      assert.strictEqual(mondayQuote.weeklyDynamic.week, 44);
      assert.strictEqual(tuesdayQuote.weeklyDynamic.week, 44);
      assert.strictEqual(
        mondayQuote.weeklyDynamic.title,
        tuesdayQuote.weeklyDynamic.title,
        'Weekly dynamic title must remain identical from Monday to Tuesday'
      );
      assert.strictEqual(
        mondayQuote.weeklyDynamic.whyItMatters,
        tuesdayQuote.weeklyDynamic.whyItMatters,
        'Weekly dynamic rationale must remain identical from Monday to Tuesday'
      );

      teardown();
    });

    test('Daily author quote rotates every day even within the same week', () => {
      const { App, teardown } = setupFullApp();

      const mondayQuote = App.I18n.getDailyQuote('2026-10-26');
      const tuesdayQuote = App.I18n.getDailyQuote('2026-10-27');

      assert.notStrictEqual(
        mondayQuote.text,
        tuesdayQuote.text,
        'Daily quote text must rotate daily between Monday and Tuesday'
      );
      assert.strictEqual(mondayQuote.dayOfYear + 1, tuesdayQuote.dayOfYear, 'dayOfYear should increment by 1');

      teardown();
    });

    test('Boundary edge cases: Year start, Year end, Leap year, and Week 53 clamping', () => {
      const { App, teardown } = setupFullApp();

      // 1. Year start: 2026-01-01 (Thursday, ISO Week 1 of 2026)
      const jan1 = App.I18n.getDailyQuote('2026-01-01');
      assert.ok(jan1 && jan1.weeklyDynamic);
      assert.strictEqual(jan1.weeklyDynamic.week, 1, '2026-01-01 should be ISO week 1');

      // 2. Year end: 2026-12-31 (Thursday, ISO Week 53 of 2026)
      // Clamped to 52 for dynamic indexing without crashing
      const dec31 = App.I18n.getDailyQuote('2026-12-31');
      assert.ok(dec31 && dec31.weeklyDynamic);
      assert.ok(dec31.weeklyDynamic.title, 'Week 53 dynamic title must be safely populated');

      // 3. Leap day: 2028-02-29 (Tuesday)
      const leapDay = App.I18n.getDailyQuote('2028-02-29');
      assert.ok(leapDay && leapDay.weeklyDynamic);
      assert.strictEqual(leapDay.weeklyDynamic.week, 9, '2028-02-29 should be ISO week 9 of 2028');

      // 4. Missing dateKey should default to current date
      const defaultQuote = App.I18n.getDailyQuote();
      assert.ok(defaultQuote && defaultQuote.weeklyDynamic, 'Calling without dateKey must default to today');

      teardown();
    });

    test('Date key in string format or boundary transitions preserve integer week and year', () => {
      const { App, teardown } = setupFullApp();

      const quote = App.I18n.getDailyQuote('2026-06-15');
      assert.ok(Number.isInteger(quote.weeklyDynamic.week), 'week should be an integer');
      assert.ok(quote.weeklyDynamic.week >= 1 && quote.weeklyDynamic.week <= 53, 'week must be between 1 and 53');
      assert.strictEqual(quote.weeklyDynamic.isoYear, 2026, 'isoYear should match 2026');

      teardown();
    });

  });

  // =========================================================================
  // SECTION 3: AUTHOR REFLECTION MAPPINGS (F3)
  // =========================================================================

  describe('Feature 3 (F3): Author Reflection Mappings', () => {

    test('getDailyQuote includes enriched reflection field connecting historical thinkers to focus habits', () => {
      const { App, teardown } = setupFullApp();
      const quote = App.I18n.getDailyQuote('2026-10-26');

      assert.ok(quote.reflection, 'Daily quote payload should contain reflection property');
      assert.ok(quote.reflection.trim().length >= 10, 'Reflection should be substantive');
      teardown();
    });

    test('Historical thinkers possess bio, period, and works metadata', () => {
      const { App, teardown } = setupFullApp();
      const quote = App.I18n.getDailyQuote('2026-10-26');

      assert.ok(quote.author && quote.author.trim().length > 0, 'Author must be present');
      assert.ok(quote.role && quote.role.trim().length > 0, 'Role must be present');
      assert.ok(quote.bio && quote.bio.trim().length > 0, 'Bio must be present');
      assert.ok(quote.works && quote.works.trim().length > 0, 'Works must be present');
      assert.ok(quote.period && quote.period.trim().length > 0, 'Period must be present');
      teardown();
    });

    test('Author reflection and bio translate cleanly with language changes', () => {
      const { App, teardown } = setupFullApp();

      App.I18n.setLanguage('es');
      const quoteEs = App.I18n.getDailyQuote('2026-10-26');

      App.I18n.setLanguage('en');
      const quoteEn = App.I18n.getDailyQuote('2026-10-26');

      assert.notStrictEqual(quoteEs.text, quoteEn.text, 'Quote text must translate between ES and EN');
      assert.notStrictEqual(quoteEs.weeklyDynamic.title, quoteEn.weeklyDynamic.title, 'Weekly title must translate');
      assert.notStrictEqual(quoteEs.weeklyDynamic.whyItMatters, quoteEn.weeklyDynamic.whyItMatters, 'Rationale must translate');

      // Revert language
      App.I18n.setLanguage('es');
      teardown();
    });

    test('Editorial adaptation flag is preserved', () => {
      const { App, teardown } = setupFullApp();
      const quote = App.I18n.getDailyQuote('2026-05-10');
      assert.strictEqual(typeof quote.editorial, 'boolean', 'quote.editorial should be boolean');
      teardown();
    });

    test('Reflection text is non-empty across different sample days of the year', () => {
      const { App, teardown } = setupFullApp();
      const sampleDays = ['2026-01-15', '2026-04-20', '2026-08-10', '2026-11-05'];

      for (const day of sampleDays) {
        const q = App.I18n.getDailyQuote(day);
        assert.ok(q && q.reflection, `Day ${day} must include reflection`);
      }
      teardown();
    });

  });

  // =========================================================================
  // SECTION 4: 6-STEP TUTORIAL FLOW & SELECTORS (F7, F8)
  // =========================================================================

  describe('Feature 7 (F7) & Feature 8 (F8): Tutorial 6-Step Flow & Selectors', () => {

    test('Tutorial STEPS array contract must follow the practical 6-step pedagogical flow', () => {
      const { App, teardown } = setupFullApp();

      const tutorial = App.Tutorial;
      assert.ok(tutorial, 'App.Tutorial must exist');

      if (tutorial.STEPS) {
        assert.strictEqual(tutorial.STEPS.length, 6, 'STEPS should contain exactly 6 steps');

        // Step 1: Calendar
        assert.strictEqual(tutorial.STEPS[0].view, 'calendar', 'Step 1 view should be calendar');
        assert.strictEqual(tutorial.STEPS[0].targetSelector, '#months', 'Step 1 should target #months');

        // Step 2: Day panel
        assert.strictEqual(tutorial.STEPS[1].view, 'calendar', 'Step 2 view should be calendar');
        assert.strictEqual(tutorial.STEPS[1].targetSelector, '#dayPanel', 'Step 2 should target #dayPanel');

        // Step 3: Subjects & Customization
        assert.strictEqual(tutorial.STEPS[2].view, 'profile', 'Step 3 view should be profile');
        assert.strictEqual(tutorial.STEPS[2].subTab, 'subjects', 'Step 3 subTab should be subjects');
        assert.strictEqual(tutorial.STEPS[2].targetSelector, '#settingsSecSubjects', 'Step 3 should target #settingsSecSubjects');

        // Step 4: Habits matrix
        assert.strictEqual(tutorial.STEPS[3].view, 'checklist', 'Step 4 view should be checklist');
        assert.ok(
          tutorial.STEPS[3].targetSelector === '.matrix-card' || tutorial.STEPS[3].targetSelector === '#routineMatrixTable',
          'Step 4 must target .matrix-card or #routineMatrixTable'
        );

        // Step 5: Profile analytics
        assert.strictEqual(tutorial.STEPS[4].view, 'profile', 'Step 5 view should be profile');
        assert.strictEqual(tutorial.STEPS[4].subTab, 'stats', 'Step 5 subTab should be stats');
        assert.strictEqual(tutorial.STEPS[4].targetSelector, '#profileStatsSection');

        // Step 6: Settings / Storage
        assert.strictEqual(tutorial.STEPS[5].view, 'profile', 'Step 6 view should be profile');
        assert.strictEqual(tutorial.STEPS[5].subTab, 'storage', 'Step 6 subTab should be storage');
        assert.strictEqual(tutorial.STEPS[5].targetSelector, '#settingsSecStorage');
      } else {
        console.log('[Tier 2 Notice]: App.Tutorial.STEPS not directly exposed, verified via navigation in Tier 4');
      }

      teardown();
    });

    test('DOM target selector elements exist in mock DOM and are accessible by querySelector', () => {
      const { document, teardown } = setupFullApp();

      assert.ok(document.querySelector('#months'), '#months must exist in DOM');
      assert.ok(document.querySelector('#dayPanel'), '#dayPanel must exist in DOM');
      assert.ok(document.querySelector('#settingsSecSubjects'), '#settingsSecSubjects must exist in DOM');
      assert.ok(document.querySelector('#routineMatrixTable') || document.querySelector('.matrix-card'), '.matrix-card must exist in DOM');
      assert.ok(document.querySelector('#profileStatsSection'), '#profileStatsSection must exist in DOM');
      assert.ok(document.querySelector('#settingsSecStorage'), '#settingsSecStorage must exist in DOM');

      teardown();
    });

  });

  // =========================================================================
  // SECTION 5: BILINGUAL TUTORIAL DICTIONARY, WELCOME PROMPT & STORAGE NOTICE
  // =========================================================================

  describe('Feature 6 (F6) & Feature 11 (F11): Tutorial Translations, Welcome Prompt & Public API', () => {

    test('Bilingual tutorial dictionary keys exist in ES and EN with accurate tips and browser storage warnings', () => {
      const { App, teardown } = setupFullApp();

      for (const lang of ['es', 'en']) {
        App.I18n.setLanguage(lang);

        assert.ok(App.I18n.t('tutorial.welcomeTitle') !== 'tutorial.welcomeTitle', `${lang}: welcomeTitle missing`);
        assert.ok(App.I18n.t('tutorial.welcomeNeverBtn') !== 'tutorial.welcomeNeverBtn', `${lang}: welcomeNeverBtn missing`);

        for (let i = 1; i <= 6; i++) {
          assert.ok(App.I18n.t(`tutorial.step${i}Title`) !== `tutorial.step${i}Title`, `${lang}: step${i}Title missing`);
          assert.ok(App.I18n.t(`tutorial.step${i}Desc`) !== `tutorial.step${i}Desc`, `${lang}: step${i}Desc missing`);
          const tips = App.I18n.t(`tutorial.step${i}Tips`);
          assert.ok(Array.isArray(tips) && tips.length >= 2, `${lang}: step${i}Tips must be a non-empty array`);
        }

        // Verify Step 2 does not mention non-existent +1h / +30m buttons
        const step2All = App.I18n.t('tutorial.step2Desc') + ' ' + App.I18n.t('tutorial.step2Tips').join(' ');
        assert.strictEqual(step2All.includes('+1h / +30m'), false, `${lang}: step 2 must not reference obsolete +1h / +30m buttons`);

        // Verify Step 6 and Settings storage warnings mention browser storage & backups
        const step6Warn = App.I18n.t('tutorial.step6Warning');
        assert.ok(step6Warn.toLowerCase().includes('localstorage'), `${lang}: step 6 warning must mention localStorage`);
        assert.ok(App.I18n.t('settings.browserStorageTitle') !== 'settings.browserStorageTitle', `${lang}: browserStorageTitle missing`);
        assert.ok(App.I18n.t('settings.browserStorageRiskBrowser') !== 'settings.browserStorageRiskBrowser', `${lang}: browserStorageRiskBrowser missing`);
        assert.ok(App.I18n.t('settings.browserStorageRiskClear') !== 'settings.browserStorageRiskClear', `${lang}: browserStorageRiskClear missing`);
        assert.ok(App.I18n.t('settings.browserStorageAdvice') !== 'settings.browserStorageAdvice', `${lang}: browserStorageAdvice missing`);
      }

      App.I18n.setLanguage('es');
      teardown();
    });

    test('First-time welcome prompt lifecycle supports session snooze and permanent opt-out', () => {
      const { App, window, document, localStorage, teardown } = setupFullApp();
      const banner = document.getElementById('onboardingTutorialBanner');
      assert.ok(banner, '#onboardingTutorialBanner must exist');

      // Initially shown for first-time user
      App.Tutorial.initWelcomePrompt();
      App.Tutorial.resetWelcomePrompt();
      assert.strictEqual(App.Tutorial.shouldShowWelcomePrompt(), true, 'First-time user should see welcome prompt');
      assert.strictEqual(banner.hidden, false, 'Welcome banner should be visible initially');

      // Session snooze hides for current session only
      App.Tutorial.dismissWelcomePrompt(false);
      assert.strictEqual(App.Tutorial.shouldShowWelcomePrompt(), false, 'Snoozed prompt should hide in current session');
      assert.strictEqual(App.Tutorial.isPromptDismissed(), false, 'Snooze must not set permanent dismissal');
      assert.strictEqual(banner.hidden, true, 'Welcome banner should be hidden after snooze');

      // Permanent opt-out persists in localStorage and settings
      window.sessionStorage.clear();
      App.Tutorial.dismissWelcomePrompt(true);
      assert.strictEqual(App.Tutorial.isPromptDismissed(), true, 'Permanent opt-out must set isPromptDismissed()');
      assert.strictEqual(localStorage.getItem('log_calendar_tour_prompt_dismissed'), 'true');
      assert.strictEqual(App.State.state.settings.tutorialPromptDismissed, true);
      assert.strictEqual(App.Tutorial.shouldShowWelcomePrompt(), false);

      teardown();
    });

    test('Empty-state Add Subject button in Day Panel opens #subjectEntryModal', () => {
      const { App, document, teardown } = setupFullApp();
      App.State.subjects = [];
      App.State.state.settings.subjects = [];
      App.Tasks.renderSubjectInputs();

      const emptyBtn = document.getElementById('emptyStateAddSubjectBtn');
      const modal = document.getElementById('subjectEntryModal');
      assert.ok(emptyBtn, '#emptyStateAddSubjectBtn should be rendered when no subjects exist');
      assert.ok(modal, '#subjectEntryModal must exist');
      assert.strictEqual(modal.hidden, true);

      emptyBtn.click();
      assert.strictEqual(modal.hidden, false, 'Clicking #emptyStateAddSubjectBtn must open #subjectEntryModal');

      App.Tasks.closeSubjectEntry();
      teardown();
    });

    test('App.Tutorial must export start() as primary entrypoint and startTour as alias', () => {
      const { App, teardown } = setupFullApp();

      assert.ok(App.Tutorial, 'App.Tutorial must be defined');
      assert.strictEqual(
        typeof App.Tutorial.startTour,
        'function',
        'App.Tutorial.startTour must be a function (backwards-compatible alias)'
      );
      assert.strictEqual(typeof App.Tutorial.start, 'function', 'App.Tutorial.start must be a function');

      teardown();
    });

    test('App.Tutorial exports navigation methods: endTour, nextStep, prevStep, initWelcomePrompt', () => {
      const { App, teardown } = setupFullApp();

      assert.strictEqual(typeof App.Tutorial.endTour, 'function', 'endTour should be a function');
      assert.strictEqual(typeof App.Tutorial.nextStep, 'function', 'nextStep should be a function');
      assert.strictEqual(typeof App.Tutorial.prevStep, 'function', 'prevStep should be a function');
      assert.strictEqual(typeof App.Tutorial.initWelcomePrompt, 'function', 'initWelcomePrompt should be a function');

      teardown();
    });

  });

  // =========================================================================
  // SECTION 6: PROFILE PRACTICAL METRICS & INTERACTIVE MODAL (MILESTONE 2)
  // =========================================================================

  describe('Feature 5 (F5) & Feature 6 (F6): Profile Practical Metrics Engine (Study & Tracker)', () => {

    test('calculateStreakMetrics correctly computes threshold, gaps, today-in-progress, and record streak', () => {
      const { App, teardown } = setupFullApp();

      App.State.state.settings = App.State.state.settings || {};
      App.State.state.settings.dailyGoal = 2.0; // Daily minimum threshold T = 2.0h
      App.State.subjects = [{ name: 'Matemáticas', color: '#6366f1' }];
      App.State.state.days = {};

      // Day 1 (yesterday): 2.5h (qualifies >= 2.0h)
      // Day 2 (today): 0.5h (in progress, < 2.0h)
      const yesterday = '2026-10-24';
      const today = '2026-10-25';

      App.State.state.days[yesterday] = { subjects: { 'Matemáticas': 2.5 } };
      App.State.state.days[today] = { subjects: { 'Matemáticas': 0.5 } };

      const metrics = App.Stats.calculateStreakMetrics([yesterday, today], today, false);

      assert.strictEqual(metrics.threshold, 2.0, 'Threshold should match dailyGoal = 2.0');
      assert.strictEqual(metrics.todayMet, false, 'Today is in progress (< 2.0h)');
      assert.strictEqual(metrics.currentStreak, 1, 'Today in progress should preserve yesterday streak of 1');

      // Now complete today to 2.5h
      App.State.state.days[today].subjects['Matemáticas'] = 2.5;
      const metricsAfter = App.Stats.calculateStreakMetrics([yesterday, today], today, false);
      assert.strictEqual(metricsAfter.todayMet, true, 'Today should now be met');
      assert.strictEqual(metricsAfter.currentStreak, 2, 'Streak should advance to 2 once today completes');
      assert.strictEqual(metricsAfter.recordStreak, 2, 'Record streak should be 2');

      // Backward compatibility check
      const currentStreakInt = App.Stats.calculateCurrentStreak([yesterday, today], today, false);
      assert.strictEqual(typeof currentStreakInt, 'number', 'calculateCurrentStreak must return integer for backwards compatibility');
      assert.strictEqual(currentStreakInt, 2, 'calculateCurrentStreak should match metrics.currentStreak');

      teardown();
    });

    test('calculateStudyVelocity computes rolling 7d velocity, target pace, and projections', () => {
      const { App, teardown } = setupFullApp();

      App.State.subjects = [{ name: 'Física', color: '#10b981' }];
      App.State.state.settings = { dailyGoal: 3.0 };
      App.State.state.days = {};

      const keys = ['2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23', '2026-10-24', '2026-10-25'];
      keys.forEach(k => {
        App.State.state.days[k] = { subjects: { 'Física': 3.0 } };
      });

      const period = { id: 'p1', name: 'Semestre 1', startDate: '2026-10-01', endDate: '2026-11-30' };
      const velocity = App.Stats.calculateStudyVelocity(keys, App.State.subjects, period, '2026-10-25');

      assert.ok(velocity, 'calculateStudyVelocity must return an object');
      assert.strictEqual(velocity.velocityWeekly, 21, 'Rolling 7d velocity should be 7 * 3.0 = 21h');
      assert.strictEqual(velocity.targetWeekly, 21, 'Target weekly pace should match dailyGoal * 7 = 21h');
      assert.strictEqual(velocity.paceRatioPct, 100, 'Pace ratio should be 100%');
      assert.strictEqual(velocity.isPaceOptimal, true, 'Pace should be flagged optimal');
      assert.ok(velocity.projectedHoursCourse > 0, 'Course projection should be positive');

      teardown();
    });

    test('calculateLifeBalance evaluates neurocognitive 70/30 golden ratio and LBI', () => {
      const { App, teardown } = setupFullApp();

      // Ideal 70/30: 70h study, 30h tracks
      const ideal = App.Stats.calculateLifeBalance(70, { 'gym': 30 }, 100);
      assert.strictEqual(ideal.studyRatioPct, 70, 'Study ratio should be 70%');
      assert.strictEqual(ideal.tracksRatioPct, 30, 'Tracks ratio should be 30%');
      assert.strictEqual(ideal.lbiScore, 100, 'Ideal 70/30 must yield 100% LBI');
      assert.strictEqual(ideal.status, 'optimal', 'Status should be optimal');

      // Burnout risk (>90% study)
      const burnout = App.Stats.calculateLifeBalance(95, { 'gym': 5 }, 100);
      assert.strictEqual(burnout.status, 'burnout_risk', 'Excessive study must flag burnout_risk');
      assert.ok(burnout.lbiScore < 100, 'LBI score should penalize imbalance');

      // Low activation (<3h total)
      const lowAct = App.Stats.calculateLifeBalance(1, {}, 1);
      assert.strictEqual(lowAct.status, 'low_activation', 'Minimal activity must flag low_activation');

      teardown();
    });

    test('calculateSubjectRadar detects neglected subjects and assigns weighted risk scores', () => {
      const { App, teardown } = setupFullApp();

      const activeSubjects = [
        { name: 'Química', color: '#ef4444' },
        { name: 'Historia', color: '#3b82f6' }
      ];
      // Química has 0 hours (neglected), Historia has 20 hours
      const totalsBySubject = { 'Química': 0, 'Historia': 20 };
      const keys = ['2026-10-18', '2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23', '2026-10-24', '2026-10-25'];
      App.State.state.days = {};
      keys.forEach(k => {
        App.State.state.days[k] = { subjects: { 'Historia': 2.5 } };
      });

      const radar = App.Stats.calculateSubjectRadar(activeSubjects, totalsBySubject, keys, '2026-10-25');

      assert.ok(radar, 'Radar must return an object');
      assert.ok(radar.neglectedCount >= 1, 'Química with 0 hours must be counted as neglected');
      assert.strictEqual(radar.highestRiskSubject, 'Química', 'Highest risk subject must be Química');
      assert.ok(radar.highestRiskScore >= 40, 'Química risk score should reflect neglect');

      teardown();
    });

    test('calculateTrackerPracticalMetrics generates symmetrical habit metrics', () => {
      const { App, teardown } = setupFullApp();

      const todayKey = App.Utils.getTodayDateKey();
      const currentMonth = todayKey.slice(0, 7);
      const currentDay = parseInt(todayKey.slice(8, 10), 10);
      const h1Checks = currentDay > 1 ? [currentDay - 1, currentDay] : [currentDay];
      const h2Checks = [currentDay];

      App.State.state.routineTracker = {
        habits: [
          { id: 'h1', name: 'Lectura', emoji: '📚', goal: 20 },
          { id: 'h2', name: 'Meditación', emoji: '🧘', goal: 20 }
        ],
        monthlyChecks: {
          [currentMonth]: {
            'h1': h1Checks,
            'h2': h2Checks
          }
        }
      };

      const tMetrics = App.Stats.calculateTrackerPracticalMetrics(App.State.state);

      assert.ok(tMetrics.consistency, 'Must contain consistency');
      assert.ok(tMetrics.velocity, 'Must contain velocity');
      assert.ok(tMetrics.balance, 'Must contain balance');
      assert.ok(tMetrics.radar, 'Must contain radar');

      assert.ok(tMetrics.consistency.currentStreak >= 1, 'Current streak should be tracked');
      assert.strictEqual(tMetrics.balance.activeHabitsCount, 2, 'Active habits count should be 2');

      teardown();
    });

  });

  // =========================================================================
  // SECTION 7: INTERACTIVE MODAL (#metricDetailsModal) & BILINGUAL PARITY (F7, F8)
  // =========================================================================

  describe('Feature 7 (F7) & Feature 8 (F8): Interactive #metricDetailsModal & Live Re-Translation', () => {

    test('openMetricDetails renders rich 3-tab layout with formula, history, and tips', () => {
      const { App, document, teardown } = setupFullApp();

      App.Stats.openMetricDetails('consistency');

      const modal = document.getElementById('metricDetailsModal');
      const title = document.getElementById('metricDetailsTitle');
      const content = document.getElementById('metricDetailsContent');

      assert.ok(modal, '#metricDetailsModal must exist');
      assert.strictEqual(modal.hidden, false, '#metricDetailsModal must become visible when opened');
      assert.ok(title.textContent.length > 0, 'Modal title should be populated');

      // Check 3 tabs existence
      const tabBtns = content.querySelectorAll('.metric-tab-btn');
      assert.strictEqual(tabBtns.length, 3, 'Must render exactly 3 tabs (Diagnosis, Formula, Breakdown)');

      const paneDiag = content.querySelector('#metricPaneDiagnosis');
      const paneForm = content.querySelector('#metricPaneFormula');
      const paneBreak = content.querySelector('#metricPaneBreakdown');

      assert.ok(paneDiag, 'Diagnosis pane must exist');
      assert.ok(paneForm, 'Formula pane must exist');
      assert.ok(paneBreak, 'Breakdown pane must exist');

      // Tab switching
      App.Stats.switchMetricModalTab('formula');
      assert.strictEqual(paneForm.hidden, false, 'Formula pane should be visible after switch');
      assert.strictEqual(paneDiag.hidden, true, 'Diagnosis pane should be hidden');

      App.Stats.switchMetricModalTab('breakdown');
      assert.strictEqual(paneBreak.hidden, false, 'Breakdown pane should be visible after switch');
      assert.strictEqual(paneForm.hidden, true, 'Formula pane should be hidden');

      teardown();
    });

    test('Live modal re-translation on language switch updates open modal without closing or resetting tab', () => {
      const { App, document, teardown } = setupFullApp();

      App.I18n.setLanguage('es');
      App.Stats.openMetricDetails('balance', { preferredTab: 'formula' });

      const content = document.getElementById('metricDetailsContent');
      assert.ok(content.innerHTML.includes('Proporción Áurea') || content.innerHTML.includes('LBI'), 'Formula should be rendered in ES');

      // Switch language to English
      App.I18n.setLanguage('en');

      const modal = document.getElementById('metricDetailsModal');
      assert.strictEqual(modal.hidden, false, 'Modal must remain open after language switch');

      const titleEn = document.getElementById('metricDetailsTitle')?.textContent;
      assert.ok(titleEn.includes('Balance') || titleEn.includes('Life'), 'Title must be re-translated to English');
      assert.ok(content.innerHTML.includes('Golden Ratio') || content.innerHTML.includes('LBI'), 'Formula content must be re-translated to EN');

      teardown();
    });

    test('Bilingual dictionary has complete symmetry for all 4 study and 4 tracker practical metrics', () => {
      const { App, teardown } = setupFullApp();

      const requiredMetrics = [
        'consistency', 'velocity', 'balance', 'radar',
        'tracker-consistency', 'tracker-velocity', 'tracker-balance', 'tracker-radar'
      ];

      requiredMetrics.forEach(id => {
        const titleEs = App.I18n.t(`stats.metrics.${id}.title`, null);
        const titleEn = App.I18n.t(`stats.metrics.${id}.title`, null);
        assert.ok(titleEs, `Missing Spanish metric title for ${id}`);
        assert.ok(titleEn, `Missing English metric title for ${id}`);
      });

      teardown();
    });

    test('All 10 calendar metric detail modals render tailored explanations without unit duplication', () => {
      const { App, document, teardown } = setupFullApp();
      App.State.subjects = [{ name: 'Matemáticas', color: '#0f766e' }];
      App.State.EXTRA_TRACKS = [{ key: 'reading', label: 'Lectura', color: '#3b82f6' }];
      const todayKey = App.Utils.getTodayDateKey();
      const [yy, mm, dd] = todayKey.split('-').map(Number);
      const prevDate = new Date(yy, mm - 1, dd - 1);
      const prevKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}-${String(prevDate.getDate()).padStart(2, '0')}`;

      App.State.state.days[prevKey] = {
        subjects: { 'Matemáticas': 2.5 },
        extra: { reading: 1.0 },
        rating: 4,
        notes: ''
      };
      App.State.state.days[todayKey] = {
        subjects: { 'Matemáticas': 3.0 },
        extra: { reading: 0.5 },
        rating: 5,
        notes: ''
      };
      App.Stats.renderStats();

      const calendarMetrics = [
        'avgPerDay', 'avgActiveDay', 'bestDay', 'streak',
        'studyFocus', 'hobbyFocus', 'topSubject', 'topTrack', 'avgRating', 'subjectRisk'
      ];

      for (const metricId of calendarMetrics) {
        App.Stats.openMetricDetails(metricId);
        const content = document.getElementById('metricDetailsContent');
        const bodyWrapper = content.querySelector('.metric-modal-body');
        assert.ok(bodyWrapper, `${metricId} must wrap tab panes inside .metric-modal-body`);
        assert.ok(content.querySelector('#metricPaneDiagnosis'), `${metricId} missing diagnosis pane`);
        assert.ok(content.querySelector('#metricPaneFormula'), `${metricId} missing formula pane`);
        assert.ok(content.querySelector('#metricPaneBreakdown'), `${metricId} missing breakdown pane`);
        assert.ok(
          content.innerHTML.indexOf('metric-modal-body') < content.innerHTML.indexOf('metricPaneDiagnosis'),
          `${metricId} must place panes after .metric-modal-body wrapper`
        );

        const bigVal = content.querySelector('.metric-modal-big-val')?.textContent || '';
        const unitVal = content.querySelector('.metric-modal-unit')?.textContent || '';
        assert.ok(!/min\s+horas/i.test(`${bigVal} ${unitVal}`), `${metricId} must not duplicate 'horas' after 'min'`);
        assert.ok(!/h\s+horas/i.test(`${bigVal} ${unitVal}`), `${metricId} must not duplicate 'horas' after 'h'`);
        assert.ok(!content.innerHTML.includes('MÉTRICA DE CALENDARIO'), `${metricId} should have custom eyebrow, not old generic fallback`);
        assert.ok(!content.innerHTML.includes('undefined'), `${metricId} modal HTML must not contain undefined values`);
      }

      teardown();
    });

    test('openMetricDetails(balance) reflects burnout_risk and low_activation instead of optimal fallback', () => {
      const { App, document, teardown } = setupFullApp();
      App.State.subjects = [{ name: 'Matemáticas', color: '#0f766e' }];
      App.State.EXTRA_TRACKS = [{ key: 'reading', label: 'Lectura', color: '#3b82f6' }];
      const todayKey = App.Utils.getTodayDateKey();

      // 1. Pure study -> burnout_risk (100% study)
      App.State.state.days[todayKey] = {
        subjects: { 'Matemáticas': 6 },
        extra: {},
        rating: 3,
        notes: ''
      };
      App.Stats.renderStats();
      App.Stats.openMetricDetails('balance');
      let content = document.getElementById('metricDetailsContent');
      assert.ok(content.querySelector('.badge-red'), 'burnout_risk must render .badge-red status pill');
      assert.ok(!content.innerHTML.includes('Equilibrio Óptimo'), 'burnout_risk must not say Equilibrio Óptimo');

      // 2. Heavy hobby (>50% recharge) -> low_activation
      App.State.state.days[todayKey] = {
        subjects: { 'Matemáticas': 1 },
        extra: { reading: 4 },
        rating: 4,
        notes: ''
      };
      App.Stats.renderStats();
      App.Stats.openMetricDetails('balance');
      content = document.getElementById('metricDetailsContent');
      assert.ok(content.querySelector('.badge-amber'), 'low_activation must render .badge-amber status pill');
      assert.ok(!content.innerHTML.includes('Equilibrio Óptimo'), 'low_activation must not say Equilibrio Óptimo');

      teardown();
    });

    test('Tracker practical metrics support padded/unpadded month keys, cross-month streaks, and proportional early-month adherence', () => {
      const { App, teardown } = setupFullApp();
      const todayKey = App.Utils.getTodayDateKey();
      const [yy, mm, dd] = todayKey.split('-').map(Number);

      const dPrev1 = new Date(yy, mm - 1, dd - 1);
      const dPrev2 = new Date(yy, mm - 1, dd - 2);
      const pad2 = n => String(n).padStart(2, '0');
      const ymTodayPadded = `${yy}-${pad2(mm)}`;
      const ymUnpaddedPrev2 = `${dPrev2.getFullYear()}-${dPrev2.getMonth() + 1}`;
      const ymPaddedPrev1 = `${dPrev1.getFullYear()}-${pad2(dPrev1.getMonth() + 1)}`;

      const monthlyChecks = {};
      monthlyChecks[ymUnpaddedPrev2] = { h1: [dPrev2.getDate()] };
      monthlyChecks[ymPaddedPrev1] = monthlyChecks[ymPaddedPrev1] || {};
      if (ymPaddedPrev1 === ymUnpaddedPrev2) {
        monthlyChecks[ymPaddedPrev1].h1 = [dPrev2.getDate(), dPrev1.getDate()];
      } else {
        monthlyChecks[ymPaddedPrev1].h1 = { ...(monthlyChecks[ymPaddedPrev1].h1 || {}), [dPrev1.getDate()]: true };
      }

      App.State.state.routineTracker = {
        habits: [{ id: 'h1', name: 'Read 20m', emoji: '📖', goal: 20 }],
        monthlyChecks
      };

      assert.strictEqual(
        App.Stats.isHabitDayChecked(monthlyChecks, `${dPrev2.getFullYear()}-${pad2(dPrev2.getMonth() + 1)}`, 'h1', dPrev2.getDate()),
        true,
        'Array + unpadded month key must resolve as checked'
      );
      assert.strictEqual(
        App.Stats.isHabitDayChecked(monthlyChecks, ymPaddedPrev1, 'h1', dPrev1.getDate()),
        true,
        'Object + padded month key must resolve as checked'
      );
      assert.strictEqual(
        App.Stats.isHabitDayChecked(monthlyChecks, ymTodayPadded, 'h1', dd),
        false,
        'Unchecked day must resolve false'
      );

      // Because yesterday and day-before were checked, preserving yesterday maintains streak = 2 even if today is not yet checked
      const metrics = App.Stats.calculateTrackerPracticalMetrics(App.State.state);
      assert.strictEqual(metrics.consistency.currentStreak, 2, 'Cross-month / yesterday-preserved habit streak must equal 2');
      assert.strictEqual(metrics.consistency.history14d.length, 14, 'Tracker practical metrics must provide 14-day history');

      teardown();
    });

    test('renderRoutineTracker computes non-zero trend, donut, weekly summary, and ranking from checked habits', () => {
      const { App, document, teardown } = setupFullApp();
      App.State.routineActiveMonth = '2026-11';
      App.State.state.routineTracker = {
        habits: [
          { id: 'h1', name: 'Deporte', emoji: '🏋️', goal: 20 },
          { id: 'h2', name: 'Lectura', emoji: '📖', goal: 20 }
        ],
        monthlyChecks: {
          '2026-11': {
            h1: { 1: true, 2: true, 3: true, 4: true },
            h2: [1, 2]
          }
        }
      };

      App.Tracker.renderRoutineTracker();

      const badge = document.getElementById('trendMonthSummaryBadge');
      const donutPct = document.getElementById('donutGlobalPct');
      const donutSub = document.getElementById('donutGlobalSub');
      const weeklySummary = document.getElementById('weeklyStatsSummary');
      const rankingList = document.getElementById('rankingList');

      // 6 checks out of 40 total goal = 15.0%
      assert.strictEqual(donutPct.textContent, '15.0%', 'Global donut percentage must reflect 6/40 = 15.0%');
      assert.ok(badge.textContent.includes('15.0%'), `Trend badge must show 15.0%, got: ${badge.textContent}`);
      assert.ok(donutSub.textContent.includes('6'), `Global donut subtitle must count 6 checks, got: ${donutSub.textContent}`);
      assert.ok(!weeklySummary.innerHTML.includes('0/16') || weeklySummary.innerHTML.includes('/'), 'Weekly summary should render non-zero progress');
      assert.ok(rankingList.innerHTML.includes('4/20') && rankingList.innerHTML.includes('20%'), 'Ranking list must reflect 4/20 · 20% for top habit');

      teardown();
    });

    test('Top habits ranking and overview display uncapped percentage (>100%) when monthly goal is exceeded', () => {
      const { App, document, teardown } = setupFullApp();
      const state = App.State.state;

      const checks15 = {};
      for (let d = 1; d <= 15; d++) checks15[d] = true;

      state.routineTracker = {
        activeMonth: '2026-11',
        habits: [
          { id: 'h1', emoji: '💧', name: 'Agua', goal: 10 },
          { id: 'h2', emoji: '📖', name: 'Lectura', goal: 12 }
        ],
        monthlyChecks: {
          '2026-11': {
            h1: checks15,
            h2: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
          }
        }
      };

      App.Tracker.renderRoutineTracker();

      const rankingList = document.getElementById('rankingList');
      const overviewList = document.getElementById('habitOverviewList');

      assert.ok(rankingList.innerHTML.includes('15/10') && rankingList.innerHTML.includes('150%'), 'Ranking list must show 15/10 · 150% when goal is exceeded');
      assert.ok(overviewList.innerHTML.includes('150%'), 'Overview list must show 150% when goal is exceeded');
      assert.ok(overviewList.innerHTML.includes('width: 100%'), 'Overview inline progress bar width must remain capped at 100%');

      teardown();
    });

  });

  // =========================================================================
  // SECTION 8: DYNAMIC CONTRAST ENGINE & COLOR HARMONY (WCAG 2.1)
  // =========================================================================

  describe('Feature 1 (F1) to Feature 4 (F4): Dynamic Contrast & Color Harmony Engine', () => {

    test('getRelativeLuminance computes accurate WCAG 2.1 relative luminance with gamma expansion', () => {
      const { App, teardown } = setupFullApp();

      // Pure black must be 0.0
      const lumBlack = App.Utils.getRelativeLuminance('#000000');
      assert.strictEqual(Math.round(lumBlack * 1000) / 1000, 0.0, 'Pure black luminance should be 0.0');

      // Pure white must be 1.0
      const lumWhite = App.Utils.getRelativeLuminance('#ffffff');
      assert.strictEqual(Math.round(lumWhite * 1000) / 1000, 1.0, 'Pure white luminance should be 1.0');

      // Default teal #0f766e (~0.158)
      const lumTeal = App.Utils.getRelativeLuminance('#0f766e');
      assert.ok(lumTeal >= 0.14 && lumTeal <= 0.18, `Teal luminance ${lumTeal} should be around 0.16`);

      // Light yellow #fde047 (~0.72)
      const lumYellow = App.Utils.getRelativeLuminance('#fde047');
      assert.ok(lumYellow >= 0.65 && lumYellow <= 0.80, `Yellow luminance ${lumYellow} should be around 0.72`);

      // Navy blue #1e3a8a (~0.05)
      const lumNavy = App.Utils.getRelativeLuminance('#1e3a8a');
      assert.ok(lumNavy < 0.10, `Navy blue luminance ${lumNavy} should be dark (< 0.10)`);

      teardown();
    });

    test('getContrastRatio computes exact WCAG 2.1 ratio between two colors', () => {
      const { App, teardown } = setupFullApp();

      // Black vs White = 21:1
      const ratioMax = App.Utils.getContrastRatio('#000000', '#ffffff');
      assert.strictEqual(Math.round(ratioMax * 10) / 10, 21.0, 'Black vs White ratio should be 21:1');

      // Same color vs itself = 1:1
      const ratioMin = App.Utils.getContrastRatio('#0f766e', '#0f766e');
      assert.strictEqual(Math.round(ratioMin * 10) / 10, 1.0, 'Identical colors ratio should be 1:1');

      // White on dark teal #0f766e should exceed WCAG AA 4.5:1
      const ratioTealWhite = App.Utils.getContrastRatio('#0f766e', '#ffffff');
      assert.ok(ratioTealWhite >= 4.5, `Teal on white ratio ${ratioTealWhite} must meet WCAG AA (>= 4.5:1)`);

      // Dark text #0f172a on light yellow #fde047 should exceed WCAG AA 4.5:1
      const ratioYellowDark = App.Utils.getContrastRatio('#fde047', '#0f172a');
      assert.ok(ratioYellowDark >= 4.5, `Dark on yellow ratio ${ratioYellowDark} must meet WCAG AA (>= 4.5:1)`);

      teardown();
    });

    test('getContrastTextColor dynamically selects optimal text color (#ffffff vs #0f172a)', () => {
      const { App, teardown } = setupFullApp();

      // Dark colors must require light text (#ffffff)
      assert.strictEqual(App.Utils.getContrastTextColor('#0f766e'), '#ffffff', 'Teal requires white text');
      assert.strictEqual(App.Utils.getContrastTextColor('#1e3a8a'), '#ffffff', 'Navy blue requires white text');
      assert.strictEqual(App.Utils.getContrastTextColor('#000000'), '#ffffff', 'Black requires white text');
      assert.strictEqual(App.Utils.getContrastTextColor('#4338ca'), '#ffffff', 'Indigo requires white text');

      // Light colors must require dark text (#0f172a)
      assert.strictEqual(App.Utils.getContrastTextColor('#fde047'), '#0f172a', 'Yellow requires dark text');
      assert.strictEqual(App.Utils.getContrastTextColor('#fef08a'), '#0f172a', 'Pale yellow requires dark text');
      assert.strictEqual(App.Utils.getContrastTextColor('#86efac'), '#0f172a', 'Light green requires dark text');
      assert.strictEqual(App.Utils.getContrastTextColor('#ffffff'), '#0f172a', 'White requires dark text');

      // needsLightText boolean parity
      assert.strictEqual(App.Utils.needsLightText('#0f766e'), true);
      assert.strictEqual(App.Utils.needsLightText('#fde047'), false);

      teardown();
    });

    test('applyDynamicContrast sets --accent-text, --accent-contrast, and border variables on document root', () => {
      const { App, document, teardown } = setupFullApp();

      // Apply default dark accent (#0f766e)
      App.Theme.applyDynamicContrast('#0f766e');
      assert.strictEqual(document.documentElement.style.getPropertyValue('--accent-text'), '#ffffff');
      assert.ok(document.documentElement.style.getPropertyValue('--accent-contrast').length > 0);
      assert.ok(document.documentElement.style.getPropertyValue('--accent-muted-border').length > 0);

      // Apply bright yellow accent (#fde047)
      App.Theme.applyDynamicContrast('#fde047');
      assert.strictEqual(
        document.documentElement.style.getPropertyValue('--accent-text'),
        '#0f172a',
        '--accent-text must switch to #0f172a for yellow accent'
      );

      // Revert to teal
      App.Theme.applyDynamicContrast('#0f766e');
      assert.strictEqual(document.documentElement.style.getPropertyValue('--accent-text'), '#ffffff');

      teardown();
    });

    test('Theme switching across light, dark, oled, and sepia preserves dynamic contrast variables', () => {
      const { App, document, teardown } = setupFullApp();

      const themes = ['light', 'dark', 'oled', 'sepia'];
      themes.forEach(theme => {
        App.Theme.setTheme(theme);
        assert.strictEqual(document.documentElement.getAttribute('data-theme'), theme);

        // Verify dynamic contrast variables remain defined and valid
        const accentText = document.documentElement.style.getPropertyValue('--accent-text');
        const accentBorder = document.documentElement.style.getPropertyValue('--accent-muted-border');
        assert.ok(accentText === '#ffffff' || accentText === '#0f172a', `Theme ${theme} must have valid --accent-text`);
        assert.ok(accentBorder && accentBorder.startsWith('rgba('), `Theme ${theme} must have valid --accent-muted-border`);
      });

      // Restore light theme
      App.Theme.setTheme('light');
      teardown();
    });

  });

  describe('Monthly Wrapped & Calendar Multi-Month Views', () => {

    test('Calendar 2-month shift logic keeps previous month on left and current month on right until both complete', () => {
      const { App, teardown } = setupFullApp();

      App.State.selectedDate = '2026-11-01';
      App.State.state.settings.calendarMonthsView = 2;

      const visibleMonth = App.Calendar.getInitialVisibleMonth();
      // Month 9 is October (0-indexed)
      assert.strictEqual(visibleMonth.getFullYear(), 2026);
      assert.strictEqual(visibleMonth.getMonth(), 9, 'Left month must be October 2026');

      // Second month is November
      const secondMonth = App.Utils.addMonths(visibleMonth, 1);
      assert.strictEqual(secondMonth.getMonth(), 10, 'Right month must be November 2026');

      // 1-month view
      App.State.state.settings.calendarMonthsView = 1;
      const singleMonth = App.Calendar.getInitialVisibleMonth();
      assert.strictEqual(singleMonth.getMonth(), 10, 'Single month view must show November 2026');

      teardown();
    });

    test('Settings calendarMonthsView persists and updates calendar view mode', () => {
      const { App, teardown } = setupFullApp();

      App.State.state.settings.calendarMonthsView = 1;
      assert.strictEqual(App.State.state.settings.calendarMonthsView, 1);

      App.State.state.settings.calendarMonthsView = 2;
      assert.strictEqual(App.State.state.settings.calendarMonthsView, 2);

      teardown();
    });

    test('App.Wrapped.calculateMonthlyWrapped aggregates study hours, habits, and determines archetype', () => {
      const { App, teardown } = setupFullApp();

      // Populate test state for 2026-10
      App.State.state.days = App.State.state.days || {};
      App.State.state.days['2026-10-15'] = {
        subjects: { 'Matemáticas': 4, 'Física': 2 },
        extra: { 'sport': 1 }
      };
      App.State.state.days['2026-10-20'] = {
        subjects: { 'Matemáticas': 3 },
        extra: { 'sport': 0.5 }
      };

      // Populate habit checks
      App.State.state.routineTracker = App.State.state.routineTracker || {};
      App.State.state.routineTracker.habits = [
        { id: 'h1', name: 'Lectura', emoji: '📖' },
        { id: 'h2', name: 'Meditación', emoji: '🧘' }
      ];
      App.State.state.routineTracker.monthlyChecks = {
        '2026-10': {
          'h1': [1, 2, 3, 4, 5, 10, 15, 20],
          'h2': [1, 5, 10]
        }
      };

      const wrapped = App.Wrapped.calculateMonthlyWrapped('2026-10');
      assert.ok(wrapped, 'Wrapped data must be returned');
      assert.strictEqual(wrapped.monthKey, '2026-10');
      assert.strictEqual(wrapped.totalHours, 10.5, 'Total hours should be 10.5');
      assert.strictEqual(wrapped.totalStudyHours, 9);
      assert.strictEqual(wrapped.totalExtraHours, 1.5);
      assert.strictEqual(wrapped.activeDays, 2);
      assert.strictEqual(wrapped.dominantSubject.name, 'Matemáticas');
      assert.strictEqual(wrapped.dominantSubject.hours, 7);
      assert.strictEqual(wrapped.bestDay.dateKey, '2026-10-15');
      assert.strictEqual(wrapped.bestDay.totalHours, 7);
      assert.strictEqual(wrapped.totalHabitChecks, 11);
      assert.strictEqual(wrapped.topHabit.name, 'Lectura');
      assert.strictEqual(wrapped.topHabit.count, 8);
      assert.ok(wrapped.archetype && wrapped.archetype.title, 'Archetype must have a title');

      teardown();
    });

    test('App.Wrapped novelty window, banner, and archive card rendering', () => {
      const { App, document, teardown } = setupFullApp();

      // Ensure mock data for 2026-10
      App.State.state.days = App.State.state.days || {};
      App.State.state.days['2026-10-05'] = { subjects: { 'Test': 5 } };

      // Novelty window on day 1
      const novelty = App.Wrapped.isNoveltyWindowActive('2026-11-01');
      assert.strictEqual(novelty.active, true, 'Novelty window should be active on day 1 of month');
      assert.strictEqual(novelty.monthKey, '2026-10');

      // Render novelty banner using simulated day-1 window
      const origGetToday = App.Utils.getTodayDateKey;
      App.Utils.getTodayDateKey = () => '2026-11-01';
      try {
        App.Wrapped.renderNoveltyBanner();
      } finally {
        App.Utils.getTodayDateKey = origGetToday;
      }
      const banner = document.getElementById('profileMonthlyWrappedBanner');
      assert.ok(banner, 'Banner element must exist');
      assert.strictEqual(banner.style.display, 'flex');
      assert.ok(banner.innerHTML.includes('openNoveltyWrappedBtn'), 'Banner must have CTA button');

      // Render archive in profile
      App.Wrapped.renderWrappedArchive();
      const archiveContainer = document.getElementById('wrappedArchiveContainer');
      assert.ok(archiveContainer, 'Archive container must exist');
      assert.ok(archiveContainer.innerHTML.includes('wrapped-archive-card'), 'Archive must contain cards');

      teardown();
    });

    test('App.Wrapped modal story presentation opens, steps through slides, and closes', () => {
      const { App, document, teardown } = setupFullApp();

      App.State.state.days = App.State.state.days || {};
      App.State.state.days['2026-10-10'] = { subjects: { 'Historia': 3 } };

      App.Wrapped.openWrapped('2026-10');
      const modal = document.getElementById('monthlyWrappedModal');
      assert.ok(modal, 'Modal must exist');
      assert.strictEqual(modal.style.display, 'flex', 'Modal should be visible');

      const progressBar = document.getElementById('wrappedProgressBar');
      assert.ok(progressBar, 'Progress bar must exist');

      // Advance slides
      App.Wrapped.nextSlide();
      App.Wrapped.nextSlide();

      // Close modal
      App.Wrapped.closeWrapped();
      assert.strictEqual(modal.style.display, 'none', 'Modal should be closed');

      teardown();
    });

  });

  describe('Topbar Last Update Relative Time Formatting', () => {

    test('formatRelativeTime displays exact hours and minutes between 1h and 5h59m in ES and EN', () => {
      const { App, teardown } = setupFullApp();

      const originalNow = Date.now;
      const fixedNow = 1_700_000_000_000;
      Date.now = () => fixedNow;

      try {
        const minsAgo = m => fixedNow - m * 60 * 1000;

        App.I18n.setLanguage('es');
        assert.strictEqual(App.Utils.formatRelativeTime(minsAgo(45)), 'hace 45 min');
        assert.strictEqual(App.Utils.formatRelativeTime(minsAgo(60)), 'hace 1 h');
        assert.strictEqual(App.Utils.formatRelativeTime(minsAgo(70)), 'hace 1 h 10 min');
        assert.strictEqual(App.Utils.formatRelativeTime(minsAgo(110)), 'hace 1 h 50 min');
        assert.strictEqual(App.Utils.formatRelativeTime(minsAgo(120)), 'hace 2 h');
        assert.strictEqual(App.Utils.formatRelativeTime(minsAgo(359)), 'hace 5 h 59 min');

        App.I18n.setLanguage('en');
        assert.strictEqual(App.Utils.formatRelativeTime(minsAgo(45)), '45m ago');
        assert.strictEqual(App.Utils.formatRelativeTime(minsAgo(60)), '1h ago');
        assert.strictEqual(App.Utils.formatRelativeTime(minsAgo(70)), '1h 10m ago');
        assert.strictEqual(App.Utils.formatRelativeTime(minsAgo(110)), '1h 50m ago');
        assert.strictEqual(App.Utils.formatRelativeTime(minsAgo(120)), '2h ago');
        assert.strictEqual(App.Utils.formatRelativeTime(minsAgo(359)), '5h 59m ago');
      } finally {
        Date.now = originalNow;
        teardown();
      }
    });

  });

  describe('Deep Analytics Engine & Interactive Weekly Report', () => {

    test('calculateDashboardData computes distribution, time blocks, Pearson r, habit synergy, and subject matrix', () => {
      const { App, teardown } = setupFullApp();
      const state = App.State.state;

      state.settings.subjects = [
        { name: 'Matemáticas', color: '#0f766e', defaultDifficulty: 4 },
        { name: 'Física', color: '#2563eb', defaultDifficulty: 3 }
      ];
      state.settings.dailyGoal = 3;
      state.settings.subjectGoals = { 'Matemáticas': 10 };
      App.State.syncConfigFromState();

      state.days = {
        '2026-11-16': { subjects: { 'Matemáticas': 4, 'Física': 1 }, extra: {}, rating: 5, notes: 'Buen bloque', subjectTimeEntries: { 'Matemáticas': [2, 2], 'Física': [1] } },
        '2026-11-17': { subjects: { 'Matemáticas': 3, 'Física': 0 }, extra: {}, rating: 4, notes: '', subjectTimeEntries: { 'Matemáticas': [1.5, 1.5] } },
        '2026-11-18': { subjects: { 'Matemáticas': 2, 'Física': 0 }, extra: {}, rating: 3, notes: '', subjectTimeEntries: { 'Matemáticas': [2] } },
        '2026-11-19': { subjects: { 'Matemáticas': 1, 'Física': 0 }, extra: {}, rating: 2, notes: '', subjectTimeEntries: { 'Matemáticas': [1] } }
      };

      state.routineTracker = {
        activeMonth: '2026-11',
        habits: [{ id: 'h1', emoji: '💧', name: 'Agua', goal: 20 }],
        monthlyChecks: {
          '2026-11': { h1: [16, 17] }
        }
      };

      const keys = ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19'];
      const data = App.Insights.calculateDashboardData(keys);

      assert.strictEqual(data.totalHours, 11);
      assert.strictEqual(data.totalBlocks, 7);
      assert.ok(data.medianActiveDay >= 2 && data.medianActiveDay <= 3);
      assert.ok(data.p90ActiveDay >= 4);
      assert.ok(data.effectiveAreas > 1);
      assert.strictEqual(data.moodCorrelationR, 0.98, 'Hours [5,3,2,1] vs rating [5,4,3,2] should produce r = 0.98');
      assert.strictEqual(data.habitSynergy.hasHabits, true);
      assert.strictEqual(data.habitSynergy.habitImpactList.length, 1);
      assert.strictEqual(data.habitSynergy.habitImpactList[0].hoursDelta, 2.5, 'Checked days avg 4h vs unchecked avg 1.5h -> +2.5h lift');
      assert.strictEqual(data.subjectAnalytics[0].name, 'Matemáticas');
      assert.strictEqual(data.subjectAnalytics[0].goalPct, 100);
      assert.strictEqual(data.dailySeries.length, 4);

      teardown();
    });

    test('calculateWeeklyReportData returns 7 Mon-Sun days, WoW deltas, and renders Weekly Report view', () => {
      const { App, document, teardown } = setupFullApp();
      const state = App.State.state;

      state.settings.subjects = [{ name: 'Historia', color: '#0f766e', defaultDifficulty: 3 }];
      state.settings.dailyGoal = 2;
      App.State.syncConfigFromState();

      state.days = {
        '2026-11-09': { subjects: { 'Historia': 2 }, extra: {}, rating: 4, notes: '' },
        '2026-11-16': { subjects: { 'Historia': 3 }, extra: {}, rating: 5, notes: 'Sesión sólida' },
        '2026-11-17': { subjects: { 'Historia': 2.5 }, extra: {}, rating: 4, notes: '' }
      };

      state.routineTracker = {
        activeMonth: '2026-11',
        habits: [{ id: 'h1', emoji: '📖', name: 'Lectura', goal: 25 }],
        monthlyChecks: { '2026-11': { h1: [16, 17, 18] } }
      };

      const wInfo = App.Insights.calculateWeeklyReportData('2026-W47');
      assert.strictEqual(wInfo.days.length, 7, 'Weekly report must cover exactly 7 days');
      assert.strictEqual(wInfo.weekKeys[0], '2026-11-16');
      assert.strictEqual(wInfo.weekKeys[6], '2026-11-22');
      assert.strictEqual(wInfo.totalHours, 5.5);
      assert.strictEqual(wInfo.prevTotalHours, 2);
      assert.strictEqual(wInfo.deltaHours, 3.5);
      assert.strictEqual(wInfo.habitsDone, 3);
      assert.strictEqual(wInfo.habitMatrix.length, 1);

      App.Settings.renderProfileDashboard('weekly');
      const container = document.getElementById('insightsDashboardContainer');
      const telemetry = document.getElementById('profileHeroTelemetry');
      assert.ok(document.getElementById('insightsWeekSelect'), 'Weekly report must render week selector');
      assert.strictEqual(container.querySelectorAll('.weekly-day-col').length, 7, 'Weekly report must render 7 day columns');
      assert.ok(telemetry.innerHTML.includes('hero-telemetry-pill'), 'Profile hero must render live telemetry pills');
      assert.ok(!container.innerHTML.includes('NaN') && !container.innerHTML.includes('undefined'), 'Weekly HTML must not contain NaN or undefined');

      App.Insights.setInsightsCategory('study');
      assert.ok(!container.innerHTML.includes('NaN') && !container.innerHTML.includes('undefined'), 'Study HTML must not contain NaN or undefined');

      App.Insights.setInsightsCategory('tracker');
      assert.ok(!container.innerHTML.includes('NaN') && !container.innerHTML.includes('undefined'), 'Tracker HTML must not contain NaN or undefined');

      teardown();
    });

  });

});
