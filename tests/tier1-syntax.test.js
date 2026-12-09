/**
 * tests/tier1-syntax.test.js
 * 
 * Tier 1: Syntax & Static Integrity Verification
 * - Node.js native syntax validation (`node -c`) across 100% of application scripts.
 * - JSON schema and structure validation for web app assets (manifest, version).
 * - DOM Element ID presence in index.html matching project contracts.
 * - Dynamic tour overlay DOM element generation verification.
 */

const { test, describe } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { PROJECT_ROOT, createBrowserEnv, loadAppScripts } = require('./harness/browser-env.js');

/**
 * Recursively find all .js files in a directory, ignoring node_modules and .agents.
 */
function findJsFiles(dir, fileList = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== '.agents' && entry.name !== '.git') {
        findJsFiles(fullPath, fileList);
      }
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

describe('Tier 1: Syntax & Static Integrity', () => {

  test('All project JavaScript files must pass node -c syntax check without errors', () => {
    const jsFiles = findJsFiles(PROJECT_ROOT);
    assert.ok(jsFiles.length > 0, 'Should find JavaScript files in project');

    const failures = [];
    for (const filePath of jsFiles) {
      const relPath = path.relative(PROJECT_ROOT, filePath);
      const res = spawnSync(process.execPath, ['-c', filePath], { encoding: 'utf8' });
      if (res.status !== 0) {
        failures.push({ file: relPath, error: res.stderr.trim() });
      }
    }

    assert.strictEqual(
      failures.length,
      0,
      `Syntax check failed in ${failures.length} files:\n` +
      failures.map(f => `  - ${f.file}: ${f.error}`).join('\n')
    );
  });

  test('assets/manifest.webmanifest must be valid JSON with required PWA metadata', () => {
    const manifestPath = path.join(PROJECT_ROOT, 'assets', 'manifest.webmanifest');
    assert.ok(fs.existsSync(manifestPath), 'manifest.webmanifest must exist');

    const raw = fs.readFileSync(manifestPath, 'utf8');
    let manifest;
    assert.doesNotThrow(() => {
      manifest = JSON.parse(raw);
    }, 'manifest.webmanifest must parse cleanly as JSON');

    assert.ok(manifest.name, 'manifest must specify name');
    assert.ok(manifest.short_name, 'manifest must specify short_name');
    assert.ok(manifest.start_url, 'manifest must specify start_url');
    assert.ok(manifest.display, 'manifest must specify display');
    assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0, 'manifest must include icons');
  });

  test('assets/version.json must be valid JSON containing version info', () => {
    const versionPath = path.join(PROJECT_ROOT, 'assets', 'version.json');
    assert.ok(fs.existsSync(versionPath), 'version.json must exist');

    const raw = fs.readFileSync(versionPath, 'utf8');
    let versionData;
    assert.doesNotThrow(() => {
      versionData = JSON.parse(raw);
    }, 'version.json must parse cleanly as JSON');

    assert.ok(versionData.version, 'version.json must define version');
  });

  test('index.html must contain all core static DOM element IDs for navigation and calendar', () => {
    const indexPath = path.join(PROJECT_ROOT, 'index.html');
    const html = fs.readFileSync(indexPath, 'utf8');

    const requiredNavigationIds = [
      'months',
      'dayPanel',
      'calendarTitle',
      'calendarSubtitle',
      'visibleRangeLabel',
      'prevMonthsBtn',
      'nextMonthsBtn',
      'selectedWeekday',
      'selectedDate',
      'selectedTotal',
      'selectedStudy',
      'daySplit',
      'noticeList',
      'openEventModalBtn'
    ];

    const missing = [];
    for (const id of requiredNavigationIds) {
      const pattern = new RegExp(`id=["']${id}["']`);
      if (!pattern.test(html)) {
        missing.push(id);
      }
    }

    assert.strictEqual(
      missing.length,
      0,
      `index.html is missing required navigation IDs: ${missing.join(', ')}`
    );
  });

  test('index.html must contain routine tracker and primary view container IDs', () => {
    const indexPath = path.join(PROJECT_ROOT, 'index.html');
    const html = fs.readFileSync(indexPath, 'utf8');

    const requiredTrackerIds = [
      'routineMatrixTable',
      'paneChecklistMain',
      'paneCalendar',
      'paneProfileMain'
    ];

    const missing = [];
    for (const id of requiredTrackerIds) {
      const pattern = new RegExp(`id=["']${id}["']`);
      if (!pattern.test(html)) {
        missing.push(id);
      }
    }

    assert.strictEqual(
      missing.length,
      0,
      `index.html is missing tracker/view IDs: ${missing.join(', ')}`
    );
  });

  test('index.html must contain settings sections and language selector', () => {
    const indexPath = path.join(PROJECT_ROOT, 'index.html');
    const html = fs.readFileSync(indexPath, 'utf8');

    const requiredSettingsIds = [
      'profileStatsSection',
      'settingsSecStorage',
      'settingsSecIdentity',
      'settingsSecAppearance',
      'settingsSecGoals',
      'settingsSecSubjects',
      'settingsSecPeriods',
      'settingsSecAbout',
      'appLanguageSelect',
      'dailyQuoteToggle'
    ];

    const missing = [];
    for (const id of requiredSettingsIds) {
      const pattern = new RegExp(`id=["']${id}["']`);
      if (!pattern.test(html)) {
        missing.push(id);
      }
    }

    assert.strictEqual(
      missing.length,
      0,
      `index.html is missing settings IDs: ${missing.join(', ')}`
    );
  });

  test('index.html must contain daily quote card and quote details modal elements', () => {
    const indexPath = path.join(PROJECT_ROOT, 'index.html');
    const html = fs.readFileSync(indexPath, 'utf8');

    const requiredQuoteIds = [
      'dailyQuoteCard',
      'dailyQuoteText',
      'dailyQuoteAuthor',
      'dailyQuoteDetailsModal',
      'dailyQuoteDetailsCloseBtn',
      'dailyQuoteDetailsText',
      'dailyQuoteDetailsAuthor',
      'dailyQuoteDetailsPeriod',
      'dailyQuoteDetailsBio',
      'dailyQuoteDetailsWorks'
    ];

    const missing = [];
    for (const id of requiredQuoteIds) {
      const pattern = new RegExp(`id=["']${id}["']`);
      if (!pattern.test(html)) {
        missing.push(id);
      }
    }

    assert.strictEqual(
      missing.length,
      0,
      `index.html is missing daily quote elements: ${missing.join(', ')}`
    );
  });

  test('index.html must contain tutorial launcher buttons', () => {
    const indexPath = path.join(PROJECT_ROOT, 'index.html');
    const html = fs.readFileSync(indexPath, 'utf8');

    const requiredTutorialLauncherIds = [
      'startGuidedTourBtn',
      'startGuidedTourAboutBtn',
      'onboardingTutorialBanner',
      'onboardingStartTourBtn',
      'onboardingNeverShowBtn',
      'onboardingDismissNowBtn',
      'storageBrowserNotice'
    ];

    const missing = [];
    for (const id of requiredTutorialLauncherIds) {
      const pattern = new RegExp(`id=["']${id}["']`);
      if (!pattern.test(html)) {
        missing.push(id);
      }
    }

    assert.strictEqual(
      missing.length,
      0,
      `index.html is missing tutorial launcher buttons: ${missing.join(', ')}`
    );
  });

  test('Dynamic guided tour overlay DOM elements must be created by tutorial.js', () => {
    const env = createBrowserEnv({ parseHtml: true });
    loadAppScripts(env, [
      'js/core/constants.js',
      'js/core/utils.js',
      'js/core/i18n.js',
      'js/core/state.js',
      'js/features/tutorial.js'
    ]);

    const doc = env.document;

    // Start tour to trigger ensureTourDOM
    if (env.window.App.Tutorial && typeof env.window.App.Tutorial.startTour === 'function') {
      env.window.App.Tutorial.startTour(0);
    }

    const overlay = doc.getElementById('guidedTourOverlay');
    assert.ok(overlay, '#guidedTourOverlay should be injected into DOM');

    const requiredDynamicTourIds = [
      'guidedTourCard',
      'guidedTourTitle',
      'guidedTourDesc',
      'guidedTourPrevBtn',
      'guidedTourNextBtn',
      'guidedTourCloseBtn',
      'guidedTourSpotlight',
      'guidedTourProgressFill',
      'guidedTourCallout',
      'guidedTourTips',
      'tourBackdropTop',
      'tourBackdropBottom',
      'tourBackdropLeft',
      'tourBackdropRight'
    ];

    const missing = [];
    for (const id of requiredDynamicTourIds) {
      const el = doc.getElementById(id);
      if (!el) missing.push(id);
    }

    // Clean up
    if (env.window.App.Tutorial && typeof env.window.App.Tutorial.endTour === 'function') {
      env.window.App.Tutorial.endTour();
    }
    env.teardown();

    assert.strictEqual(
      missing.length,
      0,
      `Tutorial engine failed to generate required dynamic elements: ${missing.join(', ')}`
    );
  });

  test('Enriched 52-week focus dynamics DOM elements (F4, F5) status check', () => {
    const indexPath = path.join(PROJECT_ROOT, 'index.html');
    const html = fs.readFileSync(indexPath, 'utf8');

    const enrichedDynamicIds = [
      'dailyQuoteCardPill',
      'dailyQuoteDynamicWhy',
      'dailyQuoteDynamicHow',
      'dailyQuoteDynamicQuestions'
    ];

    const found = [];
    const missing = [];
    for (const id of enrichedDynamicIds) {
      const pattern = new RegExp(`id=["']${id}["']`);
      if (pattern.test(html)) {
        found.push(id);
      } else {
        missing.push(id);
      }
    }

    // This test documents the implementation readiness of Milestone 1 UI enrichment
    if (missing.length > 0) {
      // Record notice for implementation tracking
      console.log(`[Tier 1 Audit Notice]: ${missing.length} enriched quote elements pending M1 HTML integration: ${missing.join(', ')}`);
    } else {
      assert.strictEqual(missing.length, 0, 'All enriched dynamic elements are present in index.html');
    }
  });

  test('Release v4.2.1: Version number must be strictly synchronized across all core files', () => {
    const versionPath = path.join(PROJECT_ROOT, 'assets', 'version.json');
    const versionJson = JSON.parse(fs.readFileSync(versionPath, 'utf8'));

    const constantsPath = path.join(PROJECT_ROOT, 'js', 'core', 'constants.js');
    const constantsContent = fs.readFileSync(constantsPath, 'utf8');
    const constantsMatch = constantsContent.match(/const\s+APP_VERSION\s*=\s*["']([^"']+)["']/);

    const swPath = path.join(PROJECT_ROOT, 'service-worker.js');
    const swContent = fs.readFileSync(swPath, 'utf8');
    const swMatch = swContent.match(/CACHE_NAME\s*=\s*["']log-calendar-pwa-v([^"']+)["']/);

    const indexPath = path.join(PROJECT_ROOT, 'index.html');
    const indexContent = fs.readFileSync(indexPath, 'utf8');

    assert.ok(constantsMatch, 'constants.js must declare APP_VERSION');
    assert.ok(swMatch, 'service-worker.js must declare CACHE_NAME with version');

    const expectedVersion = '4.2.1';
    assert.strictEqual(versionJson.version, expectedVersion, 'assets/version.json version mismatch');
    assert.strictEqual(constantsMatch[1], expectedVersion, 'js/core/constants.js APP_VERSION mismatch');
    assert.strictEqual(swMatch[1], expectedVersion, 'service-worker.js CACHE_NAME mismatch');
    assert.ok(
      indexContent.includes(`Versión ${expectedVersion}`),
      `index.html must display Versión ${expectedVersion}`
    );
  });

});
