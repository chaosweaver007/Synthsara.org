// Run against a locally built portal; see docs/chamber-persistence-acceptance.md.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const {pathToFileURL} = require('node:url');
const {chromium, devices} = require('playwright');

const base = new URL(process.env.CHAMBER_TEST_ORIGIN || 'http://127.0.0.1:38771');
assert.match(base.hostname, /^(127\.0\.0\.1|localhost|\[::1\])$/, 'Use a loopback-only test server');
const trials = Number(process.env.CHAMBER_RELOAD_TRIALS || 100);
assert.ok(Number.isSafeInteger(trials) && trials >= 100, 'Release gate requires at least 100 trials');
const canary = 'CHAMBER-REGRESSION-SYNTHETIC';

async function launch() {
  if (!process.env.CHAMBER_CHROMIUM_ADAPTER) return chromium.launch();
  const adapter = (await import(pathToFileURL(process.env.CHAMBER_CHROMIUM_ADAPTER))).default;
  return chromium.launch({executablePath: await adapter.executablePath(), args: adapter.args});
}

async function main() {
  const browser = await launch();
  try {
    const ctx = await browser.newContext({...devices['Pixel 7'], acceptDownloads: true});
    const page = await ctx.newPage();
    page.setDefaultTimeout(10000);
    const unexpected = [];
    const errors = [];
    ctx.on('request', req => {
      const url = new URL(req.url());
      const content = req.postData() ?? '';
      if (url.origin !== base.origin || req.method() !== 'GET' ||
          !(url.pathname === '/favicon.ico' || url.pathname.startsWith('/_next/static/') ||
            /^\/(_next\/data\/[^/]+\/)?(chamber|mirror)(\.json)?$/.test(url.pathname)) ||
          req.url().includes(canary) || content !== '') {
        unexpected.push([req.method(), url.origin, url.pathname]);
      }
    });
    page.on('websocket', () => unexpected.push(['WebSocket']));
    page.on('pageerror', err => errors.push(err.message));
    const draft = page.getByRole('textbox', {name: 'Private draft'});
    const status = page.getByRole('status');
    const show = expected => status.getByText(expected, {exact: true}).waitFor();
    const checkBody = async expected => assert.equal(await draft.inputValue(), expected);
    const waitReady = () => page.waitForFunction(() => {
      const textarea = document.querySelector('textarea[aria-label="Private draft"]');
      return textarea && !textarea.disabled;
    });
    const locate = () => page.goto(new URL('/chamber', base).href);
    const controls = (key, val) => page.evaluate(([key, val]) => {
      window.chamberTest[key] = val;
    }, [key, val]);
    const pending = () => page.waitForFunction(() => window.chamberTest.held.length > 0);
    const release = () => page.evaluate(() => window.chamberTest.held.shift()());
    const readCommitted = () => page.evaluate(() => new Promise((resolve, reject) => {
      const open = indexedDB.open('synthsara-sanctum-v1', 1);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction('manifestation_drafts');
        const get = tx.objectStore('manifestation_drafts').get('active');
        tx.oncomplete = () => { db.close(); resolve(get.result?.body); };
        tx.onabort = () => { db.close(); reject(tx.error); };
      };
    }));
    await page.addInitScript(() => {
      const t = window.chamberTest = {hold: false, held: [], failOpen: sessionStorage.getItem('chamber-test-fail-open') === '1', failWrite: ''};
      const open = IDBFactory.prototype.open;
      IDBFactory.prototype.open = function(name, ...args) {
        if (t.failOpen && name === 'synthsara-sanctum-v1') throw new DOMException('Test open failure', 'SecurityError');
        return open.call(this, name, ...args);
      };
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function(...args) {
        if (this.name !== 'manifestation_drafts') return put.apply(this, args);
        if (t.failWrite === 'quota') throw new DOMException('Test quota failure', 'QuotaExceededError');
        const request = put.apply(this, args);
        if (t.failWrite === 'abort') request.addEventListener('success', () => {
          t.requestSucceeded = true;
          this.transaction.abort();
        }, {once: true});
        return request;
      };
      const complete = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete');
      Object.defineProperty(IDBTransaction.prototype, 'oncomplete', {
        ...complete,
        set(handler) {
          if (!handler || this.mode !== 'readwrite' || !this.objectStoreNames.contains('manifestation_drafts')) {
            return complete.set.call(this, handler);
          }
          return complete.set.call(this, event => {
            if (t.hold) t.held.push(() => handler.call(this, event));
            else handler.call(this, event);
          });
        },
      });
    });

    // A completed earlier write must not acknowledge a newer draft, including
    // through same-document client navigation away and back.
    await locate();
    await waitReady();
    await controls('hold', true);
    const older = canary + '-older';
    const newer = canary + '-newer';
    await draft.fill(older);
    await pending();
    await draft.fill(newer);
    await show('Saving locally…');
    assert.equal(await readCommitted(), older);
    await page.getByRole('link', {name: 'Personal Mirror'}).click();
    await page.getByRole('heading', {name: 'Personal Mirror'}).waitFor();
    await page.getByRole('link', {name: 'Manifestation Chamber'}).click();
    await show('Saving locally…');
    await checkBody(newer);
    // Simulate Android background/foreground events with a write pending.
    // Keep both acknowledgments gated until foregrounding, as a suspended
    // document would not be able to process these IndexedDB callbacks.
    await page.evaluate(() => {
      Object.defineProperties(document, {
        hidden: {configurable: true, value: true},
        visibilityState: {configurable: true, value: 'hidden'},
      });
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new PageTransitionEvent('pagehide', {persisted: true}));
      document.dispatchEvent(new Event('freeze'));
    });
    await new Promise(resolve => setTimeout(resolve, 250));
    await show('Saving locally…');
    assert.equal(await readCommitted(), older);
    await page.evaluate(() => {
      delete document.hidden;
      delete document.visibilityState;
      document.dispatchEvent(new Event('resume'));
      window.dispatchEvent(new PageTransitionEvent('pageshow', {persisted: true}));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await release();
    await pending();
    await show('Saving locally…');
    assert.equal(await readCommitted(), newer);
    await controls('hold', false);
    await release();
    await show('Saved locally');
    await page.reload();
    await show('Restored local draft');
    await checkBody(newer);
    console.log('PASS: stale save completion, client navigation, simulated mobile background/foreground');

    // Exercise the synchronous quota exception and a real aborted IDB transaction.
    let previous = newer;
    for (const mode of ['quota', 'abort']) {
      const unsaved = canary + '-' + mode;
      await controls('failWrite', mode);
      await draft.fill(unsaved);
      await show('Not saved locally');
      await page.getByRole('alert').getByText(/A local save failed/).waitFor();
      await checkBody(unsaved);
      if (mode === 'abort') assert.equal(await page.evaluate(() => window.chamberTest.requestSucceeded), true);
      assert.equal(await readCommitted(), previous);
      const [download] = await Promise.all([
        page.waitForEvent('download'), page.getByRole('button', {name: 'Export JSON'}).click(),
      ]);
      assert.equal(JSON.parse(await fs.readFile(await download.path(), 'utf8')).body, unsaved);
      await controls('failWrite', '');
      await page.getByRole('button', {name: 'Retry local save'}).click();
      await show('Saved locally');
      assert.equal(await readCommitted(), unsaved);
      previous = unsaved;
    }
    await page.evaluate(() => sessionStorage.setItem('chamber-test-fail-open', '1'));
    await page.reload();
    await show('Local storage unavailable');
    await page.getByRole('alert').getByText(/local draft could not be opened/).waitFor();
    assert.equal(await draft.isDisabled(), true);
    await page.evaluate(() => sessionStorage.removeItem('chamber-test-fail-open'));
    await controls('failOpen', false);
    await page.getByRole('button', {name: 'Retry opening draft'}).click();
    await show('Restored local draft');
    await checkBody(previous);
    // Use a fresh page for the regression trials without the forced open error.
    await page.close();
    const reloadPage = await ctx.newPage();
    reloadPage.setDefaultTimeout(10000);
    reloadPage.on('websocket', () => unexpected.push(['WebSocket']));
    reloadPage.on('pageerror', err => errors.push(err.message));
    const input = reloadPage.getByRole('textbox', {name: 'Private draft'});
    const label = reloadPage.getByRole('status');
    await reloadPage.goto(new URL('/chamber', base).href);
    await label.getByText('Restored local draft', {exact: true}).waitFor();
    console.log('PASS: quota exception, transaction abort after request success, export, retry, open failure');

    let mismatches = 0;
    for (let n = 0; n < trials; n++) {
      const expected = canary + '-' + n + '\nLast line: exact.';
      await input.evaluate((el, expected) => {
        const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
        for (let i = 0; i < 40; i++) {
          set.call(el, i === 39 ? expected : expected + ' (incomplete ' + i + ')');
          el.dispatchEvent(new Event('input', {bubbles: true}));
        }
      }, expected);
      await label.getByText('Saved locally', {exact: true}).waitFor();
      await reloadPage.reload();
      await label.getByText('Restored local draft', {exact: true}).waitFor();
      if (await input.inputValue() !== expected) mismatches++;
    }
    console.log('Immediate reload after save confirmation: ' + mismatches + '/' + trials + ' mismatches');
    assert.equal(mismatches, 0);
    assert.deepEqual(unexpected, [], 'No unexpected requests or draft data transmission');
    assert.deepEqual(errors, [], 'No uncaught browser errors');
    console.log('PASS: network trace contained only expected local GETs; no draft transmission');
  } finally {
    await browser.close();
  }
}

main().catch(e => { console.error(e); process.exitCode = 1; });
