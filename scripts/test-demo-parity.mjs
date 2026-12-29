import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer';

const browser = await puppeteer.launch({
  headless: true,
  enableExtensions: [resolve('build')],
  args: ['--enable-unsafe-swiftshader'],
});
const downloads = mkdtempSync(resolve(tmpdir(), 'yours-demo-'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const worker = await browser.waitForTarget((t) => t.url().endsWith('/background.js'));
  const page = await browser.newPage();
  await page.setViewport({ width: 320, height: 540, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 160));
  });
  await browser.defaultBrowserContext().setDownloadBehavior({ policy: 'allow', downloadPath: downloads });
  await page.goto(
    worker
      .url()
      .replace('background.js', 'index.html?expanded&demo#/collectible/local%3Acounterfeit-rares%3Agreen-herring'),
  );
  const demo = await (await page.waitForSelector('iframe')).contentFrame();
  const click = async (label) => {
    await wait(480);
    const el = await demo.waitForFunction(
      (t) =>
        [...(document.querySelector('[role=dialog][data-state=open]') ?? document).querySelectorAll('button,a')].find(
          (e) => !e.disabled && (e.ariaLabel === t || e.innerText.trim().startsWith(t)),
        ),
      { timeout: 8000 },
      label,
    );
    await el.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await wait(140);
    await el.asElement().click();
  };
  async function download(label, expected) {
    const before = readdirSync(downloads);
    await click(label);
    for (let i = 0; i < 60; i++) {
      const name = readdirSync(downloads).find((n) => n.endsWith('.html') && !before.includes(n));
      if (name) {
        const sheet = readFileSync(resolve(downloads, name), 'utf8');
        if (!sheet.endsWith('</html>')) {
          await wait(100);
          continue;
        }
        assert.ok(sheet.includes("default-src 'none'") && !sheet.includes('<script'));
        assert.ok(sheet.includes(expected));
        return;
      }
      await wait(100);
    }
    throw Error('Missing download for ' + label + ' ' + errors.join(' '));
  }
  await demo.waitForSelector('nav');
  assert.ok(
    await demo.evaluate(
      () =>
        getComputedStyle(document.body).fontFamily.startsWith('Outfit') &&
        getComputedStyle(document.body).fontSize === '16px',
    ),
  );
  await click('More actions');
  await click('Share');
  await click('Save image');
  await wait(850);
  const image = readdirSync(downloads).find((n) => n.endsWith('.webp'));
  assert.ok(image && readFileSync(resolve(downloads, image)).toString('ascii', 8, 12) === 'WEBP');
  assert.ok(demo.url().includes('demo.html'));
  await page.keyboard.press('Escape');
  await click('More actions');
  await click('Print this card');
  await download('Save printable sheet', 'data:image/');
  console.log('Offline collectible print sheet passed');
  await page.keyboard.press('Escape');
  await click('Back');
  await demo.waitForFunction(() => document.body.innerText.includes('Rarest first'), { timeout: 5000 });
  await click('Catalog');
  await demo.waitForSelector('a[href^="/collection/"]');
  await wait(600);
  await demo.evaluate(() => window.scrollTo(0, 1800));
  await wait(300);
  await demo.$eval('a[href^="/collection/"]', (el) => el.click());
  await click('Back');
  await demo.waitForFunction(() => Math.abs(window.scrollY - 1800) < 2, { timeout: 5000 });
  console.log('Shared item fallback and Catalog return position passed');
  await click('Flexfolio');
  await click('Keys and backup');
  await click('Reveal');
  await click('Got it');
  await click('Print it as a card');
  await demo.waitForSelector('iframe[title$=" preview"]');
  await wait(500);
  assert.ok(
    await demo.evaluate(() =>
      [...document.querySelectorAll('iframe')].every(
        (el) => Math.abs(el.getBoundingClientRect().width - el.parentElement.clientWidth) < 1,
      ),
    ),
  );
  await download('Save the', 'Sample only');
  await click('Print three slice cards');
  await download('Save three', 'SLICE 3/3');
  console.log('Narrow previews and sample printouts passed');
  await page.goto(worker.url().replace('background.js', 'index.html?expanded&demo&showcase#/u/flexfolio'));
  const showcase = await (await page.waitForSelector('iframe')).contentFrame();
  await showcase.waitForSelector('[title="Copy website link"]');
  await showcase.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await showcase.click('[title="Copy website link"]');
  await showcase.waitForSelector('dialog[open] textarea');
  assert.equal(await showcase.$eval('dialog[open] textarea', (el) => el.value), 'https://yours.org');
  await page.keyboard.press('Escape');
  await showcase.waitForSelector('dialog[open]', { hidden: true });
  console.log('External link fallback passed');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  rmSync(downloads, { recursive: true, force: true });
}
