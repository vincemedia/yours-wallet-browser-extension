import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer';

// Chrome for Testing uses an ephemeral profile. No real wallet or signing keys.
const browser = await puppeteer.launch({
  headless: true,
  enableExtensions: [resolve('build')],
  defaultViewport: null,
  args: ['--window-size=1280,920', '--enable-unsafe-swiftshader'],
});
try {
  const target = await browser.waitForTarget(
    (t) => t.type() === 'service_worker' && t.url().endsWith('/background.js'),
  );
  const worker = await target.worker();
  const url = target.url().replace('background.js', 'index.html');
  const view = async (suffix = '') => {
    const t = await browser.waitForTarget((t) => t.url() === url + suffix, { timeout: 10000 });
    const page = await t.asPage();
    await page.waitForSelector('[aria-label="Wallet view"]');
    return page;
  };
  const toggle = async (page, label) => {
    await page.click('[aria-label="Wallet view"]');
    const item = await page.waitForSelector('[role=menuitem]');
    assert.equal(await item.evaluate((el) => el.innerText.trim()), label);
    await item.click();
  };
  const otherWindow = await worker.evaluate(async () => {
    const other = await chrome.windows.create({ focused: false, url: 'about:blank' });
    const current = (await chrome.windows.getAll()).find((w) => w.id !== other.id);
    await chrome.windows.update(current.id, { focused: true });
    await chrome.action.openPopup({ windowId: current.id });
    return other.id;
  });
  const popup = await view();
  await popup.click('[aria-label="Wallet view"]');
  await popup.waitForSelector('[role=menu]');
  await popup.keyboard.press('Escape');
  await popup.waitForFunction(() => document.activeElement?.ariaLabel === 'Wallet view');
  await toggle(popup, 'Open in side panel');
  const panel = await view('?sidePanel=1');
  assert.equal(await panel.evaluate(() => document.querySelector('#root > div').clientHeight === innerHeight), true);
  await worker.evaluate(async () => {
    await chrome.tabs.create({ active: false, url: 'about:blank' });
    await chrome.tabs.update({ url: 'chrome://version/' });
  });
  await panel.waitForFunction(
    async (otherId) => {
      const tabs = await chrome.tabs.query({});
      return (
        tabs.length === 3 &&
        (
          await Promise.all(
            tabs.map(async (t) => {
              const popup = await chrome.action.getPopup({ tabId: t.id });
              return t.status === 'complete' && (t.windowId === otherId ? popup.endsWith('index.html') : popup === '');
            }),
          )
        ).every(Boolean)
      );
    },
    { timeout: 10000 },
    otherWindow,
  );
  await toggle(panel, 'Switch to popup');
  const back = await view();
  await back.waitForFunction(async () =>
    (await Promise.all((await chrome.tabs.query({})).map((t) => chrome.action.getPopup({ tabId: t.id })))).every((p) =>
      p.endsWith('index.html'),
    ),
  );
  console.log('Popup, focus return, side panel, navigation and per-window toolbar routing passed');
  await back.evaluate(() => window.close());
  const page = await browser.newPage();
  await page.setViewport({ width: 330, height: 740 });
  await page.goto(url);
  await page.waitForSelector('iframe');
  await page.click('button');
  await page.waitForFunction(() => document.body.innerText.includes('Create New Wallet'));
  await page.evaluate(() =>
    [...document.querySelectorAll('button')].find((b) => b.innerText.includes('Create New Wallet')).click(),
  );
  await page.waitForSelector('[aria-pressed=true]');
  assert.equal(await page.$eval('[aria-pressed=true]', (b) => b.innerText), 'Mainnet');
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.innerText === 'Testnet').click());
  await page.waitForFunction(() => document.querySelector('[aria-pressed=true]')?.innerText === 'Testnet');
  console.log('Mainnet default and Testnet selection passed');
  await page.close();

  const wallet = await browser.newPage();
  await wallet.setViewport({ width: 330, height: 740 });
  const art = readFileSync('public/brand/icon-512.png');
  let requests = 0;
  await wallet.setRequestInterception(true);
  wallet.on('request', (req) => {
    if (req.url().includes('/content/')) {
      requests++;
      void req.respond({ contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' }, body: art });
    } else if (req.url().startsWith('https:')) void req.abort();
    else void req.continue();
  });
  await wallet.evaluateOnNewDocument(() => {
    const send = chrome.runtime.sendMessage.bind(chrome.runtime);
    window.spends = 0;
    chrome.runtime.sendMessage = (message, ...args) => {
      if (message.action === 'listOutputs') {
        const outpoint = '1'.repeat(64) + '.0';
        const output = {
          outpoint,
          tags: ['type:image/png', 'name:Public artwork', 'ordlock', 'id:' + outpoint],
          customInstructions: JSON.stringify({ name: 'Private label' }),
          satoshis: 1,
          spendable: true,
        };
        args[0]({ success: true, data: { totalOutputs: 1, outputs: [output] } });
        return;
      }
      if (['createAction', 'signAction'].includes(message.action)) {
        window.spends++;
        throw Error('Unexpected transaction');
      }
      return send(message, ...args);
    };
  });
  await worker.evaluate(async () => {
    const account = (name) => ({
      name,
      network: 'testnet',
      addresses: { identityAddress: name },
      encryptedKeys: 'fixture',
      settings: {},
    });
    await chrome.storage.local.set({
      version: 8,
      selectedAccount: 'First',
      accounts: { First: account('First'), Second: account('Second') },
      isLocked: false,
      lastActiveTime: Date.now(),
    });
    await chrome.storage.session.set({ passKey: '11'.repeat(32) });
  });
  await wallet.goto(url + '?expanded');
  await wallet.waitForSelector('nav [aria-current][aria-label=Collection]');
  await wallet.waitForSelector('[aria-label="Refresh collection"]');
  await wallet.waitForFunction(
    async () => {
      if (!(await indexedDB.databases()).some((db) => db.name === 'yours-deck-previews')) return false;
      return new Promise((resolve) => {
        const request = indexedDB.open('yours-deck-previews');
        request.onsuccess = () => {
          const db = request.result;
          const read = db.transaction('previews').objectStore('previews').get('deck-view:testnet:First');
          read.onsuccess = () => {
            db.close();
            resolve(read.result?.ciphertext?.length > 500);
          };
        };
      });
    },
    { timeout: 10000 },
  );
  assert.equal(await wallet.evaluate(() => window.spends), 0);
  assert.ok(requests > 0);
  await wallet.close();
  await worker.evaluate(() => chrome.storage.local.set({ selectedAccount: 'Second' }));
  const offline = await browser.newPage();
  await offline.setOfflineMode(true);
  await offline.goto(url + '?expanded');
  await offline.waitForSelector('nav [aria-label=Second]');
  await offline.click('nav [aria-label=Second]');
  await offline.waitForSelector('[aria-label="Preview First"]');
  const img = 'img[src^="data:image/webp"]';
  assert.equal(await offline.$(img), null);
  await offline.click('[aria-label="Preview First"]');
  await offline.waitForSelector(img, { timeout: 6000 });
  assert.equal(
    await offline.$eval(img, async (el) => {
      await el.decode();
      return el.naturalWidth;
    }),
    160,
  );
  assert.equal(
    await offline.evaluate(async () => (await chrome.storage.local.get('selectedAccount')).selectedAccount),
    'Second',
  );
  await offline.click('[aria-label="Lock wallet"]');
  await offline.waitForSelector('input[type=password]');
  assert.equal(await offline.$(img), null);
  console.log('Read-only Collection, account separation, offline thumbnail preview and lock passed');
} finally {
  await browser.close();
}
