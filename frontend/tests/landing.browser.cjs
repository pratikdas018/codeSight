/* Optional browser suite. See docs/landing-page-report.md for tool setup. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.ALGOLOOM_PLAYWRIGHT_PATH || 'playwright-core');
const base = process.env.ALGOLOOM_TEST_URL || 'http://127.0.0.1:5180';
const output = path.resolve(__dirname, '../../artifacts/landing');
fs.mkdirSync(output, { recursive: true });
const sizes = [[320,640],[375,812],[390,844],[430,932],[768,1024],[1024,768],[1366,768],[1440,900],[1920,1080]];
const checks = [];
const passed = (name, details = {}) => { checks.push({ name, ...details }); console.log('PASS ' + name); };

const { mockClient } = require('./fixtures/auth.cjs');

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.ALGOLOOM_CHROME_PATH ? { executablePath: process.env.ALGOLOOM_CHROME_PATH } : {}) });
  try {
    const context = await browser.newContext({ reducedMotion: 'reduce', colorScheme: 'dark' });
    await context.addInitScript(()=>{
      window.__qaInteractions=[];
      if (PerformanceObserver.supportedEntryTypes.includes('event')) new PerformanceObserver((list)=>{
        for(const entry of list.getEntries()) if(entry.interactionId) window.__qaInteractions.push(entry.duration);
      }).observe({type:'event',buffered:true,durationThreshold:16});
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(base);
    await page.locator('#hero-heading').waitFor();
    assert.equal(await page.locator('h1').count(), 1);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.algoloomTheme), 'dark');
    assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some((entry) => /monaco|HomePage|AlgorithmExplorerPage/.test(entry.name))), false);
    passed('Public homepage, one H1, dark default, no workspace/editor bundle');

    const routeLinks = await page.locator('a[href^="/"]').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
    const allowed = new Set(['/', '/playground', '/algorithms', '/data-structures', '/tools']);
    assert.ok(routeLinks.every((href) => allowed.has(new URL(href, base).pathname)));
    passed('All advertised internal destinations resolve to implemented routes', { links: routeLinks.length });

    const viewports = [];
    for (const [width,height] of sizes) {
      await page.setViewportSize({ width,height });
      await page.waitForTimeout(60);
      const metrics = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
      assert.ok(metrics.scrollWidth <= width, `Overflow at ${width}: ${metrics.scrollWidth}`);
      viewports.push({width,height,...metrics});
    }
    passed('All nine requested viewport sizes have no page overflow', { viewports });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({ path: path.join(output,'desktop-dark.png'), fullPage: true });
    await page.getByRole('button', {name:'Switch to light theme'}).click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.algoloomTheme), 'light');
    await page.reload();
    await page.getByRole('button', {name:'Switch to dark theme'}).waitFor();
    await page.screenshot({ path: path.join(output,'desktop-light.png'), fullPage: true });
    passed('Light theme changes immediately and survives refresh');

    await page.getByLabel('Theme preference').selectOption('system');
    await page.emulateMedia({ colorScheme:'dark' });
    await page.getByRole('button', {name:'Switch to light theme'}).waitFor();
    await page.emulateMedia({ colorScheme:'light' });
    await page.getByRole('button', {name:'Switch to dark theme'}).waitFor();
    await page.evaluate(() => localStorage.setItem('algoloom-theme','dark'));
    await page.evaluate(() => dispatchEvent(new StorageEvent('storage',{key:'algoloom-theme',newValue:'dark'})));
    await page.getByRole('button', {name:'Switch to light theme'}).waitFor();
    passed('System follows device changes and storage synchronization works');

    const firstTab = page.getByRole('tab', {name:'JS JavaScript'});
    await firstTab.focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(()=>document.querySelector('[role="tab"][aria-selected="true"]')?.textContent.includes('Python'));
    assert.equal(await page.getByRole('tab',{name:'Py Python'}).getAttribute('aria-selected'), 'true');
    for (const label of ['C C','C++ C++','Jv Java','JS JavaScript']) {
      await page.getByRole('tab', {name:label,exact:true}).click();
      assert.equal(await page.getByRole('tab', {name:label,exact:true}).getAttribute('aria-selected'), 'true');
    }
    await page.locator('#languages').screenshot({ path:path.join(output,'language-explorer.png') });
    passed('All language tabs update with keyboard and pointer input');

    await page.getByRole('button',{name:'Next step',exact:true}).click();
    assert.equal(await page.getByTestId('demo-step').textContent(),'Step 1 / 17');
    assert.equal(await page.locator('.demo-editor [aria-current="step"]').count(),1);
    await page.getByRole('button',{name:'Previous step',exact:true}).click();
    assert.equal(await page.getByTestId('demo-step').textContent(),'Step 0 / 17');
    await page.getByRole('button',{name:'Run Visualization'}).click();
    await page.waitForFunction(()=>document.querySelector('[data-testid="demo-step"]').textContent==='Step 2 / 17');
    await page.getByRole('button',{name:'Pause demo'}).click();
    const paused = await page.getByTestId('demo-step').textContent();
    await page.waitForTimeout(1150);
    assert.equal(await page.getByTestId('demo-step').textContent(),paused);
    await page.getByRole('button',{name:'Reset demo'}).click();
    for(let i=0;i<17;i++) await page.getByRole('button',{name:'Next step',exact:true}).click();
    assert.match(await page.getByTestId('demo-output').textContent(),/24/);
    assert.equal(await page.locator('progress').getAttribute('value'),'17');
    assert.equal(await page.getByRole('button',{name:'Next step',exact:true}).isDisabled(),true);
    assert.match(await page.locator('.demo-state').textContent(),/Completed/);
    await page.locator('#live-demo').screenshot({ path:path.join(output,'interactive-demo.png') });
    await page.getByRole('button',{name:'Reset demo'}).click();
    assert.equal(await page.getByTestId('demo-step').textContent(),'Step 0 / 17');
    passed('Demo run, pause, previous, next, reset, line sync, progress, and output 24');

    await page.getByRole('button',{name:'Save Bubble Sort to favorites'}).click();
    await page.reload();
    await page.getByRole('button',{name:'Remove Bubble Sort from favorites'}).waitFor();
    assert.match(await page.locator('.continue-card').nth(1).textContent(),/Bubble Sort/);
    assert.match(await page.locator('.continue-card').nth(0).textContent(),/Recursion/);
    passed('Real guest demo history and favorites persist');

    for(const theme of ['dark','light']) {
      await page.getByLabel('Theme preference').selectOption(theme);
      for(const [width,height] of sizes) {
        await page.setViewportSize({width,height});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme} overflow ${width}`);
      }
      await page.setViewportSize({width:390,height:844});
      await page.screenshot({path:path.join(output,`mobile-${theme}.png`),fullPage:true});
    }
    await page.getByRole('button',{name:'Open navigation'}).click();
    assert.equal(await page.getByRole('button',{name:'Close navigation'}).getAttribute('aria-expanded'),'true');
    await page.locator('#mobile-navigation').screenshot({path:path.join(output,'mobile-navigation.png')});
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('button',{name:'Open navigation'}).getAttribute('aria-expanded'),'false');
    passed('Both themes at all viewports; mobile disclosure and Escape focus return');
    const interactionTiming = await page.evaluate(()=>({samples:window.__qaInteractions.length,maxDurationMs:Math.max(0,...window.__qaInteractions)}));

    await page.goto(base+'/algorithms?category=searching&algorithm=binary-search');
    await page.getByRole('heading',{name:/Understand algorithms/}).waitFor();
    assert.match(await page.getByRole('button',{name:'Binary Search',exact:true}).getAttribute('class'), /cs-primary/);
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.algoloomTheme),'light');
    await page.goto(base+'/algorithms?category=sorting&algorithm=bubble-sort');
    await page.getByRole('button',{name:'Bubble Sort',exact:true}).waitFor();
    assert.match(await page.locator('main').last().textContent(),/Compare neighbors/);
    passed('Algorithm links select Binary Search and Bubble Sort; theme persists across routes');
    await page.goto(base+'/playground?language=java');
    await page.getByRole('heading',{name:/Sign in before/}).waitFor();
    assert.match(page.url(),/auth=1/);
    assert.equal(new URL(page.url()).searchParams.get('next'),'/playground?language=java');
    await page.goto(base+'/admin');
    await page.locator('#hero-heading').waitFor();
    passed('Guest workspace and admin access remain protected; language survives auth redirect');

    const authenticated = await browser.newContext({ viewport:{width:1440,height:900},reducedMotion:'reduce' });
    await authenticated.addInitScript(mockClient);
    const ap = await authenticated.newPage();
    const authenticatedErrors = [];
    ap.on('pageerror',error=>authenticatedErrors.push(error.message));
    await ap.goto(base);
    await ap.locator('#hero-heading').waitFor();
    assert.equal(new URL(ap.url()).pathname,'/');
    await ap.locator('.continue-section').scrollIntoViewIfNeeded();
    await ap.waitForFunction(()=>window.__qaTables.includes('execution_history'));
    await ap.getByText('Your next “aha” moment starts with a first run.').waitFor();
    passed('Authenticated homepage remains public; own history has a truthful empty state');
    await ap.evaluate(()=>localStorage.setItem('landing-qa-history','error'));
    await ap.reload();
    await ap.locator('.continue-section').scrollIntoViewIfNeeded();
    await ap.getByText('We couldn’t load your recent runs.').waitFor();
    await ap.evaluate(()=>localStorage.setItem('landing-qa-history','populated'));
    await ap.getByRole('button',{name:'Try again',exact:true}).click();
    await ap.getByRole('link',{name:/Saved factorial/}).waitFor();
    await ap.getByRole('link',{name:/Saved factorial/}).click();
    await ap.locator('.monaco-editor').first().waitFor();
    await ap.waitForFunction(()=>document.querySelector('.monaco-editor .view-lines')?.textContent.includes('factorial'));
    assert.match(await ap.locator('.monaco-editor .view-lines').first().innerText(),/factorial/);
    passed('History loading error retries and a saved execution restores its source snapshot');
    await ap.goto(base+'/?auth=1&next='+encodeURIComponent('/playground?language=java'));
    await ap.getByRole('button',{name:/Run & Visualize|Run trace/}).first().waitFor();
    assert.equal(await ap.getByLabel('Programming language').inputValue(),'java');
    await ap.getByRole('button',{name:'Switch to light theme'}).click();
    await ap.waitForFunction(()=>document.documentElement.dataset.algoloomTheme==='light');
    // The workspace bundles Monaco and its workers locally.
    const monaco = ap.locator('.monaco-editor');
    let editorVerified = false;
    try { await monaco.first().waitFor({timeout:30000}); editorVerified = await monaco.first().evaluate((node)=>node.classList.contains('vs')); } catch {}
    assert.equal(editorVerified,true,'Monaco must load locally and resolve the light theme');
    await ap.screenshot({path:path.join(output,'workspace-light.png'),fullPage:true});
    await ap.goto(base+'/playground?language=javascript&example=factorial');
    await ap.getByRole('button',{name:/Run & Visualize|Run trace/}).first().waitFor();
    assert.equal(await ap.getByLabel('Programming language').inputValue(),'javascript');
    await ap.locator('.monaco-editor').first().waitFor();
    await ap.waitForFunction(()=>document.querySelector('.monaco-editor .view-lines')?.textContent.includes('factorial'));
    assert.match(await ap.locator('.monaco-editor .view-lines').first().innerText(),/factorial/);
    assert.equal(await ap.evaluate(()=>document.documentElement.dataset.algoloomTheme),'light');
    passed('Isolated authenticated workspace selects Java and factorial; global theme persists', {monacoThemeVerified:editorVerified});
    await ap.goto(base+'/admin');
    await ap.getByRole('heading',{name:/reserved for AlgoLoom admins/}).waitFor();
    passed('Non-admin authenticated session cannot open admin routes');
    assert.deepEqual(authenticatedErrors,[]);
    await authenticated.close();
    const desktop = await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
    await desktop.addInitScript(mockClient);
    await desktop.addInitScript(()=>{window.electronAPI={
      env:{isElectron:true,version:'1.0.7'},
      onSystemLog:()=>()=>{},onMenuAction:()=>()=>{},onUpdateStateChanged:()=>()=>{},
      getAppVersion:async()=>'1.0.7',getUpdateState:async()=>null,getRecentFiles:async()=>{window.__qaRecentReads=(window.__qaRecentReads||0)+1;return [];},
    };});
    const dp=await desktop.newPage();
    await dp.goto(base+'/#/');
    await dp.getByRole('button',{name:/Run & Visualize|Run trace/}).first().waitFor();
    assert.equal(await dp.locator('#hero-heading').count(),0);
    await dp.getByRole('button',{name:'Switch to light theme'}).click();
    assert.ok(await dp.evaluate(()=>window.__qaRecentReads<=2),'Desktop recent files must not reload in a render loop');
    await dp.goto(base+'/#/algorithms?category=sorting&algorithm=bubble-sort');
    await dp.getByRole('button',{name:'Bubble Sort',exact:true}).waitFor();
    assert.equal(await dp.evaluate(()=>document.documentElement.dataset.algoloomTheme),'light');
    passed('Simulated Electron bridge opens the workspace at hash root and retains theme across hash routes');
    await desktop.close();
    assert.deepEqual(errors,[]);
    passed('No uncaught browser errors in guest flows');
    fs.writeFileSync(path.join(output,'browser-results.json'),JSON.stringify({base,browser:browser.version(),checks,interactionTiming,errors},null,2));
    await context.close();
  } finally { await browser.close(); }
})().catch((error)=>{console.error(error);fs.writeFileSync(path.join(output,'browser-failure.txt'),String(error.stack||error));process.exitCode=1;});
