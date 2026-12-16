import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({ channel: 'chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
// Only local files: the analytics script must not count the build as a visit
await page.setRequestInterception(true);
page.on('request', (request) => (request.url().startsWith('file:') ? request.continue() : request.abort()));
await page.goto(pathToFileURL(resolve('dist/cv.html')).href, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: 'dist/cv-mael-marchand.pdf', preferCSSPageSize: true, printBackground: true });
await browser.close();
