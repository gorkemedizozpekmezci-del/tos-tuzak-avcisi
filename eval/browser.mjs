// Headless Edge/Chrome + CDP ile sayfayı açar ve uzantının AYNI yakalama kodunu (extension/extract.js) çalıştırır.
// Eval'in ölçtüğü metin, kullanıcının tarayıcısında uzantının yakalayacağı metinle aynıdır.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const EXTRACT = fs.readFileSync(path.join(here, '..', 'extension', 'extract.js'), 'utf8');
const CANDIDATES = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function openBrowser({ port = 9340 } = {}) {
  const exe = CANDIDATES.find((p) => fs.existsSync(p));
  if (!exe) throw new Error('Edge/Chrome bulunamadı; BROWSER_PATH verin.');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'tos-eval-'));
  const proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1280,900', '--no-first-run', '--lang=tr-TR', 'about:blank'], { stdio: 'ignore' });
  let page;
  for (let i = 0; i < 100 && !page; i++) {
    try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); } catch { await sleep(150); }
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map();
  ws.onmessage = (m) => { const msg = JSON.parse(m.data); if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); } };
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable');
  await send('Network.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0 Safari/537.36', acceptLanguage: 'tr-TR,tr;q=0.9,en;q=0.8' });

  /** URL'yi açar, bekler, extract.js ile metni döndürür: { url, title, visible, hidden, truncated, chars, ... } */
  async function capture(url, { waitMs = 4000 } = {}) {
    await send('Page.navigate', { url });
    await sleep(waitMs);
    const r = await send('Runtime.evaluate', { expression: `${EXTRACT}\n;globalThis.tosExtract(document)`, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text);
    return r.result.result.value;
  }
  async function close() { send('Browser.close'); await sleep(400); ws.close(); proc.kill(); }
  return { capture, close };
}
