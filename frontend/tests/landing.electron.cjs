/* Optional native smoke test. First build with VERCEL unset (relative file assets). */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { _electron: electron } = require(process.env.ALGOLOOM_PLAYWRIGHT_PATH || 'playwright-core');
const { mockClient } = require('./fixtures/auth.cjs');
const root = path.resolve(__dirname, '../..');
const output = path.resolve(process.env.ALGOLOOM_ELECTRON_QA_OUTPUT || path.join(root, 'artifacts/landing'));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'algoloom-electron-qa-'));
const withTimeout = async (promise, message) => {
  let timer;
  try { return await Promise.race([promise, new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), 10000);
  })]); } finally { clearTimeout(timer); }
};

(async () => {
  const env = { ...process.env, ALGOLOOM_ELECTRON_QA_PROFILE: profile,
    VITE_SUPABASE_URL: 'https://landing-qa.example.invalid', VITE_SUPABASE_ANON_KEY: 'test-only' };
  // IDE terminals can inherit this from their own Electron host.
  delete env.ELECTRON_RUN_AS_NODE;
  const app = await electron.launch({
    executablePath: require('electron'),
    args: [path.join(__dirname, 'fixtures/electron-main.cjs')],
    env,
  });
  try {
    const page = await app.firstWindow();
    const errors = [], failures = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('requestfailed', request => failures.push({url:request.url(), error:request.failure()?.errorText}));
    await page.context().route(/^https?:/, route => route.abort());
    await page.addInitScript(mockClient);
    await page.emulateMedia({ reducedMotion:'reduce' });
    const entry = pathToFileURL(path.resolve(process.env.ALGOLOOM_ELECTRON_QA_DIST || path.join(root, 'frontend/dist'), 'index.html')).href;
    await app.evaluate(async (_electron, url) => { await global.__qaWindow.loadURL(url + '#/'); }, entry);
    await page.getByRole('button', {name:/Run & Visualize|Run trace/}).first().waitFor();
    await page.locator('.monaco-editor .view-lines').first().waitFor();
    assert.equal(await page.locator('#hero-heading').count(), 0);
    assert.equal(await page.evaluate(() => window.electronAPI.env.isElectron), true);
    assert.equal(await app.evaluate(() => global.__qaWindow.isVisible()), false);
    await page.getByRole('button', {name:'Switch to light theme'}).click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.algoloomTheme), 'light');
    await page.getByLabel('Programming language').selectOption('javascript');
    // Exercise both configured worker constructors explicitly; syntax-only
    // languages do not necessarily request a worker during an idle smoke test.
    await page.evaluate(() => {
      window.__nativeQaWorkers = ['editorWorkerService', 'javascript'].map(label => self.MonacoEnvironment.getWorker('', label));
    });
    const deadline = Date.now() + 10000;
    const hasBothWorkers = () => ['editor.worker-', 'ts.worker-'].every(name => page.workers().some(worker => worker.url().includes(name)));
    while (!hasBothWorkers() && Date.now() < deadline) await page.waitForTimeout(100);
    assert.ok(hasBothWorkers(), `Both Monaco workers must start from file URLs: ${JSON.stringify({errors,failures})}`);
    const workers = [];
    for (const worker of page.workers()) workers.push(await withTimeout(
      worker.evaluate(() => ({url:location.href, initialized:typeof self.onmessage === 'function'})),
      `Worker did not initialize: ${worker.url()}`,
    ));
    assert.ok(workers.every(worker => worker.url.startsWith('file:') && worker.initialized), 'Local workers must initialize');
    await page.reload();
    await page.getByRole('button', {name:/Run & Visualize|Run trace/}).first().waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.algoloomTheme), 'light');
    await page.evaluate(() => { location.hash = '#/algorithms?category=sorting&algorithm=bubble-sort'; });
    await page.getByRole('button', {name:'Bubble Sort',exact:true}).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.algoloomTheme), 'light');
    assert.ok(await app.evaluate(() => global.__qaRecentReads <= 4), 'Desktop subscriptions must stay bounded across remount');
    assert.deepEqual(errors, []);
    assert.deepEqual(failures.filter(failure => failure.url.startsWith('file:')), []);
    fs.mkdirSync(output, {recursive:true});
    const result = {electron:await app.evaluate(({app}) => process.versions.electron), entry, workers, errors, failures,
      checks:['Real sandboxed preload and hidden native window','Relative file assets and Monaco workers','Authenticated hash-root workspace with isolated fake auth','Theme persistence through reload and hash navigation','Bounded desktop subscriptions'],
      limits:'Renderer harness only; installer, real main-process backend, updater, filesystem actions and live Supabase are not exercised.'};
    fs.writeFileSync(path.join(output, 'electron-results.json'), JSON.stringify(result,null,2));
    console.log(JSON.stringify(result,null,2));
  } finally {
    await app.close();
    // Only remove this script-owned temporary profile, never the user's app data.
    if (path.dirname(profile) === os.tmpdir() && path.basename(profile).startsWith('algoloom-electron-qa-')) fs.rmSync(profile,{recursive:true,force:true});
  }
})().catch(error => { console.error(error); process.exitCode=1; });
