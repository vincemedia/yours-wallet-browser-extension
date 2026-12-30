import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer';

const browser = await puppeteer.launch({
  headless: true,
  enableExtensions: [resolve('build')],
  args: ['--enable-unsafe-swiftshader'],
});
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
try {
  const worker = await browser.waitForTarget((t) => t.url().endsWith('/background.js'));
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewport({ width: 392, height: 644, hasTouch: true });
  await page.goto(worker.url().replace('background.js', 'index.html?expanded'));
  const demo = await (await page.waitForSelector('iframe')).contentFrame();
  page.setDefaultTimeout(8000);
  const click = async (label) => {
    await wait(550);
    const el = await demo
      .waitForFunction(
        (text) => {
          const area = document.querySelector('[role=dialog][data-state=open]') ?? document;
          const controls = [...area.querySelectorAll('button,a')].filter((e) => !e.disabled);
          return (
            controls.find((e) => e.ariaLabel === text || e.innerText.trim() === text) ??
            controls.find((e) => e.innerText.trim().startsWith(text))
          );
        },
        {},
        label,
      )
      .catch(() => {
        throw Error('Missing button ' + label);
      });
    await el.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await wait(160);
    await el.asElement().click();
  };
  const visible = async (text) => demo.waitForFunction((t) => document.body.innerText.includes(t), {}, text);
  await click('Scan a code');
  await click('Claim a collectible');
  await click('Claim it');
  await visible('Claimed ·');
  await click('Collection');
  await demo.waitForFunction(() => !document.body.innerText.includes('Claimed ·'), { timeout: 2000 });
  await click('Grid');
  await click('New folder');
  await demo.waitForSelector('[role=dialog] input[placeholder]', { visible: true });
  await demo.type('[role=dialog] input[placeholder]', 'Mint keeper');
  await click('Create folder');
  await click('Folders');
  await visible('Mint keeper');
  await click('Flexfolio');
  await click('Preview Trading');
  await visible('Flexfolio stays active');
  assert.equal(await demo.$eval('nav [aria-current]', (el) => el.ariaLabel), 'Flexfolio');
  await click('Switch to Trading');
  await click('Collection');
  await click('Folders');
  await wait(550);
  assert.match(await demo.evaluate(() => document.body.innerText), /Trading/);
  assert.equal(await demo.evaluate(() => document.body.innerText.includes('Mint keeper')), false);

  await click('Cash');
  await click('Send');
  const field = 'input[aria-label="Amount in BSV"]';
  await demo.waitForSelector(field, { visible: true });
  await demo.type(field, '0.001000001');
  await visible('Use at most 8 decimal places');
  for (let i = 0; i < 6; i++) await page.keyboard.press('Backspace');
  await click('Enter the amount in US dollars');
  await click('Enter the amount in BSV');
  assert.equal(await demo.$eval(field, (e) => e.value), '0.001');
  await click('Handle or key');
  await click('Flexfolio');
  await click('Send to');
  await click('Community');
  // Wait beyond the old send animation's automatic redirect.
  await wait(3400);
  assert.equal(await demo.$eval('nav [aria-current]', (e) => e.ariaLabel), 'Community');
  await click('Cash');
  await visible('0.4208');
  assert.deepEqual(errors, []);
  console.log('Demo claim, folder isolation, amount precision and send navigation passed');
} finally {
  await browser.close();
}
