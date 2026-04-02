import { api } from './api.js';
import { TypingEngine } from './typingEngine.js';
import { computeStats } from './scorer.js';

// ─── State ────────────────────────────────────────────────────────────────────
let state = 'select';       // 'select' | 'loading' | 'idle' | 'armed' | 'running' | 'complete'
let selectedLang = null;
let currentSnippetId = null;
let engine = null;
let startTime = null;
let timerHandle = null;
let liveHandle = null;

const TEST_DURATION = 60; // seconds

// ─── DOM refs (populated in init) ─────────────────────────────────────────────
const $  = id => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);

let screens, els;

// ─── Entry Point ──────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  screens = {
    select:  $('screen-select'),
    test:    $('screen-test'),
    results: $('screen-results'),
  };

  els = {
    langGrid:      $('language-grid'),
    timer:         $('timer'),
    liveWpm:       $('live-wpm'),
    liveCpm:       $('live-cpm'),
    liveSpm:       $('live-spm'),
    liveAccuracy:  $('live-accuracy'),
    codeDisplay:   $('code-display'),
    lineNumbers:   $('line-numbers'),
    startOverlay:  $('start-overlay'),
    startBtn:      $('start-btn'),
    backBtn:       $('back-btn'),
    langBadge:     $('lang-badge'),
    editorFilename:$('editor-filename'),
    resultWpm:     $('result-wpm'),
    resultCpm:     $('result-cpm'),
    resultSpm:     $('result-spm'),
    resultAccuracy:$('result-accuracy'),
    resultChars:   $('result-chars'),
    resultErrors:  $('result-errors'),
    tryAgainBtn:   $('try-again-btn'),
    chooseLangBtn: $('choose-lang-btn'),
  };

  // Wire up buttons
  els.startBtn.addEventListener('click',     armTest);
  els.backBtn.addEventListener('click',      goToSelect);
  els.tryAgainBtn.addEventListener('click',  tryAgain);
  els.chooseLangBtn.addEventListener('click',goToSelect);
  $('stats-toggle').addEventListener('click', toggleStats);

  // Theme toggles (there are several, one per screen)
  $$('.theme-toggle').forEach(btn => btn.addEventListener('click', toggleTheme));

  // Single keydown handler for the whole document
  document.addEventListener('keydown', handleKeyDown);

  // Restore persisted preferences
  applyTheme(localStorage.getItem('theme') || 'dark');
  applyStatsVisibility(localStorage.getItem('statsHidden') === 'true');

  // Load language list from server
  try {
    const languages = await api.getLanguages();
    renderLanguageGrid(languages);
  } catch (err) {
    console.error('Failed to load languages:', err);
  }
});

// ─── Language Selection ────────────────────────────────────────────────────────
function renderLanguageGrid(languages) {
  els.langGrid.innerHTML = '';
  for (const lang of languages) {
    const btn = document.createElement('button');
    btn.className = 'language-card';
    btn.style.setProperty('--lang-color', lang.color);
    btn.innerHTML = `
      <span class="lang-name">${lang.name}</span>
      <span class="lang-ext">${lang.extension}</span>
    `;
    btn.addEventListener('click', () => startWithLanguage(lang));
    els.langGrid.appendChild(btn);
  }
}

// ─── Start a Test ─────────────────────────────────────────────────────────────
async function startWithLanguage(lang) {
  state = 'loading';
  selectedLang = lang;

  // Show test screen with overlay
  showScreen('test');
  els.startOverlay.style.display = 'flex';
  els.langBadge.textContent = lang.name;
  els.langBadge.style.setProperty('--lang-color', lang.color);
  resetStatDisplay();

  // Init engine
  engine = new TypingEngine({
    displayEl: els.codeDisplay,
    lineNumbersEl: els.lineNumbers,
    onNearEnd: loadNextSnippet,
  });

  // Fetch first snippet
  try {
    const snippet = await api.getRandomSnippet(lang.id);
    currentSnippetId = snippet.id;
    engine.loadSource(snippet.content);
    updateEditorMeta(snippet.id, lang);
    state = 'idle';
  } catch (err) {
    console.error('Failed to load snippet:', err);
    state = 'select';
    showScreen('select');
  }
}

function armTest() {
  if (state !== 'idle') return;
  state = 'armed';
  els.startOverlay.style.display = 'none';
  // Focus the editor area so the user can see the code clearly
  $('editor-content').focus();
}

function beginTiming() {
  state = 'running';
  startTime = Date.now();

  timerHandle = setInterval(() => {
    const elapsed = (Date.now() - startTime) / 1000;
    const remaining = Math.ceil(TEST_DURATION - elapsed);
    updateTimerDisplay(Math.max(0, remaining));
    if (elapsed >= TEST_DURATION) endTest();
  }, 100);

  liveHandle = setInterval(() => {
    const elapsed = (Date.now() - startTime) / 1000;
    if (elapsed > 0) updateLiveStats(elapsed);
  }, 300);
}

// ─── Keyboard Handler ─────────────────────────────────────────────────────────
function handleKeyDown(e) {
  if (state !== 'armed' && state !== 'running') return;

  // Ignore modifier combos (allow Shift for uppercase / symbols)
  if (e.ctrlKey || e.altKey || e.metaKey) return;

  let handled = true;
  if (e.key === 'Backspace') {
    // Only start the timer if there's a character to delete (position > 0)
    if (state === 'armed' && engine.currentIndex > 0) beginTiming();
    engine.backspace();
  } else if (e.key === 'Enter') {
    if (state === 'armed') beginTiming();
    engine.type('\n');
  } else if (e.key === 'Tab') {
    if (state === 'armed') beginTiming();
    engine.type('\t');
  } else if (e.key.length === 1) {
    if (state === 'armed') beginTiming();
    engine.type(e.key);
  } else {
    handled = false;
  }

  if (handled) e.preventDefault();
}

// ─── End Test ─────────────────────────────────────────────────────────────────
function endTest() {
  if (state === 'complete') return; // guard against re-entry
  clearInterval(timerHandle);
  clearInterval(liveHandle);
  timerHandle = null;
  liveHandle = null;
  state = 'complete';

  updateTimerDisplay(0);

  const elapsed = startTime ? (Date.now() - startTime) / 1000 : TEST_DURATION;
  const stats = computeStats(engine, Math.min(elapsed, TEST_DURATION), selectedLang.id);

  els.resultWpm.textContent      = stats.wpm;
  els.resultCpm.textContent      = stats.cpm;
  els.resultSpm.textContent      = stats.spm;
  els.resultAccuracy.textContent = `${stats.accuracy}%`;
  els.resultChars.textContent    = stats.correctChars;
  els.resultErrors.textContent   = stats.errors;

  showScreen('results');
}

// ─── Navigation ───────────────────────────────────────────────────────────────
async function tryAgain() {
  clearTimers();
  if (engine) engine.reset();
  resetStatDisplay();
  state = 'loading';

  showScreen('test');
  els.startOverlay.style.display = 'flex';

  try {
    const snippet = await api.getRandomSnippet(selectedLang.id);
    currentSnippetId = snippet.id;
    engine.loadSource(snippet.content);
    updateEditorMeta(snippet.id, selectedLang);
    state = 'idle';
  } catch (err) {
    console.error('Failed to reload snippet:', err);
    goToSelect();
  }
}

function goToSelect() {
  clearTimers();
  state = 'select';
  selectedLang = null;
  currentSnippetId = null;
  if (engine) { engine.reset(); engine = null; }
  showScreen('select');
}

// ─── Snippet Preloading ───────────────────────────────────────────────────────
async function loadNextSnippet() {
  if (!selectedLang) return;
  try {
    const snippet = await api.getNextSnippet(selectedLang.id, currentSnippetId);
    currentSnippetId = snippet.id;
    engine.appendSource(snippet.content);
  } catch (err) {
    console.error('Failed to preload next snippet:', err);
    // Re-arm near-end detection so a retry fires on the next qualifying keypress
    engine._nearEndFired = false;
    engine._appendPending = false;
  }
}

// ─── Display Helpers ──────────────────────────────────────────────────────────
function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle('active', key === name);
  });
}

function updateTimerDisplay(remaining) {
  els.timer.textContent = remaining;
  els.timer.className = 'stat-value timer-value';
  if (remaining <= 5)  els.timer.classList.add('danger');
  else if (remaining <= 10) els.timer.classList.add('warning');
}

function updateLiveStats(elapsed) {
  const stats = computeStats(engine, elapsed, selectedLang.id);
  els.liveWpm.textContent      = stats.wpm;
  els.liveCpm.textContent      = stats.cpm;
  els.liveSpm.textContent      = stats.spm;
  els.liveAccuracy.textContent = `${stats.accuracy}%`;
}

function resetStatDisplay() {
  els.timer.textContent = TEST_DURATION;
  els.timer.className = 'stat-value timer-value';
  els.liveWpm.textContent      = '--';
  els.liveCpm.textContent      = '--';
  els.liveSpm.textContent      = '--';
  els.liveAccuracy.textContent = '--%';
  startTime = null;
}

function updateEditorMeta(snippetId, lang) {
  els.editorFilename.textContent = `${snippetId}${lang.extension}`;
}

function clearTimers() {
  clearInterval(timerHandle);
  clearInterval(liveHandle);
  timerHandle = null;
  liveHandle = null;
}

// ─── Theme ─────────────────────────────────────────────────────────────────────
function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  localStorage.setItem('theme', next);
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $$('.theme-toggle').forEach(btn => {
    btn.textContent = theme === 'dark' ? 'Light' : 'Dark';
  });
}

// ─── Stats Visibility ─────────────────────────────────────────────────────────
function toggleStats() {
  const statsBar = document.querySelector('.stats-bar');
  const hidden = !statsBar.classList.contains('hidden');
  applyStatsVisibility(hidden);
  localStorage.setItem('statsHidden', hidden);
}

function applyStatsVisibility(hidden) {
  document.querySelector('.stats-bar').classList.toggle('hidden', hidden);
  $('stats-toggle').textContent = hidden ? 'Show Stats' : 'Hide Stats';
}
