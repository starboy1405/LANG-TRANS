const LANGUAGES = [
  { code: 'en', name: 'English', speech: 'en-US' },
  { code: 'es', name: 'Spanish', speech: 'es-ES' },
  { code: 'fr', name: 'French', speech: 'fr-FR' },
  { code: 'de', name: 'German', speech: 'de-DE' },
  { code: 'ur', name: 'Urdu', speech: 'ur-PK' },
  { code: 'ar', name: 'Arabic', speech: 'ar-SA' },
  { code: 'hi', name: 'Hindi', speech: 'hi-IN' },
  { code: 'zh-CN', name: 'Chinese (Simplified)', speech: 'zh-CN' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', speech: 'zh-TW' },
  { code: 'ja', name: 'Japanese', speech: 'ja-JP' },
  { code: 'ko', name: 'Korean', speech: 'ko-KR' },
  { code: 'pt', name: 'Portuguese', speech: 'pt-BR' },
  { code: 'ru', name: 'Russian', speech: 'ru-RU' },
  { code: 'it', name: 'Italian', speech: 'it-IT' },
  { code: 'tr', name: 'Turkish', speech: 'tr-TR' },
  { code: 'nl', name: 'Dutch', speech: 'nl-NL' },
  { code: 'pl', name: 'Polish', speech: 'pl-PL' },
  { code: 'sv', name: 'Swedish', speech: 'sv-SE' },
  { code: 'id', name: 'Indonesian', speech: 'id-ID' },
  { code: 'vi', name: 'Vietnamese', speech: 'vi-VN' },
  { code: 'th', name: 'Thai', speech: 'th-TH' },
  { code: 'bn', name: 'Bengali', speech: 'bn-IN' },
  { code: 'fa', name: 'Persian', speech: 'fa-IR' },
  { code: 'pa', name: 'Punjabi', speech: 'pa-IN' },
  { code: 'uk', name: 'Ukrainian', speech: 'uk-UA' },
  { code: 'el', name: 'Greek', speech: 'el-GR' },
  { code: 'he', name: 'Hebrew', speech: 'he-IL' },
  { code: 'ro', name: 'Romanian', speech: 'ro-RO' },
  { code: 'cs', name: 'Czech', speech: 'cs-CZ' },
  { code: 'da', name: 'Danish', speech: 'da-DK' },
  { code: 'fi', name: 'Finnish', speech: 'fi-FI' },
  { code: 'no', name: 'Norwegian', speech: 'nb-NO' },
  { code: 'ms', name: 'Malay', speech: 'ms-MY' },
  { code: 'ta', name: 'Tamil', speech: 'ta-IN' },
  { code: 'te', name: 'Telugu', speech: 'te-IN' }
];

const PROVIDER_NAMES = {
  'google-free': 'Google Translate',
  mymemory: 'MyMemory API',
  'google-official': 'Google Cloud API',
  microsoft: 'Microsoft Translator'
};

const STORAGE_KEYS = {
  THEME: 'linguaflow_theme',
  HISTORY: 'linguaflow_history',
  SETTINGS: 'linguaflow_settings',
  LANGS: 'linguaflow_langs'
};

// DOM Elements
const els = {
  sourceLang: document.getElementById('sourceLang'),
  targetLang: document.getElementById('targetLang'),
  sourceQuickLangs: document.getElementById('sourceQuickLangs'),
  targetQuickLangs: document.getElementById('targetQuickLangs'),
  swapBtn: document.getElementById('swapBtn'),
  sourceText: document.getElementById('sourceText'),
  translatedText: document.getElementById('translatedText'),
  detectedBadge: document.getElementById('detectedBadge'),
  translationMeta: document.getElementById('translationMeta'),
  alternativesBox: document.getElementById('alternativesBox'),
  samplePrompts: document.getElementById('samplePrompts'),
  loadingSkeleton: document.getElementById('loadingSkeleton'),
  charCount: document.getElementById('charCount'),
  translateBtn: document.getElementById('translateBtn'),
  clearBtn: document.getElementById('clearBtn'),
  copyBtn: document.getElementById('copyBtn'),
  copyBtnLabel: document.getElementById('copyBtnLabel'),
  speakSourceBtn: document.getElementById('speakSourceBtn'),
  speakTargetBtn: document.getElementById('speakTargetBtn'),
  speechRate: document.getElementById('speechRate'),
  micBtn: document.getElementById('micBtn'),
  starBtn: document.getElementById('starBtn'),
  autoTranslateToggle: document.getElementById('autoTranslateToggle'),
  themeToggle: document.getElementById('themeToggle'),
  themeIconSun: document.getElementById('themeIconSun'),
  themeIconMoon: document.getElementById('themeIconMoon'),
  historyBtn: document.getElementById('historyBtn'),
  historyCount: document.getElementById('historyCount'),
  historyDrawer: document.getElementById('historyDrawer'),
  drawerBackdrop: document.getElementById('drawerBackdrop'),
  closeDrawerBtn: document.getElementById('closeDrawerBtn'),
  historyList: document.getElementById('historyList'),
  clearHistoryBtn: document.getElementById('clearHistoryBtn'),
  providerBtn: document.getElementById('providerBtn'),
  providerLabel: document.getElementById('providerLabel'),
  settingsModal: document.getElementById('settingsModal'),
  modalBackdrop: document.getElementById('modalBackdrop'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelSettingsBtn: document.getElementById('cancelSettingsBtn'),
  settingsForm: document.getElementById('settingsForm'),
  providerSelect: document.getElementById('providerSelect'),
  apiKeyFields: document.getElementById('apiKeyFields'),
  apiKeyInput: document.getElementById('apiKeyInput'),
  regionField: document.getElementById('regionField'),
  regionInput: document.getElementById('regionInput'),
  toastContainer: document.getElementById('toastContainer')
};

// Application State
const state = {
  lastTranslation: '',
  detectedSource: '',
  currentEntryId: null,
  activeTab: 'all',
  history: loadJson(STORAGE_KEYS.HISTORY, []),
  settings: loadJson(STORAGE_KEYS.SETTINGS, {
    provider: 'google-free',
    apiKey: '',
    region: ''
  }),
  debounceTimer: null,
  abortController: null,
  recognition: null,
  isListening: false,
  speakingTarget: null,
  useBackend: window.location.protocol.startsWith('http')
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function getLangName(code) {
  if (code === 'auto') return 'Auto-Detect';
  return LANGUAGES.find(l => l.code === code)?.name || code.toUpperCase();
}

function getSpeechLang(code) {
  return LANGUAGES.find(l => l.code === code)?.speech || code;
}

function showToast(message, isError = false) {
  const toast = document.createElement('div');
  toast.className = `toast${isError ? ' error' : ''}`;
  toast.textContent = message;
  els.toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 2800);
}

// Initialize Language Dropdowns
function initLanguages() {
  const autoOpt = new Option('Auto-Detect', 'auto');
  els.sourceLang.add(autoOpt);

  for (const lang of LANGUAGES) {
    els.sourceLang.add(new Option(lang.name, lang.code));
    els.targetLang.add(new Option(lang.name, lang.code));
  }

  const savedLangs = loadJson(STORAGE_KEYS.LANGS, { source: 'auto', target: 'es' });
  els.sourceLang.value = savedLangs.source || 'auto';
  els.targetLang.value = savedLangs.target || 'es';
  syncQuickLangPills();
}

function syncQuickLangPills() {
  const src = els.sourceLang.value;
  const tgt = els.targetLang.value;

  els.sourceQuickLangs.querySelectorAll('.quick-lang').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === src);
  });
  els.targetQuickLangs.querySelectorAll('.quick-lang').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === tgt);
  });

  saveJson(STORAGE_KEYS.LANGS, { source: src, target: tgt });
}

// Theme
function initTheme() {
  const saved = localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  applyTheme(saved);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
  const isDark = theme === 'dark';
  els.themeIconSun.classList.toggle('hidden', !isDark);
  els.themeIconMoon.classList.toggle('hidden', isDark);
}

async function safeJson(res) {
  const raw = await res.text();
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error(`Unexpected response from server (${res.status})`);
  }
}

// Direct browser translation fallback (allows running on Live Server without Node backend)
async function translateDirectInBrowser({ text, source, target, provider, apiKey, region, signal }) {
  if (source !== 'auto' && source === target) {
    return { translatedText: text, detectedSource: source, provider: 'Direct', alternatives: [] };
  }

  if (provider === 'google-official') {
    if (!apiKey) throw new Error('Google Cloud Translation API key is required');
    const url = `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(apiKey)}`;
    const payload = { q: text, target, format: 'text' };
    if (source && source !== 'auto') payload.source = source;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify(payload)
    });
    const data = await safeJson(res);
    if (!res.ok || data.error) throw new Error(data.error?.message || `Google Cloud API error (${res.status})`);
    const t = data.data?.translations?.[0];
    return {
      translatedText: t?.translatedText || '',
      detectedSource: t?.detectedSourceLanguage || source,
      provider: 'Google Cloud Translation API',
      alternatives: []
    };
  }

  if (provider === 'microsoft') {
    if (!apiKey) throw new Error('Microsoft Translator API key is required');
    let url = `https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&to=${encodeURIComponent(target)}`;
    if (source && source !== 'auto') url += `&from=${encodeURIComponent(source)}`;
    const headers = { 'Ocp-Apim-Subscription-Key': apiKey, 'Content-Type': 'application/json' };
    if (region) headers['Ocp-Apim-Subscription-Region'] = region;
    const res = await fetch(url, {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify([{ Text: text }])
    });
    const data = await safeJson(res);
    if (!res.ok || data.error) throw new Error(data.error?.message || `Microsoft Translator error (${res.status})`);
    const item = data[0];
    return {
      translatedText: item?.translations?.[0]?.text || '',
      detectedSource: item?.detectedLanguage?.language || source,
      provider: 'Microsoft Translator',
      alternatives: []
    };
  }

  async function tryGoogleFree() {
    const sl = source || 'auto';
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(target)}&dt=t&dt=bd&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`Google Translate returned status ${res.status}`);
    const data = await safeJson(res);
    if (!Array.isArray(data) || !Array.isArray(data[0])) {
      throw new Error('Unexpected response format from Google Translate');
    }
    const translatedText = data[0].map(seg => (Array.isArray(seg) ? seg[0] : '')).join('');
    const detectedSource = typeof data[2] === 'string' ? data[2] : sl;
    const alternatives = Array.isArray(data[1])
      ? data[1].filter(e => Array.isArray(e) && Array.isArray(e[1])).map(e => ({ pos: e[0] || '', terms: e[1].slice(0, 5) }))
      : [];
    return { translatedText, detectedSource, provider: 'Google Translate', alternatives };
  }

  async function tryMyMemory() {
    const sl = !source || source === 'auto' ? 'en' : source;
    const langpair = encodeURIComponent(`${sl}|${target}`);
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langpair}`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`MyMemory returned status ${res.status}`);
    const data = await safeJson(res);
    if (data.responseStatus !== 200 || !data.responseData?.translatedText) {
      throw new Error(data.responseDetails || 'MyMemory translation failed');
    }
    return { translatedText: data.responseData.translatedText, detectedSource: sl, provider: 'MyMemory', alternatives: [] };
  }

  if (provider === 'mymemory') return tryMyMemory();
  try {
    return await tryGoogleFree();
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    return await tryMyMemory();
  }
}

// Translation Core
async function performTranslation({ saveToHistory = true } = {}) {
  const text = els.sourceText.value;
  if (!text.trim()) {
    resetOutput();
    return;
  }

  if (state.abortController) {
    state.abortController.abort();
  }
  state.abortController = new AbortController();

  setLoading(true);

  const payload = {
    text,
    source: els.sourceLang.value,
    target: els.targetLang.value,
    provider: state.settings.provider,
    apiKey: state.settings.apiKey,
    region: state.settings.region
  };

  try {
    let data = null;

    // Use backend API when served by server.js; fall back to direct browser translation otherwise
    if (state.useBackend) {
      try {
        const response = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: state.abortController.signal,
          body: JSON.stringify(payload)
        });
        const contentType = response.headers.get('content-type') || '';
        if (response.status === 404 || response.status === 405 || !contentType.includes('application/json')) {
          state.useBackend = false;
        } else {
          const parsed = await response.json();
          if (!response.ok) {
            throw new Error(parsed.error || 'Translation failed');
          }
          data = parsed;
        }
      } catch (backendErr) {
        if (backendErr.name === 'AbortError') throw backendErr;
        if (backendErr.message && backendErr.message !== 'Failed to fetch') {
          throw backendErr;
        }
        state.useBackend = false;
      }
    }

    if (!data) {
      data = await translateDirectInBrowser({ ...payload, signal: state.abortController.signal });
    }

    state.lastTranslation = data.translatedText || '';
    state.detectedSource = data.detectedSource || '';

    els.translatedText.textContent = state.lastTranslation;
    els.translatedText.classList.remove('placeholder');

    if (els.sourceLang.value === 'auto' && state.detectedSource) {
      els.detectedBadge.textContent = `Detected: ${getLangName(state.detectedSource)}`;
      els.detectedBadge.classList.remove('hidden');
    } else {
      els.detectedBadge.classList.add('hidden');
    }

    els.translationMeta.textContent = `via ${data.provider || 'Translation API'}`;
    renderAlternatives(data.alternatives || []);
    updateOutputButtons(true);

    if (saveToHistory) {
      addHistoryEntry({
        sourceText: text.trim(),
        translatedText: state.lastTranslation,
        source: els.sourceLang.value === 'auto' ? (state.detectedSource || 'auto') : els.sourceLang.value,
        target: els.targetLang.value
      });
    }
  } catch (err) {
    if (err.name === 'AbortError') return;
    showToast(err.message || 'Could not translate text', true);
  } finally {
    setLoading(false);
  }
}

function setLoading(isLoading) {
  els.translateBtn.disabled = isLoading;
  els.loadingSkeleton.classList.toggle('hidden', !isLoading);
  els.translatedText.classList.toggle('hidden', isLoading);
}

function resetOutput() {
  state.lastTranslation = '';
  state.detectedSource = '';
  state.currentEntryId = null;
  els.translatedText.textContent = 'Translation will appear here...';
  els.translatedText.classList.add('placeholder');
  els.detectedBadge.classList.add('hidden');
  els.translationMeta.textContent = '';
  els.alternativesBox.classList.add('hidden');
  els.alternativesBox.innerHTML = '';
  updateOutputButtons(false);
}

function updateOutputButtons(hasTranslation) {
  els.copyBtn.disabled = !hasTranslation;
  els.speakTargetBtn.disabled = !hasTranslation;
  els.starBtn.disabled = !hasTranslation;
  els.starBtn.classList.remove('starred');
}

function renderAlternatives(alternatives) {
  if (!alternatives.length) {
    els.alternativesBox.classList.add('hidden');
    els.alternativesBox.innerHTML = '';
    return;
  }

  els.alternativesBox.innerHTML = alternatives
    .slice(0, 3)
    .map(alt => `<span class="alt-chip"><strong>${escapeHtml(alt.pos)}:</strong> ${alt.terms.map(escapeHtml).join(', ')}</span>`)
    .join('');
  els.alternativesBox.classList.remove('hidden');
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

// Input Handling
function handleSourceInput() {
  const text = els.sourceText.value;
  const len = text.length;
  els.charCount.textContent = `${len} / 5000`;
  els.charCount.classList.toggle('warn', len > 4500);

  const hasText = text.trim().length > 0;
  els.clearBtn.classList.toggle('hidden', !hasText);
  els.samplePrompts.classList.toggle('hidden', hasText);
  els.speakSourceBtn.disabled = !hasText;

  // Auto-resize textarea
  els.sourceText.style.height = 'auto';
  els.sourceText.style.height = `${Math.max(190, Math.min(els.sourceText.scrollHeight, 400))}px`;

  if (!hasText) {
    clearTimeout(state.debounceTimer);
    resetOutput();
    return;
  }

  if (els.autoTranslateToggle.checked) {
    clearTimeout(state.debounceTimer);
    state.debounceTimer = setTimeout(() => {
      performTranslation({ saveToHistory: true });
    }, 550);
  }
}

// Swap Languages
function swapLanguages() {
  const currentSource = els.sourceLang.value;
  const currentTarget = els.targetLang.value;
  const newTarget = currentSource === 'auto' ? (state.detectedSource || 'en') : currentSource;

  if (newTarget === currentTarget) return;

  els.sourceLang.value = currentTarget;
  els.targetLang.value = newTarget;
  syncQuickLangPills();

  if (state.lastTranslation) {
    els.sourceText.value = state.lastTranslation;
    handleSourceInput();
    performTranslation({ saveToHistory: false });
  } else if (els.sourceText.value.trim()) {
    performTranslation({ saveToHistory: false });
  }
}

// Copy to Clipboard
async function copyTranslation() {
  if (!state.lastTranslation) return;
  try {
    await navigator.clipboard.writeText(state.lastTranslation);
    els.copyBtnLabel.textContent = 'Copied!';
    els.copyBtn.classList.add('active');
    showToast('Translation copied to clipboard');
    setTimeout(() => {
      els.copyBtnLabel.textContent = 'Copy';
      els.copyBtn.classList.remove('active');
    }, 1800);
  } catch {
    showToast('Unable to copy to clipboard', true);
  }
}

// Text-to-Speech
function toggleSpeak(text, langCode, btnEl) {
  if (!('speechSynthesis' in window)) {
    showToast('Text-to-speech is not supported in this browser.', true);
    return;
  }

  if (window.speechSynthesis.speaking && state.speakingTarget === btnEl) {
    window.speechSynthesis.cancel();
    resetSpeakingState();
    return;
  }

  window.speechSynthesis.cancel();
  resetSpeakingState();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = getSpeechLang(langCode === 'auto' ? (state.detectedSource || 'en') : langCode);
  utterance.rate = parseFloat(els.speechRate.value) || 1;

  state.speakingTarget = btnEl;
  btnEl.classList.add('active');

  utterance.onend = resetSpeakingState;
  utterance.onerror = resetSpeakingState;

  window.speechSynthesis.speak(utterance);
}

function resetSpeakingState() {
  els.speakSourceBtn.classList.remove('active');
  els.speakTargetBtn.classList.remove('active');
  state.speakingTarget = null;
}

// Voice Input (Speech-to-Text)
function initSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    els.micBtn.classList.add('hidden');
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;

  recognition.onstart = () => {
    state.isListening = true;
    els.micBtn.classList.add('listening');
  };

  recognition.onresult = event => {
    const transcript = Array.from(event.results)
      .map(r => r[0].transcript)
      .join('');
    els.sourceText.value = transcript;
    handleSourceInput();
  };

  recognition.onerror = () => {
    state.isListening = false;
    els.micBtn.classList.remove('listening');
    showToast('Voice input stopped or unavailable.', true);
  };

  recognition.onend = () => {
    state.isListening = false;
    els.micBtn.classList.remove('listening');
  };

  state.recognition = recognition;
}

function toggleVoiceInput() {
  if (!state.recognition) return;
  if (state.isListening) {
    state.recognition.stop();
    return;
  }
  const src = els.sourceLang.value;
  state.recognition.lang = src === 'auto' ? 'en-US' : getSpeechLang(src);
  state.recognition.start();
}

// History & Favorites
function addHistoryEntry({ sourceText, translatedText, source, target }) {
  const existingIndex = state.history.findIndex(
    item => item.sourceText === sourceText && item.source === source && item.target === target
  );

  let starred = false;
  if (existingIndex !== -1) {
    starred = state.history[existingIndex].starred;
    state.history.splice(existingIndex, 1);
  }

  const entry = {
    id: Date.now().toString(36),
    sourceText,
    translatedText,
    source,
    target,
    starred,
    timestamp: Date.now()
  };

  state.history.unshift(entry);
  if (state.history.length > 40) state.history.pop();
  state.currentEntryId = entry.id;

  els.starBtn.classList.toggle('starred', starred);
  saveJson(STORAGE_KEYS.HISTORY, state.history);
  renderHistory();
}

function toggleStarCurrent() {
  if (!state.currentEntryId) return;
  const entry = state.history.find(item => item.id === state.currentEntryId);
  if (!entry) return;
  entry.starred = !entry.starred;
  els.starBtn.classList.toggle('starred', entry.starred);
  saveJson(STORAGE_KEYS.HISTORY, state.history);
  renderHistory();
  showToast(entry.starred ? 'Saved to favorites' : 'Removed from favorites');
}

function renderHistory() {
  els.historyCount.textContent = state.history.length;
  const items = state.activeTab === 'saved'
    ? state.history.filter(i => i.starred)
    : state.history;

  if (!items.length) {
    els.historyList.innerHTML = `<p class="empty-history">${
      state.activeTab === 'saved' ? 'No saved translations yet.' : 'Your recent translations will appear here.'
    }</p>`;
    return;
  }

  els.historyList.innerHTML = items.map(item => `
    <div class="history-item" data-id="${item.id}">
      <div class="history-item-top">
        <span>${escapeHtml(getLangName(item.source))} → ${escapeHtml(getLangName(item.target))}</span>
        <span>${item.starred ? '★ Saved' : ''}</span>
      </div>
      <p class="history-src">${escapeHtml(item.sourceText)}</p>
      <p class="history-tgt">${escapeHtml(item.translatedText)}</p>
    </div>
  `).join('');
}

function openDrawer() {
  renderHistory();
  els.drawerBackdrop.classList.remove('hidden');
  els.historyDrawer.classList.remove('hidden');
}

function closeDrawer() {
  els.drawerBackdrop.classList.add('hidden');
  els.historyDrawer.classList.add('hidden');
}

// Provider Settings Modal
function syncProviderUI() {
  els.providerLabel.textContent = PROVIDER_NAMES[state.settings.provider] || 'Google Translate';
  els.providerSelect.value = state.settings.provider;
  els.apiKeyInput.value = state.settings.apiKey || '';
  els.regionInput.value = state.settings.region || '';
  updateModalKeyVisibility();
}

function updateModalKeyVisibility() {
  const p = els.providerSelect.value;
  const needsKey = p === 'google-official' || p === 'microsoft';
  els.apiKeyFields.classList.toggle('hidden', !needsKey);
  els.regionField.classList.toggle('hidden', p !== 'microsoft');
}

function openModal() {
  syncProviderUI();
  els.modalBackdrop.classList.remove('hidden');
  els.settingsModal.classList.remove('hidden');
}

function closeModal() {
  els.modalBackdrop.classList.add('hidden');
  els.settingsModal.classList.add('hidden');
}

// Event Listeners
function bindEvents() {
  els.sourceLang.addEventListener('change', () => {
    syncQuickLangPills();
    if (els.sourceText.value.trim()) performTranslation({ saveToHistory: false });
  });

  els.targetLang.addEventListener('change', () => {
    syncQuickLangPills();
    if (els.sourceText.value.trim()) performTranslation({ saveToHistory: true });
  });

  els.sourceQuickLangs.addEventListener('click', e => {
    const btn = e.target.closest('.quick-lang');
    if (!btn) return;
    els.sourceLang.value = btn.dataset.lang;
    syncQuickLangPills();
    if (els.sourceText.value.trim()) performTranslation({ saveToHistory: false });
  });

  els.targetQuickLangs.addEventListener('click', e => {
    const btn = e.target.closest('.quick-lang');
    if (!btn) return;
    els.targetLang.value = btn.dataset.lang;
    syncQuickLangPills();
    if (els.sourceText.value.trim()) performTranslation({ saveToHistory: true });
  });

  els.swapBtn.addEventListener('click', swapLanguages);
  els.sourceText.addEventListener('input', handleSourceInput);
  els.translateBtn.addEventListener('click', () => performTranslation({ saveToHistory: true }));

  els.clearBtn.addEventListener('click', () => {
    els.sourceText.value = '';
    handleSourceInput();
    els.sourceText.focus();
  });

  els.samplePrompts.addEventListener('click', e => {
    const chip = e.target.closest('.sample-chip');
    if (!chip) return;
    els.sourceText.value = chip.dataset.text;
    handleSourceInput();
    performTranslation({ saveToHistory: true });
  });

  els.copyBtn.addEventListener('click', copyTranslation);
  els.starBtn.addEventListener('click', toggleStarCurrent);

  els.speakSourceBtn.addEventListener('click', () => {
    toggleSpeak(els.sourceText.value, els.sourceLang.value, els.speakSourceBtn);
  });

  els.speakTargetBtn.addEventListener('click', () => {
    toggleSpeak(state.lastTranslation, els.targetLang.value, els.speakTargetBtn);
  });

  els.micBtn.addEventListener('click', toggleVoiceInput);

  els.themeToggle.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  // History Drawer
  els.historyBtn.addEventListener('click', openDrawer);
  els.closeDrawerBtn.addEventListener('click', closeDrawer);
  els.drawerBackdrop.addEventListener('click', closeDrawer);

  document.querySelectorAll('.drawer-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.drawer-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      state.activeTab = tab.dataset.tab;
      renderHistory();
    });
  });

  els.clearHistoryBtn.addEventListener('click', () => {
    state.history = [];
    saveJson(STORAGE_KEYS.HISTORY, []);
    renderHistory();
    showToast('History cleared');
  });

  els.historyList.addEventListener('click', e => {
    const itemEl = e.target.closest('.history-item');
    if (!itemEl) return;
    const entry = state.history.find(h => h.id === itemEl.dataset.id);
    if (!entry) return;
    els.sourceLang.value = entry.source || 'auto';
    els.targetLang.value = entry.target || 'es';
    syncQuickLangPills();
    els.sourceText.value = entry.sourceText;
    handleSourceInput();
    els.translatedText.textContent = entry.translatedText;
    els.translatedText.classList.remove('placeholder');
    state.lastTranslation = entry.translatedText;
    state.currentEntryId = entry.id;
    updateOutputButtons(true);
    els.starBtn.classList.toggle('starred', entry.starred);
    closeDrawer();
  });

  // Settings Modal
  els.providerBtn.addEventListener('click', openModal);
  els.closeModalBtn.addEventListener('click', closeModal);
  els.cancelSettingsBtn.addEventListener('click', closeModal);
  els.modalBackdrop.addEventListener('click', closeModal);
  els.providerSelect.addEventListener('change', updateModalKeyVisibility);

  els.settingsForm.addEventListener('submit', e => {
    e.preventDefault();
    state.settings = {
      provider: els.providerSelect.value,
      apiKey: els.apiKeyInput.value.trim(),
      region: els.regionInput.value.trim()
    };
    saveJson(STORAGE_KEYS.SETTINGS, state.settings);
    syncProviderUI();
    closeModal();
    showToast(`Switched to ${PROVIDER_NAMES[state.settings.provider]}`);
    if (els.sourceText.value.trim()) performTranslation({ saveToHistory: false });
  });

  // Keyboard Shortcuts
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeDrawer();
      closeModal();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      performTranslation({ saveToHistory: true });
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      swapLanguages();
    }
  });
}

// Bootstrap
initLanguages();
initTheme();
initSpeechRecognition();
syncProviderUI();
renderHistory();
bindEvents();
