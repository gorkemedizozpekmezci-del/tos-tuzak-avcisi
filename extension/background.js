// Servis çalışanı: LLM çağrısı yalnızca burada yapılır (anahtar sayfaya hiç inmez).
import { analyzeDocument, DEFAULT_MODEL, geminiClient } from './core/analyze.js';

const getKey = async () => (await chrome.storage.local.get('geminiKey')).geminiKey || '';

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  (async () => {
    if (msg?.type === 'hasKey') return reply({ ok: true, hasKey: !!(await getKey()) });
    if (msg?.type === 'setKey') {
      const key = String(msg.key || '').trim();
      if (!/^[\x21-\x7e]{20,200}$/.test(key)) return reply({ ok: false, error: 'Anahtar biçimi geçersiz.' });
      await chrome.storage.local.set({ geminiKey: key });
      return reply({ ok: true });
    }
    if (msg?.type === 'analyze') {
      const apiKey = await getKey();
      if (!apiKey) return reply({ ok: false, error: 'Önce Gemini API anahtarınızı girin.', needKey: true });
      const { model = DEFAULT_MODEL } = await chrome.storage.local.get('model');
      return reply(await analyzeDocument(msg.doc, { ask: geminiClient({ apiKey, model }) }));
    }
    reply({ ok: false, error: 'bilinmeyen istek' });
  })().catch((e) => reply({ ok: false, error: 'Beklenmeyen hata: ' + String(e?.message || e).slice(0, 120) }));
  return true; // yanıt asenkron
});

// Araç çubuğu simgesi: paneli aç/kapat (yalnızca üst çerçeve).
chrome.action.onClicked.addListener((tab) => {
  if (tab.id) chrome.tabs.sendMessage(tab.id, { type: 'toggle' }, { frameId: 0 }).catch(() => {});
});
