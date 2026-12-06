// Optional production audit; tools live outside the project dependency graph.
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { pathToFileURL } = require('node:url');
const qa = createRequire(path.join(process.env.ALGOLOOM_QA_MODULES || process.cwd(), 'qa.cjs'));
const directory = path.resolve(__dirname, '../../artifacts/landing');
const mode = process.argv[2] === 'desktop' ? 'desktop' : 'mobile';

(async () => {
  const launcher = await import(pathToFileURL(qa.resolve('chrome-launcher')).href);
  const lighthouseEntry = qa.resolve('lighthouse');
  const { default: lighthouse } = await import(pathToFileURL(lighthouseEntry).href);
  const { default: desktopConfig } = await import(pathToFileURL(path.join(path.dirname(lighthouseEntry), 'config/desktop-config.js')).href);
  const chrome = await launcher.launch({
    chromePath: process.env.CHROME_PATH,
    chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'],
  });
  try {
    const result = await lighthouse(process.env.ALGOLOOM_TEST_URL || 'http://127.0.0.1:5280/', {
      port: chrome.port,
      output: 'html',
      logLevel: 'error',
      onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
    }, mode === 'desktop' ? desktopConfig : undefined);
    if (!result || result.lhr.runtimeError) throw new Error(result?.lhr.runtimeError?.message || 'No Lighthouse result');
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, `lighthouse-${mode}.report.json`), JSON.stringify(result.lhr, null, 2));
    fs.writeFileSync(path.join(directory, `lighthouse-${mode}.report.html`), result.report);
    console.log(JSON.stringify({
      mode, version: result.lhr.lighthouseVersion,
      scores: Object.fromEntries(Object.entries(result.lhr.categories).map(([key, category]) => [key, category.score * 100])),
      metrics: Object.fromEntries(['largest-contentful-paint', 'cumulative-layout-shift', 'total-blocking-time', 'speed-index'].map((key) => [key, result.lhr.audits[key].displayValue])),
    }, null, 2));
  } finally {
    // Windows profile cleanup can keep the CLI alive after a completed report.
    await Promise.race([chrome.kill(), new Promise((resolve) => setTimeout(resolve, 5000))]);
  }
})().then(() => process.exit(0)).catch((error) => { console.error(error); process.exit(1); });
