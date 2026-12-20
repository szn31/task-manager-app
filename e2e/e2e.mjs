import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(new URL('../backend/', import.meta.url).pathname);
const jwt = require('jsonwebtoken');

const APP = 'http://127.0.0.1:5173';
const SHOTS = process.env.SHOTS_DIR || new URL('../docs/screenshots', import.meta.url).pathname;
const SECRET = process.env.JWT_SECRET; // must equal the backend's JWT_SECRET
const results = [];
const log = (name, ok, note = '') => { results.push({ name, ok, note }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note ? '  -> ' + note : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: 'shell', defaultViewport: { width: 1280, height: 860 } });
const page = await browser.newPage();
const authHeaders = [];
let interceptMode = null; // 'abort-list' | 'fail-delete' | null
await page.setRequestInterception(true);
page.on('request', (req) => {
  const url = req.url();
  if (url.includes('/api/tasks')) authHeaders.push({ method: req.method(), auth: req.headers()['authorization'] || '' });
  if (interceptMode === 'abort-list' && url.endsWith('/api/tasks') && req.method() === 'GET') return req.abort('failed');
  if (interceptMode === 'delay-list' && url.endsWith('/api/tasks') && req.method() === 'GET') return setTimeout(() => req.continue(), 2000);
  if (interceptMode === 'fail-delete' && req.method() === 'DELETE') return req.respond({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Something went wrong on the server.', code: 'SERVER_ERROR' }) });
  req.continue();
});

const shot = (name) => page.screenshot({ path: `${SHOTS}/${name}.png` });
const waitText = (text, timeout = 6000) => page.waitForFunction((t) => document.body.innerText.includes(t), { timeout }, text);
const hasText = (text) => page.evaluate((t) => document.body.innerText.includes(t), text);
const clickText = async (text, sel = 'button') => {
  const ok = await page.evaluate((t, s) => { const el = [...document.querySelectorAll(s)].find((e) => e.innerText.trim() === t && !e.disabled); if (el) { el.click(); return true; } return false; }, text, sel);
  if (!ok) throw new Error(`No clickable "${text}"`);
};
const setValue = (selector, value) => page.$eval(selector, (el, v) => {
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}, value);
const step = async (name, fn) => { try { const note = await fn(); log(name, true, note || ''); } catch (e) { log(name, false, e.message.split('\n')[0]); try { await shot('FAIL-' + name.replace(/\W+/g, '_').slice(0, 40)); } catch {} } };
const assert = (c, m) => { if (!c) throw new Error(m); };
const cards = () => page.$$eval('.task-card:not(.skeleton-card)', (els) => els.map((e) => e.querySelector('.task-title').innerText));

const email = `e2e${Date.now()}@example.com`;
const password = 'Passw0rdE2E';

await step('Unauthenticated visit to / redirects to /login', async () => {
  await page.goto(APP + '/', { waitUntil: 'networkidle0' });
  assert(page.url().endsWith('/login'), 'URL is ' + page.url());
  await shot('01-login');
});

await step('Login form validation (empty submit shows errors)', async () => {
  await clickText('Log in', 'button[type=submit]');
  await waitText('Enter a valid email address.');
  await waitText('Password is required.');
});

await step('Login with unknown account shows server error', async () => {
  await page.type('#email', 'nobody@example.com');
  await page.type('#password', 'Whatever123');
  await clickText('Log in', 'button[type=submit]');
  await waitText('Incorrect email or password.');
  await shot('02-login-error');
});

await step('Signup validation errors are displayed', async () => {
  await page.goto(APP + '/signup', { waitUntil: 'networkidle0' });
  await page.type('#email', 'bad-email');
  await page.type('#password', 'short');
  await page.type('#confirm', 'different');
  await clickText('Sign up', 'button[type=submit]');
  await waitText('Name is required.');
  await waitText('Enter a valid email address.');
  await waitText('Password must be at least 8 characters.');
  await waitText('Passwords do not match.');
  await shot('03-signup-validation');
});

await step('Signup with valid data creates account and opens dashboard', async () => {
  await page.goto(APP + '/signup', { waitUntil: 'networkidle0' });
  await page.type('#name', 'Sneha Tester');
  await page.type('#email', email);
  await page.type('#password', password);
  await page.type('#confirm', password);
  await clickText('Sign up', 'button[type=submit]');
  await waitText('My tasks');
  await waitText('No tasks yet');
  assert(page.url() === APP + '/', 'URL ' + page.url());
  await shot('04-dashboard-empty');
});

await step('Add-task form validation (empty title blocked client-side)', async () => {
  await clickText('+ Add task');
  await page.waitForSelector('[role=dialog]');
  await clickText('Add task', '[role=dialog] button[type=submit]');
  await waitText('Title is required.');
  await shot('05-add-task-validation');
});

const addTask = async (title, description, due) => {
  if (!(await page.$('[role=dialog]'))) { await clickText('+ Add task'); await page.waitForSelector('[role=dialog]'); }
  await page.$eval('#title', (e) => { e.value = ''; });
  await setValue('#title', title);
  await setValue('#description', description);
  await setValue('#dueDate', due);
  await clickText('Add task', '[role=dialog] button[type=submit]');
  await page.waitForFunction(() => !document.querySelector('[role=dialog]'), { timeout: 6000 });
};

await step('Create 3 tasks via the form; they render on the dashboard', async () => {
  await page.type('#title', 'Finish project report').catch(() => {});
  await setValue('#title', 'Finish project report');
  await setValue('#description', 'Write the introduction and implementation sections.');
  await setValue('#dueDate', '2027-01-15');
  await clickText('Add task', '[role=dialog] button[type=submit]');
  await page.waitForFunction(() => !document.querySelector('[role=dialog]'), { timeout: 6000 });
  await addTask('Pay electricity bill', 'Due last week - needs attention.', '2026-12-01');
  await addTask('Plan weekend trip', '', '');
  await waitText('Task added.');
  const t = await cards();
  assert(t.length === 3, 'cards: ' + JSON.stringify(t));
  assert(await hasText('Overdue'), 'overdue label missing');
  await shot('06-dashboard-tasks');
});

await step('Requests to /api/tasks carry "Authorization: Bearer <jwt>"', async () => {
  const bad = authHeaders.filter((h) => !/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(h.auth));
  assert(authHeaders.length > 0 && bad.length === 0, `${bad.length} of ${authHeaders.length} requests lacked a Bearer token`);
  return `${authHeaders.length} task requests, all with Bearer token`;
});

await step('Mark a task completed (PATCH) and see status change', async () => {
  await page.click('input[aria-label^="Mark \\"Finish project report\\""]');
  await waitText('Task marked as completed.');
  await page.waitForFunction(() => [...document.querySelectorAll('.task-card.completed .task-title')].some((e) => e.innerText === 'Finish project report'));
  await shot('07-task-completed');
});

await step('Completed status persists after a full page reload (database)', async () => {
  await page.reload({ waitUntil: 'networkidle0' });
  await page.waitForSelector('.task-card.completed');
  assert((await page.$$('.task-card.completed')).length === 1, 'completed count != 1');
});

await step('Edit a task (PUT) title and description', async () => {
  await page.evaluate(() => document.querySelector('button[aria-label="Edit \\"Plan weekend trip\\""]').click());
  await page.waitForSelector('[role=dialog]');
  await setValue('#title', 'Plan weekend trip to Pokhara');
  await setValue('#description', 'Book bus tickets and a hotel.');
  await shot('08-edit-task-form');
  await clickText('Save changes', '[role=dialog] button[type=submit]');
  await waitText('Task updated.');
  await waitText('Plan weekend trip to Pokhara');
});

await step('Filter: Completed shows only completed tasks', async () => {
  await clickText('Completed', '.chip');
  const t = await cards();
  assert(t.length === 1 && t[0] === 'Finish project report', JSON.stringify(t));
  await clickText('All', '.chip');
});

await step('Delete FAILS (server 500): task stays in the UI + error shown', async () => {
  interceptMode = 'fail-delete';
  await page.evaluate(() => document.querySelector('button[aria-label="Delete \\"Pay electricity bill\\""]').click());
  await page.waitForSelector('[role=dialog]');
  await clickText('Delete', '[role=dialog] button.btn-danger-solid');
  await waitText('Could not delete the task.');
  assert((await cards()).includes('Pay electricity bill'), 'task vanished although the server failed');
  await shot('09-delete-failed');
  interceptMode = null;
  await clickText('Cancel', '[role=dialog] button');
});

await step('Delete SUCCEEDS: task removed only after server confirms; gone after reload', async () => {
  await page.evaluate(() => document.querySelector('button[aria-label="Delete \\"Pay electricity bill\\""]').click());
  await page.waitForSelector('[role=dialog]');
  await shot('10-delete-confirm');
  await clickText('Delete', '[role=dialog] button.btn-danger-solid');
  await waitText('Task deleted.');
  assert(!(await cards()).includes('Pay electricity bill'), 'still shown');
  await page.reload({ waitUntil: 'networkidle0' });
  await page.waitForSelector('.task-card');
  assert(!(await cards()).includes('Pay electricity bill'), 'came back after reload');
});

await step('Network failure on load shows error state; "Try again" recovers', async () => {
  interceptMode = 'abort-list';
  await page.reload({ waitUntil: 'networkidle0' });
  await waitText('We couldn’t load your tasks');
  await waitText('Cannot reach the server');
  await shot('11-network-error');
  interceptMode = null;
  await clickText('Try again');
  await page.waitForSelector('.task-card:not(.skeleton-card)');
});

await step('Loading skeleton is shown while tasks are fetched', async () => {
  interceptMode = 'delay-list';
  const nav = page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.skeleton-card', { timeout: 8000 });
  await shot('12-loading-skeleton');
  await nav;
  await page.waitForSelector('.task-card:not(.skeleton-card)', { timeout: 10000 });
  interceptMode = null;
});

await step('Responsive layouts (tablet 768px, mobile 390px)', async () => {
  await page.setViewport({ width: 768, height: 1000 }); await sleep(300); await shot('13-tablet');
  await page.setViewport({ width: 390, height: 844, isMobile: true }); await sleep(300); await shot('14-mobile');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert(!overflow, 'horizontal scroll on mobile');
  await page.setViewport({ width: 1280, height: 860 });
});

await step('Expired JWT: redirected to /login with "session expired" notice', async () => {
  const token = await page.evaluate(() => sessionStorage.getItem('taskflow_token'));
  const id = jwt.decode(token).id;
  const expired = jwt.sign({ id }, SECRET, { expiresIn: -60 });
  await page.evaluate((t) => sessionStorage.setItem('taskflow_token', t), expired);
  await page.reload({ waitUntil: 'networkidle0' });
  await page.waitForFunction(() => location.pathname === '/login', { timeout: 6000 });
  await waitText('Your session has expired');
  assert(await page.evaluate(() => sessionStorage.getItem('taskflow_token')) === null, 'token not cleared');
  await shot('15-session-expired');
});

await step('Log in with the created account, then log out', async () => {
  await page.goto(APP + '/login', { waitUntil: 'networkidle0' });
  await page.type('#email', email);
  await page.type('#password', password);
  await clickText('Log in', 'button[type=submit]');
  await waitText('My tasks');
  await waitText('Plan weekend trip to Pokhara');
  await clickText('Log out');
  await page.waitForFunction(() => location.pathname === '/login');
});

await step('After logout, /  redirects to /login (route protected)', async () => {
  await page.goto(APP + '/', { waitUntil: 'networkidle0' });
  assert(page.url().endsWith('/login'), page.url());
});

await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\nE2E SUMMARY: ${results.length - failed} passed, ${failed} failed, ${results.length} total`);
fs.writeFileSync(new URL('./e2e-results.json', import.meta.url).pathname, JSON.stringify(results, null, 2));
process.exit(failed ? 1 : 0);
