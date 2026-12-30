import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';

// Create and restore a disposable, unfunded Testnet wallet in separate
// temporary profiles. Keep its credentials in memory and out of test logs.
const password = randomUUID();
async function walkthrough(backup) {
  const browser = await puppeteer.launch({
    headless: true,
    enableExtensions: [resolve('build')],
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const target = await browser.waitForTarget((t) => t.url().endsWith('/background.js'));
    const page = await browser.newPage();
    await page.setViewport({ width: 320, height: 620 });
    await page.goto(target.url().replace('background.js', 'index.html?expanded'));
    const click = async (label) => {
      const el = await page.waitForFunction(
        (t) => [...document.querySelectorAll('button')].find((b) => !b.disabled && b.innerText.trim() === t),
        { timeout: 30000 },
        label,
      );
      await el.asElement().click();
    };
    await click('Set up wallet');
    await click(backup ? 'Restore a wallet' : 'Create a wallet');
    if (backup) {
      await click('Yours');
      await page.waitForSelector('textarea');
      await click('Check addresses');
      await page.waitForFunction(() => document.body.innerText.includes('Check your recovery words'));
      assert.equal(await page.$eval('textarea', (el) => getComputedStyle(el).webkitTextSecurity), 'disc');
      await page.type('textarea', '  ' + backup.words.join('  \n') + ' ');
      await click('Check addresses');
      await page.waitForSelector('input[type=password]');
      await page.click('[aria-label=Back]');
      await page.waitForSelector('textarea');
      assert.ok(
        await page.$eval('textarea', (el, phrase) => el.value === phrase, backup.words.join(' ')),
        'Recovery words lost on Back',
      );
      await click('Check addresses');
    }
    await page.waitForSelector('input[type=password]');
    await click('Testnet');
    await page.waitForFunction(() => document.querySelector('[aria-pressed=true]')?.innerText === 'Testnet');
    const inputs = await page.$$('input[type=password]');
    assert.equal(inputs.length, 2);
    for (const input of inputs) await input.type(password);
    await click(backup ? 'Finish' : 'Create and back up');
    let words;
    if (!backup) {
      await page.waitForSelector('.grid > div > span:nth-child(2)');
      words = await page.$$eval('.grid > div > span:nth-child(2)', (els) => els.map((el) => el.textContent));
      assert.equal(words.length, 12);
      assert.equal(
        await page.$$eval(
          '.grid > div > span:nth-child(2)',
          (els) => els.filter((el) => el.scrollWidth > el.clientWidth).length,
        ),
        0,
        'Truncated recovery word',
      );
      await click('Next');
    }
    await page.waitForFunction(
      (t) => document.body.innerText.includes(t),
      { timeout: 90000 },
      backup ? 'Wallet restored' : 'Wallet Ready!',
    );
    const identity = await page.evaluate(async () => {
      const { accounts, selectedAccount } = await chrome.storage.local.get(['accounts', 'selectedAccount']);
      if (accounts[selectedAccount].network !== 'testnet') throw Error('Expected Testnet');
      return selectedAccount;
    });
    if (backup) assert.ok(identity === backup.identity, 'Restored a different identity');
    await click('Enter');
    await page.waitForSelector('nav [aria-current][aria-label=Collection]', { timeout: 30000 });
    const prompt = '[data-slot=drawer-content][data-state=open]';
    if (backup) {
      await page.waitForSelector(prompt, { timeout: 8000 });
      assert.match(await page.$eval(prompt, (el) => el.innerText), /Do you enjoy the app/);
      await page.waitForFunction(() => document.activeElement?.ariaLabel === 'Close');
      await page.keyboard.press('Escape');
      await page.waitForSelector('[data-slot=drawer-content]', { hidden: true });
      await page.waitForFunction(() => document.activeElement?.ariaLabel === 'Collection');
      await page.click('[aria-label="Lock wallet"]');
      await page.waitForSelector('input[type=password]');
      await page.type('input[type=password]', randomUUID());
      await click('Unlock');
      await page.waitForFunction(() => document.body.innerText.includes('Incorrect password'));
      assert.ok(await page.evaluate(async () => !(await chrome.storage.session.get('passKey')).passKey));
      await page.$eval('input[type=password]', (el) => el.select());
      await page.type('input[type=password]', password);
      await click('Unlock');
      await page.waitForSelector('nav [aria-current][aria-label=Collection]', { timeout: 60000 });
    }
    await new Promise((resolve) => setTimeout(resolve, 1800));
    assert.equal(await page.$(prompt), null, 'Creation or unlocking should not request a rating');
    console.log(backup ? 'Testnet recovery matched the original account' : 'Testnet creation passed');
    return { words, identity };
  } finally {
    await browser.close();
  }
}
await walkthrough(await walkthrough());
