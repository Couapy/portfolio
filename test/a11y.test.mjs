import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';
import { AxePuppeteer } from '@axe-core/puppeteer';

const PAGES = ['index.html', 'cv.html'];
const SCHEMES = ['light', 'dark'];
const VIEWPORTS = { desktop: 1280, mobile: 320 };
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

let browser;
before(async () => { browser = await puppeteer.launch({ channel: 'chrome', args: ['--no-sandbox'] }); });
after(() => browser.close());

async function open(path, scheme, width) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 800 });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: scheme }]);
  await page.goto(pathToFileURL(resolve('dist', path)).href, { waitUntil: 'load' });
  // Scroll through the page so every reveal animation runs, then wait for them to end
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    for (let y = 0; y <= document.body.scrollHeight; y += 200) {
      window.scrollTo(0, y);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    await Promise.all(document.getAnimations().map((a) => a.finished));
  });
  return page;
}

function describeViolations(violations) {
  return violations
    .map((v) => `${v.id}: ${v.help}\n${v.nodes.map((n) => `  ${n.target.join(' ')}`).join('\n')}`)
    .join('\n');
}

for (const path of PAGES) {
  describe(path, () => {
    for (const scheme of SCHEMES) {
      for (const [name, width] of Object.entries(VIEWPORTS)) {
        test(`has no WCAG 2.2 AA violation (${scheme}, ${name})`, async () => {
          const page = await open(path, scheme, width);
          const { violations } = await new AxePuppeteer(page).withTags(WCAG_TAGS).analyze();
          await page.close();
          assert.deepEqual(violations, [], describeViolations(violations));
        });
      }
    }

    test('reflows without horizontal scrolling at 320px', async () => {
      const page = await open(path, 'light', VIEWPORTS.mobile);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      await page.close();
      assert.equal(overflow, 0);
    });
  });
}

describe('cv.html', () => {
  test('prints on a single A4 page', async () => {
    const page = await open('cv.html', 'light', VIEWPORTS.desktop);
    const pdf = Buffer.from(await page.pdf({ preferCSSPageSize: true, printBackground: true }));
    await page.emulateMediaType('print');
    const clipped = await page.$eval('.sheet', (sheet) => sheet.scrollHeight - sheet.clientHeight);
    await page.close();
    const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g);
    assert.equal(pages.length, 1);
    assert.equal(clipped, 0, 'content overflows the printed sheet');
  });
});
