const $ = (id) => document.getElementById(id);
chrome.storage.local.get(['geminiKey', 'model']).then(({ geminiKey, model }) => {
  $('key').placeholder = geminiKey ? 'Kayıtlı anahtar var (değiştirmek için yeni anahtar yazın)' : $('key').placeholder;
  if (model) $('model').value = model;
});
$('save').onclick = async () => {
  const key = $('key').value.trim();
  if (key && !/^[\x21-\x7e]{20,200}$/.test(key)) return ($('msg').textContent = 'Anahtar biçimi geçersiz.');
  await chrome.storage.local.set({ ...(key ? { geminiKey: key } : {}), model: $('model').value });
  $('key').value = '';
  $('msg').textContent = 'Kaydedildi.';
};
$('clear').onclick = async () => { await chrome.storage.local.remove('geminiKey'); $('msg').textContent = 'Anahtar silindi.'; };
