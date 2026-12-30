import assert from 'node:assert/strict';

// Exercises the original wallet features against the unfunded testnet fixture
// in test-wallet-views. Never enter a secret, sign, launch a sweep or download keys.
export async function checkWalletActions(wallet) {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const viewport = wallet.viewport();
  await wallet.setViewport({ width: 320, height: 540 });
  const visible = async (text) =>
    wallet
      .waitForFunction((t) => document.body.innerText.includes(t), {}, text)
      .catch(() => {
        throw Error('Missing ' + text);
      });
  const action = async (label, keyboard = false) => {
    await wait(450);
    const el = await wallet
      .waitForFunction(
        (t) =>
          [...document.querySelectorAll('button,[role=menuitem]')].find(
            (e) =>
              !e.disabled &&
              e.getClientRects().length &&
              (e.ariaLabel === t || e.innerText.trim().split('\n')[0] === t),
          ),
        {},
        label,
      )
      .catch(() => {
        throw Error('Missing action ' + label);
      });
    await el.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await wait(180);
    if (keyboard) {
      await el.asElement().focus();
      await wallet.keyboard.press('Enter');
    } else await el.asElement().click();
  };
  await action('Switch decks');
  await wallet.waitForSelector('[role=menuitemradio][aria-checked=true]');
  assert.ok(await wallet.$('[role=menu] a[href*="github.com/yours-org/yours-wallet"]'));
  await action('Copy receive address for Second on testnet', true);
  await wallet.waitForFunction(() => window.copiedAddress === 'n2eMqTT929pb1RDNuqEnxdaLau1rxy3efi');
  assert.equal(
    await wallet.evaluate(async () => (await chrome.storage.local.get('selectedAccount')).selectedAccount),
    'First',
  );
  await wallet.waitForFunction(() => document.activeElement?.ariaLabel === 'Switch decks');
  console.log('Copied another deck’s saved receive address without switching');
  await action('Settings');
  await visible('Troubleshooting');
  await action('Light mode');
  await wallet.waitForSelector('html.light');
  await action('Dark mode');
  await wallet.waitForSelector('html.dark');
  for (const name of ['Custom fee rate in satoshis per kilobyte', 'Auto-lock in minutes'])
    assert.ok(await wallet.$('input[aria-label="' + name + '"]'));
  await action('Identity');
  await action('Review identity');
  await visible('Your wallet will pay a network fee.');
  await action('Cancel');
  assert.equal(await wallet.evaluate(() => window.spends), 0);
  await action('Back');
  await action('Troubleshooting', true);
  await visible('Repair Sync');
  await action('Back');
  await action('Back up this wallet');
  await visible('Master Backup');
  await visible('Download Keys');
  await visible('Export as QR Code');
  await action('Remote Backup');
  await visible('ACTIVE STORAGE');
  await action('Settings');
  await action('Manage decks', true);
  await action('Edit deck');
  await visible('Second');
  await action('Back');
  await action('New deck');
  await visible('New deck');
  await action('Back');
  for (let n = 0; n < 2; n++) {
    await action('Switch decks');
    await action('Restore wallet');
    await visible('Restore a wallet');
    await action('Restore with private key');
    await wallet.waitForSelector('input[placeholder="Identity WIF private key"]');
    await action('Settings');
    await visible('Manage decks');
  }
  console.log('Account management, backup, storage, repair and repeat import navigation passed');
  await action('Apps');
  for (const [label, title] of [
    ['Discover apps', 'Discover Apps'],
    ['Lock BSV', 'Lock BSV'],
    ['Pending Locks', 'Pending Locks'],
    ['TX Decoder', 'TX Decoder'],
    ['Sweep Private Key', 'Sweep Private Key'],
    ['Support Yours', 'Support Project'],
  ]) {
    await action(label);
    await wallet
      .waitForFunction((t) => [...document.querySelectorAll('main h2')].some((h) => h.innerText === t), {}, title)
      .catch(() => {
        throw Error('Did not open ' + title);
      });
    assert.equal(await wallet.$eval('main', (m) => m.scrollTop), 0, 'Page scrolled under the header ' + title);
    await action('Back');
    await visible('Apps and tools');
  }
  await action('Migrate Legacy Assets');
  await visible('Launch Tool');
  await action('Back');
  await visible('Apps and tools');
  console.log('Apps, lock tools, decoder, support and both migration entry points passed');
  await action('Cash');
  await action("Don't see your assets? Open the migration tool.");
  await visible('Launch Tool');
  await action('Back');
  await wallet.waitForSelector('nav [aria-current][aria-label=Cash]');
  await action('Get MNEE');
  await action('Copy MNEE link', true);
  assert.match(await wallet.evaluate(() => window.copiedAddress), /^https:\/\//);
  await action('Back');
  await action('Manage Tokens List');
  await visible('Manage Token List');
  await action('Collection');
  for (const [label, count] of [
    ['All', 3],
    ['Listed', 1],
    ['Unlisted', 2],
  ]) {
    await wallet.waitForSelector(`[aria-label="${label}"][aria-description^="${count} "]`);
  }
  await action('Select collectibles');
  await action('Private label');
  await action('Cancel Listing');
  await visible('This will cancel your listing');
  await action('Back to collection');
  await wallet.waitForSelector('[aria-label="Refresh collection"]');
  assert.equal(await wallet.evaluate(() => window.spends), 0);
  await wallet.setViewport(viewport);
  console.log('Token management and listing cancellation review passed without signing');
}

// Use a synthetic request in a separate extension page. Decline it locally
// and check the response without involving an app, a device or a real wallet.
export async function checkWalletWindows(browser, url) {
  const page = await browser.newPage();
  try {
    await page.setViewport({ width: 320, height: 480 });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.evaluateOnNewDocument(() => {
      const send = chrome.runtime.sendMessage.bind(chrome.runtime);
      chrome.runtime.sendMessage = (message, ...args) => {
        if (message.action === 'GET_PROMPT_PAYLOAD')
          return args[0]({
            success: true,
            data: {
              requestID: 'wallet-ui-test',
              type: 'basket',
              originator: 'example.test',
              basket: 'Sample collectibles',
            },
          });
        if (message.action === 'PERMISSION_RESPONSE') {
          window.result = message;
          return args[0]({});
        }
        if (message.action === 'GET_NEXT_PROMPT') return args[0]({ success: true, data: { busy: true } });
        return send(message, ...args);
      };
    });
    const checkLayout = async () => {
      await page.evaluate(() => document.fonts.ready.then(() => true));
      assert.ok(
        await page.evaluate(
          () =>
            document.documentElement.classList.contains('dark') &&
            getComputedStyle(document.body).fontFamily.startsWith('Outfit') &&
            document.body.scrollWidth <= innerWidth &&
            [...document.querySelectorAll('button')].every((b) => b.getBoundingClientRect().right <= innerWidth + 1),
        ),
      );
    };
    await page.goto(url.replace('index.html', 'prompt.html?kind=permission&requestID=wallet-ui-test'));
    await page.waitForFunction(
      () => document.body.innerText.includes('example.test') && document.body.innerText.includes('Sample collectibles'),
    );
    await checkLayout();
    const deny = await page.waitForFunction(() =>
      [...document.querySelectorAll('button')].find((el) => el.innerText === 'Deny'),
    );
    await deny.asElement().focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.result?.requestID === 'wallet-ui-test' && window.result.granted === false);
    await page.goto(url.replace('index.html', 'usb.html?mode=enroll'));
    await page.waitForFunction(() => document.body.innerText.includes('Turn on USB security key'));
    await checkLayout();
    assert.deepEqual(errors, []);
    console.log('Narrow permission prompt, keyboard denial and USB setup overview passed');
  } finally {
    await page.close();
  }
}
