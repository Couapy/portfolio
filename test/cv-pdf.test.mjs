import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const PDF = 'dist/cv-mael-marchand.pdf';

describe(PDF, () => {
  test('fits on a single A4 page', () => {
    const info = execFileSync('pdfinfo', [PDF], { encoding: 'utf8' });
    assert.match(info, /^Pages:\s+1$/m);
    assert.match(info, /^Page size:.*\(A4\)$/m);
  });

  test('has no content clipped by the page', async () => {
    const browser = await puppeteer.launch({ channel: 'chrome', args: ['--no-sandbox'] });
    const page = await browser.newPage();
    await page.goto(pathToFileURL(resolve('dist/cv.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.emulateMediaType('print');
    const clipped = await page.$eval('.sheet', (sheet) => sheet.scrollHeight - sheet.clientHeight);
    await browser.close();
    assert.equal(clipped, 0, 'content overflows the printed sheet');
  });

  // pdftotext reads PDFs the way applicant tracking systems do: words must stay apart and sections in order
  for (const mode of [['-raw'], []]) {
    test(`reads as plain text (pdftotext ${mode.join(' ') || 'layout'})`, () => {
      const text = execFileSync('pdftotext', [...mode, PDF, '-'], { encoding: 'utf8' });
      for (const phrase of ['Maël Marchand', 'Ingénieur logiciel · NGC-Data', 'contact@marchand.cloud', '07 82 88 26 23']) {
        assert.ok(text.includes(phrase), `missing "${phrase}" in:\n${text}`);
      }
      assert.match(text, /Backend\s+Python, Django, Node\.js \/ Express/);
      const sections = ['EXPÉRIENCE PROFESSIONNELLE', 'FORMATION', 'PROJETS PERSONNELS', 'COMPÉTENCES'].map((s) => text.indexOf(s));
      assert.ok(!sections.includes(-1), `missing section in:\n${text}`);
      assert.deepEqual([...sections].sort((a, b) => a - b), sections, 'sections out of order');
    });
  }
});
