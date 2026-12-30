import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer';

// Always create an ephemeral profile. Neither wallet keys nor funding are required.
const browser = await puppeteer.launch({
  headless: true,
  enableExtensions: [resolve('build')],
  args: ['--no-first-run', '--no-default-browser-check', '--enable-unsafe-swiftshader'],
});
const examples = {
  '/activity/[id]': '/activity/mon_flexfolio_0',
  '/coins/[id]': '/coins/bsv',
  '/collection/[slug]': '/collection/champions',
  '/collection/[slug]/expansions': '/collection/champions/expansions',
  '/collectible/[id]': '/collectible/local%3Acounterfeit-rares%3Agreen-herring',
  '/folder/[id]': '/folder/f_favourites',
  '/chat/[handle]': '/chat/272',
  '/u/[handle]': '/u/flexfolio',
};
const errors = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const worker = await browser.waitForTarget(
    (t) => t.type() === 'service_worker' && t.url().endsWith('/background.js'),
  );
  const base = worker.url().replace(/background.js$/, '');
  const page = await browser.newPage();
  const narrow = process.argv.includes('--narrow');
  await page.setViewport({ width: narrow ? 320 : 392, height: narrow ? 540 : 600, hasTouch: true });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 200));
  });
  await page.goto(base + (narrow ? 'index.html?expanded' : 'index.html'));
  await page.waitForSelector('iframe');
  const demo = await (await page.$('iframe')).contentFrame();
  const click = async (frame, text) => {
    await wait(450);
    const handle = await frame.waitForFunction(
      (t) =>
        [...document.querySelectorAll('button,a')].find(
          (b) => b.ariaLabel === t || b.innerText.trim() === t || (t === '3 packs' && b.innerText.includes(t)),
        ),
      { timeout: 8000 },
      text,
    );
    await handle.asElement().click();
  };
  await demo.waitForSelector('nav');
  assert.equal(await demo.evaluate(() => !!window.chrome?.storage), false);
  assert.equal(await demo.$eval('nav [aria-current]', (el) => el.ariaLabel), 'Collection');
  await click(demo, 'Catalog');
  await click(demo, 'Category');
  await demo.waitForSelector('[role=menu]');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await demo.waitForSelector('[role=menu]', { hidden: true });
  assert.match(await demo.evaluate(() => document.activeElement?.textContent ?? ''), /Category/);
  await click(demo, 'Flexfolio');
  await click(demo, 'Open Flexfolio deck box');
  await click(demo, 'View cards');
  await demo.waitForSelector('dialog[open]');
  await click(demo, 'Next collectible');
  await click(demo, 'Close inspection');
  await click(demo, 'Collection');
  await click(demo, '3 packs');
  await wait(550);
  await click(demo, 'Tear it open');
  await click(demo, 'Open another');
  await wait(1000);
  await demo.waitForFunction(() => document.body.innerText.includes('Open another'), { timeout: 10000 });
  await click(page, 'Set up wallet');
  assert.equal(await page.$('iframe'), null);
  await click(page, 'Try the demo');
  const fresh = await (await page.waitForSelector('iframe')).contentFrame();
  await click(fresh, 'Collection');
  await fresh.waitForFunction(() => document.body.innerText.includes('3 packs'));
  console.log('Sandbox, filters, deck, inspection, two pack openings and reset passed');
  const routes = readdirSync('src/collectors/app', { recursive: true })
    .filter((f) => f.endsWith('/page.tsx'))
    .map((f) => '/' + f.replace('(app)/', '').replace('/page.tsx', ''));
  for (const path of routes) {
    const href = examples[path] ?? path;
    assert.ok(!href.includes('['), 'Missing fixture ' + path);
    // Full reload creates a fresh sandbox with no state shared between screens.
    await page.evaluate((href) => {
      document.querySelector('iframe').src = 'demo.html?test=' + encodeURIComponent(href) + '#' + href;
    }, href);
    try {
      await fresh.waitForFunction(
        (href) =>
          location.hash === '#' + href &&
          document.body.innerText.trim().length > 22 &&
          !document.querySelector('svg[aria-label="Loading"]'),
        { timeout: 6000 },
        href,
      );
      await wait(175);
      const state = await fresh.evaluate(() => ({
        bad: document.body.innerText.includes('This preview is unavailable'),
        width: document.documentElement.scrollWidth,
        viewport: innerWidth,
      }));
      if (state.bad || state.width > state.viewport + 1) errors.push(href + ' ' + JSON.stringify(state));
    } catch {
      errors.push('Timed out on ' + href);
    }
  }
  console.log('Checked', routes.length, 'demo routes');
  await page.goto(base + 'index.html?expanded&demo#/u/flexfolio');
  const shared = await (await page.waitForSelector('iframe')).contentFrame();
  await click(shared, 'Share');
  await shared.waitForFunction(() => document.querySelector('img[alt^="Demo showcase"]')?.naturalWidth === 1200, {
    timeout: 8000,
  });
  assert.equal(await shared.evaluate(() => !!window.chrome?.storage), false);
  assert.equal(await page.evaluate(() => !!document.querySelector('nav')), false);
  console.log('Local demo link and downloadable showcase card passed');
  assert.deepEqual([...new Set(errors)], []);
} finally {
  await browser.close();
}
