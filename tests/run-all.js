/**
 * tests/run-all.js
 * 
 * Master Test Suite Orchestrator for LOG Calendar
 * Zero external dependencies: Uses Node.js 24 native spawnSync.
 * Executes all 4 test tiers sequentially and prints a summary report.
 * 
 * Usage:
 *   node tests/run-all.js
 *   node --test tests/*.test.js
 */

const { spawnSync } = require('node:child_process');
const path = require('node:path');

const PROJECT_ROOT = path.resolve(__dirname, '..');

const TIERS = [
  {
    name: 'Tier 1: Syntax & Static Integrity',
    file: 'tests/tier1-syntax.test.js',
    scope: 'JS node -c syntax, asset JSON, HTML DOM ID elements'
  },
  {
    name: 'Tier 2: Domain Logic & Focus Dynamics',
    file: 'tests/tier2-domain.test.js',
    scope: '52-week curriculum, ISO week math, Monday transitions, reflections'
  },
  {
    name: 'Tier 3: State & Persistence Regression Guard',
    file: 'tests/tier3-state-regression.test.js',
    scope: 'Time arithmetic, stats calculations, habit streak isolation, schema migration'
  },
  {
    name: 'Tier 4: Real-World E2E Simulation Scenarios',
    file: 'tests/tier4-e2e-simulation.test.js',
    scope: 'Quote modal interactions, instant bilingual toggling, tutorial lifecycle'
  }
];

function runSuite() {
  console.log('='.repeat(78));
  console.log('   LOG CALENDAR - AUTOMATED TEST SUITE (ZERO RUNTIME DEPENDENCIES)');
  console.log('   Runtime: Node.js ' + process.version + ' | Native Runner: node:test & node:vm');
  console.log('='.repeat(78));
  console.log('');

  const startTime = Date.now();
  const results = [];
  let totalPass = 0;
  let totalFail = 0;

  for (let i = 0; i < TIERS.length; i++) {
    const tier = TIERS[i];
    const fullPath = path.join(PROJECT_ROOT, tier.file);
    const tierStart = Date.now();

    process.stdout.write(`[Tier ${i + 1}/4] Running ${tier.name}... `);

    const res = spawnSync(process.execPath, ['--test', fullPath], {
      cwd: PROJECT_ROOT,
      encoding: 'utf8',
      env: { ...process.env, NODE_ENV: 'test' }
    });

    const tierDuration = Date.now() - tierStart;
    const output = (res.stdout || '') + (res.stderr || '');

    // Parse pass/fail counts from node:test output
    const passMatch = output.match(/ℹ pass (\d+)/);
    const failMatch = output.match(/ℹ fail (\d+)/);

    const passCount = passMatch ? parseInt(passMatch[1], 10) : 0;
    const failCount = failMatch ? parseInt(failMatch[1], 10) : (res.status !== 0 ? 1 : 0);

    totalPass += passCount;
    totalFail += failCount;

    const isOk = res.status === 0 && failCount === 0;

    if (isOk) {
      console.log(`\x1b[32mPASS\x1b[0m (${passCount} tests in ${tierDuration}ms)`);
    } else {
      console.log(`\x1b[31mFAIL\x1b[0m (${failCount} failures in ${tierDuration}ms)`);
      if (res.stderr) console.error(res.stderr);
    }

    results.push({
      tier: tier.name,
      file: tier.file,
      passed: isOk,
      passCount,
      failCount,
      duration: tierDuration,
      output: isOk ? null : output
    });
  }

  const totalDuration = Date.now() - startTime;

  console.log('');
  console.log('-'.repeat(78));
  console.log('SUMMARY TEST REPORT');
  console.log('-'.repeat(78));
  console.log(`Total Suites:     ${TIERS.length}`);
  console.log(`Total Tests Run:  ${totalPass + totalFail}`);
  console.log(`Passed:           \x1b[32m${totalPass}\x1b[0m`);
  console.log(`Failed:           ${totalFail > 0 ? `\x1b[31m${totalFail}\x1b[0m` : '0'}`);
  console.log(`Total Duration:   ${totalDuration}ms`);
  console.log('-'.repeat(78));

  // If any failure, print output details
  const failedSuites = results.filter(r => !r.passed);
  if (failedSuites.length > 0) {
    console.log('\nFAILURES DETAIL:');
    for (const f of failedSuites) {
      console.log(`\n--- ${f.tier} (${f.file}) ---`);
      console.log(f.output);
    }
    process.exit(1);
  } else {
    console.log('\n\x1b[32m>>> ALL 4 TEST TIERS PASSED WITH 100% SUCCESS <<<\x1b[0m\n');
    process.exit(0);
  }
}

runSuite();
