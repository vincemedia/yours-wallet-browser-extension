import { LockingScript, P2PKH, Transaction, UnlockingScript } from '@bsv/sdk';
import { checkWalletActions, checkWalletWindows } from './check-wallet-actions.mjs';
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
  await popup.waitForSelector('iframe');
  assert.ok(
    await popup.evaluate(() => document.querySelector('iframe').getBoundingClientRect().bottom <= innerHeight + 1),
    'Demo extends below the toolbar popup',
  );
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
  await page.waitForFunction(() => document.body.innerText.includes('Create a wallet'));
  await page.evaluate(() =>
    [...document.querySelectorAll('button')].find((b) => b.innerText.includes('Create a wallet')).click(),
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
  let marketOnline = false;
  let marketQuery;
  await wallet.setRequestInterception(true);
  wallet.on('request', (req) => {
    if (marketOnline && req.url().includes('/api/market')) {
      marketQuery = new URL(req.url()).searchParams;
      const sale = req.url().includes('/sales');
      const body = JSON.stringify([
        {
          outpoint: 'a'.repeat(64) + '_0',
          origin: {
            outpoint: 'b'.repeat(64) + '_1',
            data: { map: { name: sale ? 'Sale example' : 'Listing example' } },
          },
          data: { list: { price: 150, sale } },
        },
      ]);
      void req.respond({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body });
    } else if (req.url().includes('/content/')) {
      requests++;
      void req.respond({ contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' }, body: art });
    } else if (req.url().startsWith('https:')) void req.abort();
    else void req.continue();
  });
  await wallet.evaluateOnNewDocument(() => {
    const send = chrome.runtime.sendMessage.bind(chrome.runtime);
    window.spends = 0;
    navigator.clipboard.writeText = async (text) => {
      window.copiedAddress = text;
    };
    chrome.runtime.sendMessage = (message, ...args) => {
      if (window.unavailable && ['getBalance', 'getReceiveAddress'].includes(message.action))
        return args[0]({ success: false });
      if (message.action === 'getBalance') return args[0]({ success: true, data: 100000000 });
      if (message.action === 'getReceiveAddress')
        return args[0]({ success: true, data: 'mipcBbFg9gMiCh81Kj8tqqdgoZub1ZJRfn' });
      if (message.action === 'listOutputs') {
        // A reloaded Second has its own output set, even while online.
        if (sessionStorage.getItem('fixtureDeck') === 'Second')
          return args[0]({ success: true, data: { totalOutputs: 0, outputs: [] } });
        const outpoint = '1'.repeat(64) + '.0';
        const output = {
          outpoint,
          tags: ['type:image/png', 'name:Public artwork', 'ordlock', 'id:' + outpoint],
          customInstructions: JSON.stringify({ name: 'Private label' }),
          satoshis: 1,
          spendable: true,
        };
        const outputs = [
          output,
          ...[2, 3].map((n) => ({
            ...output,
            outpoint: String(n).repeat(64) + '.0',
            customInstructions: '',
            tags: ['type:image/png', 'name:Art ' + n, 'id:' + String(n).repeat(64) + '.0'],
          })),
        ];
        args[0]({ success: true, data: { totalOutputs: outputs.length, outputs } });
        return;
      }
      if (message.action === 'getNetwork') return args[0]({ success: true, data: { network: 'testnet' } });
      if (message.action === 'createAction' && message.params?.options?.signAndProcess === false && window.draft)
        return args[0]({ success: true, data: window.draft });
      if (message.action === 'abortAction') {
        window.aborted = message.params.reference;
        return args[0]({ success: true, data: { aborted: true } });
      }
      if (message.action === 'signAction' && message.params?.reference === 'fixture' && window.mockPayment) {
        window.mockPayment = false;
        return args[0]({ success: true, data: { txid: 'a'.repeat(64), tx: window.draft.signableTransaction.tx } });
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
      primaryAddress: name === 'Second' ? 'n2eMqTT929pb1RDNuqEnxdaLau1rxy3efi' : undefined,
      encryptedKeys: 'fixture',
      settings: { dismissedBackupPromo: true, sweepCompleted: false },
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
  const uiErrors = [];
  wallet.on('pageerror', (err) => uiErrors.push(err.message));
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
  wallet.setDefaultTimeout(15000);

  await checkWalletWindows(browser, url);
  await wallet.bringToFront();
  await checkWalletActions(wallet);
  const tap = async (label) => {
    const button = await wallet.waitForFunction(
      (t) => [...document.querySelectorAll('button')].find((el) => !el.disabled && el.innerText.trim() === t),
      { timeout: 5000 },
      label,
    );
    await button.asElement().click();
  };
  await wallet.waitForSelector('[aria-label="Next page"]:not(:disabled)', { visible: true });
  await wallet.evaluate(async () => {
    await Promise.allSettled(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished),
    );
  });
  await wallet.$eval('[aria-label="Next page"]', (button) => button.click());
  await wallet.waitForFunction(() => !document.body.innerText.includes('Front cover'));
  await wallet.click('section.leather [aria-label="Art 2"]');
  await wallet.waitForSelector('dialog[open]');
  await wallet.keyboard.press('ArrowRight');
  await wallet.waitForSelector('dialog[aria-label="Art 3"]');
  await wallet.keyboard.press('Escape');
  await wallet.waitForSelector('dialog[open]', { hidden: true });
  await new Promise((resolve) => setTimeout(resolve, 700));
  assert.ok(await wallet.$('section.leather [aria-label="Art 2"]'), 'Inspecting a card turned the album behind it');
  console.log('Album position held through card inspection');
  const submitDisabled = () => wallet.$eval('form button[type=submit]', (b) => b.disabled);
  await wallet.click('[aria-label="Select collectibles"]');
  const search = '[aria-label="Search collection"]';
  await tap('Art 2\nYours');
  await wallet.type(search, 'Art 3');
  assert.ok(
    await wallet.evaluate(() => document.body.innerText.includes('0 selected')),
    'Search kept a hidden transfer selection',
  );
  await wallet.$eval(search, (el) => el.select());
  await wallet.keyboard.press('Backspace');
  await tap('Art 2\nYours');
  await wallet.click('[aria-label="Listed"]');
  assert.ok(
    await wallet.evaluate(() => document.body.innerText.includes('0 selected')),
    'Filter kept a transfer selection',
  );
  await wallet.click('[aria-label="All"]');
  await tap('Art 2\nYours');
  await tap('Art 3\nYours');
  await tap('Transfer\n2');
  await wallet.waitForSelector('input[placeholder="Recipient address"]');
  assert.ok(await submitDisabled());
  await wallet.click('[aria-label="Use same address for all"]');
  const shared = 'input[placeholder="Shared recipient address"]';
  await wallet.type(shared, '1BoatSLRHtKNngkdXEeobR76b53LETtpyT');
  assert.ok(await submitDisabled());
  await wallet.$eval(shared, (el) => el.select());
  const valid = 'mipcBbFg9gMiCh81Kj8tqqdgoZub1ZJRfn';
  await wallet.type(shared, valid);
  assert.equal(await submitDisabled(), false);
  await wallet.click('[aria-label="Use same address for all"]');
  assert.ok(await submitDisabled());
  await wallet.click('nav [aria-label=Catalog]');
  await wallet.waitForSelector('[role=alert]');
  marketOnline = true;
  await tap('Try again');
  await wallet.waitForFunction(() => document.body.innerText.includes('Listing example'));
  await tap('Sales');
  await wallet.waitForFunction(() => document.body.innerText.includes('Sale example'));
  await wallet.type('[aria-label="Search catalog"]', 'Example fox');
  await wallet.waitForFunction(() => document.body.innerText.includes('Sale example'));
  assert.equal(marketQuery.get('text'), 'Example fox');
  assert.equal(marketQuery.get('offset'), '0');
  await wallet.click('nav [aria-label=Apps]');
  await tap('Connected apps\nReview and revoke permissions');
  await wallet.waitForFunction(() => document.body.innerText.includes('Permissions'));
  console.log('Market retry, listings, sales and app permissions passed');
  await wallet.evaluate(() => {
    window.unavailable = true;
  });
  await wallet.click('nav [aria-label=Cash]');
  await wallet.waitForFunction(() => document.body.innerText.includes('Balance unavailable'));
  assert.ok(
    await wallet.evaluate(() =>
      [...document.querySelectorAll('button')].some((b) => b.disabled && b.innerText === 'Send'),
    ),
  );
  await tap('Receive');
  await wallet.waitForFunction(() => document.body.innerText.includes('Receive address unavailable'));
  await wallet.evaluate(() => {
    window.unavailable = false;
  });
  await tap('Retry');
  await wallet.waitForFunction((addr) => document.body.innerText.includes(addr), {}, valid);
  await wallet.click('nav [aria-label=Collection]');
  await wallet.waitForSelector('[aria-label="Refresh collection"]');
  await wallet.click('nav [aria-label=Cash]');
  console.log('Offline balance, disabled Send and Receive retry passed');
  await wallet.waitForFunction(() => document.body.innerText.includes('USD unavailable'));
  await tap('Send');
  await wallet.waitForSelector('button img[alt=BSV]');
  await wallet.click('button img[alt=BSV]');
  await wallet.waitForSelector('[title="Tap to fill max balance"]');
  await wallet.type('[placeholder="Enter Address or Paymail"]', valid);
  await wallet.click('[title="Tap to fill max balance"]');
  await tap('Send 1 BSV');
  await wallet.waitForFunction(() => document.body.innerText.includes('MAX sends'));
  await wallet.waitForFunction(() => document.activeElement?.textContent === 'Cancel');
  assert.equal(await wallet.$eval('[role=dialog] bdi', (el) => el.textContent), valid);
  await wallet.keyboard.press('Escape');
  await wallet.waitForSelector('[role=dialog]', { hidden: true });
  const amount = '[placeholder="Enter BSV Amount"]';
  await wallet.$eval(amount, (el) => el.select());
  await wallet.type(amount, '0.25');
  await tap('Send 0.25 BSV');
  await wallet.waitForFunction(() => document.body.innerText.includes('Review payment'));
  assert.ok(
    await wallet.evaluate(
      () => !document.body.innerText.includes('MAX sends') && document.body.innerText.includes('0.25 BSV'),
    ),
  );
  assert.equal(await wallet.evaluate(() => window.spends), 0);
  const parent = new Transaction();
  parent.addInput({ sourceTXID: '00'.repeat(32), sourceOutputIndex: 0, unlockingScript: new UnlockingScript() });
  parent.addOutput({ satoshis: 100000000, lockingScript: LockingScript.fromHex('51') });
  const tx = new Transaction();
  tx.addInput({ sourceTransaction: parent, sourceOutputIndex: 0, unlockingScript: new UnlockingScript() });
  tx.addOutput({ satoshis: 25000000, lockingScript: new P2PKH().lock(valid) });
  tx.addOutput({ satoshis: 74999980, lockingScript: LockingScript.fromHex('52') });
  await wallet.evaluate((tx) => {
    window.draft = { exactSpend: 25000023, signableTransaction: { reference: 'fixture', tx } };
  }, tx.toAtomicBEEF());
  await tap('Check fee');
  await wallet.waitForFunction(() => document.body.innerText.includes('Total debit'), { timeout: 8000 });
  assert.match(await wallet.$eval('dl', (el) => el.innerText), /25,000,023 sats/);
  await wallet.keyboard.press('Escape');
  await wallet.waitForFunction(() => window.aborted === 'fixture');
  assert.equal(await wallet.evaluate(() => window.spends), 0);
  console.log('Recipient switching, edited MAX, verified fees and cancelling without a signature passed');
  await wallet.waitForSelector('[role=dialog]', { hidden: true });
  assert.equal(await wallet.evaluate(() => localStorage.getItem('yours.rating.shown')), null);
  await wallet.evaluate(() => {
    window.mockPayment = true;
  });
  await tap('Send 0.25 BSV');
  await tap('Check fee');
  await wallet.waitForFunction(() => document.body.innerText.includes('Total debit'));
  await tap('Send');
  await wallet.waitForFunction(() => document.body.innerText.includes('Transaction Successful!'));
  assert.equal(await wallet.$('[data-slot=drawer-content]'), null, 'Receipt obscured by rating');
  const sheet = '[data-slot=drawer-content]';
  const review = sheet + ' a[href*="chromewebstore.google.com"]';
  const waitForRating = async () => {
    await wallet.waitForFunction(() => document.body.innerText.includes('Do you enjoy the app?'));
    await wallet.waitForFunction(() => document.activeElement?.ariaLabel === 'Close');
    await wallet.$eval('[data-slot=drawer-content]', async (el) => {
      await Promise.allSettled(el.getAnimations().map((a) => a.finished));
      if (el.scrollWidth > el.clientWidth) throw Error('Rating options overflow the wallet');
    });
  };
  await waitForRating();
  await tap('Yes');
  await wallet.waitForSelector(review);
  const reviewUrl = 'https://chromewebstore.google.com/detail/yours-wallet/mlbnicldlpdimbjdcncnklfempedeipj/reviews';
  assert.equal(await wallet.$eval(review, (el) => el.href), reviewUrl);
  assert.equal(await wallet.$eval(review, (el) => el.target), '_blank');
  await tap('Not now');
  await wallet.waitForSelector(sheet, { hidden: true });
  await wallet.click('[aria-label=Settings]');
  await tap('Rate this app\nReview Yours on the Chrome Web Store');
  await waitForRating();
  await tap('No');
  await wallet.waitForSelector(sheet + ' a[href*="discord.gg"]');
  assert.equal(await wallet.$eval(review, (el) => el.href), reviewUrl);
  await wallet.keyboard.press('Escape');
  await wallet.waitForFunction(() => document.activeElement?.innerText?.startsWith('Rate this app'));
  assert.equal(await wallet.evaluate(() => window.spends), 0);
  console.log('Simulated payment, rating, manual reopening, support and focus return passed');
  await wallet.evaluate(() => sessionStorage.setItem('fixtureDeck', 'Second'));
  await Promise.all([
    wallet.waitForNavigation({ waitUntil: 'domcontentloaded' }),
    worker.evaluate(() => chrome.storage.local.set({ selectedAccount: 'Second' })),
  ]);
  await wallet.waitForSelector('nav [aria-label=Second]');
  assert.equal(await wallet.$('form'), null);
  assert.deepEqual(uiErrors, []);
  await wallet.close();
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
  await offline.click('[aria-label="Expand deck box"]');
  await offline.waitForSelector('dialog[open]');
  assert.equal(await offline.$('[aria-label="Deck finish"]'), null);
  await offline.keyboard.press('Escape');
  await offline.waitForSelector('dialog[open]', { hidden: true });
  await offline.click('[aria-label="Lock wallet"]');
  await offline.waitForSelector('input[type=password]');
  assert.equal(await offline.$(img), null);
  await offline.waitForFunction(async () => !(await chrome.storage.session.get('passKey')).passKey);
  await Promise.all([
    offline.waitForNavigation({ waitUntil: 'domcontentloaded' }),
    worker.evaluate(() => chrome.storage.local.set({ selectedAccount: 'First' })),
  ]);
  await offline.waitForSelector('input[type=password]');
  console.log('Read-only Collection, account separation, offline thumbnail preview, lock and stale views passed');
} finally {
  await browser.close();
}
