/**
 * BitMiner Main Application Controller
 * Manages Tab Routing (Mine/Convert), State Persistence, Live Terminal Feed, and PWA Installation.
 */

import { mineSingleBlab } from './src/miner.js';
import { processBlabConversion, ConversionRetryQueue } from './src/converter.js';

// Application State
const state = {
  minedBlabs: [],
  convertedCount: 0,
  totalSatYield: 0,
  isMining: false,
  miningIntervalId: null,
  autoConvert: true,
  activeTab: 'mine'
};

const retryQueue = new ConversionRetryQueue();
let deferredPrompt = null;

// Load stored state if available
function loadPersistedState() {
  try {
    const saved = localStorage.getItem('bitminer_store');
    if (saved) {
      const parsed = JSON.parse(saved);
      state.minedBlabs = parsed.minedBlabs || [];
      state.convertedCount = parsed.convertedCount || 0;
      state.totalSatYield = parsed.totalSatYield || 0;
    }
  } catch (err) {
    console.warn('Unable to load stored state', err);
  }
}

function persistState() {
  try {
    localStorage.setItem(
      'bitminer_store',
      JSON.stringify({
        minedBlabs: state.minedBlabs.slice(-100),
        convertedCount: state.convertedCount,
        totalSatYield: state.totalSatYield
      })
    );
  } catch (err) {
    console.warn('Unable to persist state', err);
  }
}

// Terminal Feed Logger
function logTerminal(message, type = 'info') {
  const terminal = document.getElementById('terminal-feed');
  if (!terminal) return;

  const now = new Date();
  const timeStr = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');

  const line = document.createElement('div');
  line.className = `terminal-line ${type}`;

  const timeSpan = document.createElement('span');
  timeSpan.className = 'timestamp';
  timeSpan.textContent = `[${timeStr}]`;

  const textSpan = document.createElement('span');
  textSpan.textContent = message;

  line.appendChild(timeSpan);
  line.appendChild(textSpan);
  terminal.appendChild(line);

  // Auto scroll to bottom
  terminal.scrollTop = terminal.scrollHeight;

  // Limit lines to 150 for performance
  while (terminal.childNodes.length > 150) {
    terminal.removeChild(terminal.firstChild);
  }
}

// UI Metrics Update
function updateMetricsUI() {
  const totalEl = document.getElementById('stat-total-blabs');
  const convertedEl = document.getElementById('stat-converted-blabs');
  const yieldEl = document.getElementById('stat-yield');
  const badgePending = document.getElementById('badge-pending-blabs');
  const queueBadge = document.getElementById('terminal-queue-badge');
  const minedSummary = document.getElementById('mined-count-summary');

  const pendingCount = state.minedBlabs.filter(b => !b.converted).length;

  if (totalEl) totalEl.textContent = state.minedBlabs.length.toString();
  if (convertedEl) convertedEl.textContent = state.convertedCount.toString();
  if (yieldEl) yieldEl.textContent = (state.totalSatYield / 100000000).toFixed(8);
  if (badgePending) badgePending.textContent = pendingCount.toString();
  if (queueBadge) queueBadge.textContent = `Retry Queue: ${retryQueue.count()}`;
  if (minedSummary) minedSummary.textContent = `${state.minedBlabs.length} items in registry (${pendingCount} pending)`;
}

// Render Mined Table
function renderMinedTable() {
  const tbody = document.getElementById('mined-items-tbody');
  if (!tbody) return;

  if (state.minedBlabs.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-state-cell">No blabs mined yet. Click \'Start Mining\' above.</td></tr>';
    return;
  }

  const recent = state.minedBlabs.slice(-15).reverse();
  tbody.innerHTML = recent.map((item, idx) => {
    const statusHtml = item.converted
      ? '<span class="status-badge converted">Converted</span>'
      : '<span class="status-badge pending">Pending</span>';

    const time = new Date(item.timestamp).toLocaleTimeString();
    return `<tr>
      <td>${recent.length - idx}</td>
      <td>${time}</td>
      <td title="${item.rawEmail}">${item.emailB64.substring(0, 16)}...</td>
      <td title="Full [blab]: ${item.blab}">${item.blab.substring(0, 22)}...</td>
      <td>${statusHtml}</td>
    </tr>`;
  }).join('');
}

// Conversion Handler
function handleConversionForBlab(blabItem) {
  const emailInput = document.getElementById('miner-identity-email-input');
  const amountInput = document.getElementById('app-user-selected-amount-input');

  // Core variables as strictly required
  const blab = blabItem.blab;
  const miner_identity_email = emailInput ? emailInput.value.trim() : 'operator@bitminer.net';
  const app_user_selected_amount = amountInput ? parseFloat(amountInput.value) || 100 : 100;

  try {
    const result = processBlabConversion(blab, miner_identity_email, app_user_selected_amount);
    blabItem.converted = true;
    blabItem.conversionReceipt = result.settlementHash;

    state.convertedCount += 1;
    state.totalSatYield += result.satoshiYield;

    logTerminal(result.logMessage, 'success');
    persistState();
    updateMetricsUI();
    renderMinedTable();
    return true;
  } catch (error) {
    logTerminal(`[CONVERSION ERROR] blab (${blab.substring(0, 10)}...): ${error.message}`, 'error');
    retryQueue.enqueue(blabItem, miner_identity_email, app_user_selected_amount, error.message);
    updateMetricsUI();
    return false;
  }
}

// Convert All Pending Blabs
function convertAllPending() {
  const pending = state.minedBlabs.filter(b => !b.converted);
  if (pending.length === 0) {
    logTerminal('No pending [blab] items to convert.', 'warning');
    return;
  }

  logTerminal(`Starting batch conversion for ${pending.length} blabs...`, 'highlight');
  let convertedCount = 0;
  pending.forEach(item => {
    if (handleConversionForBlab(item)) {
      convertedCount++;
    }
  });
  logTerminal(`Batch conversion finished: ${convertedCount}/${pending.length} successfully processed.`, 'highlight');
}

// Process Retry Queue
function processRetryQueue() {
  const items = retryQueue.dequeueAll();
  if (items.length === 0) {
    logTerminal('Retry queue is empty.', 'info');
    updateMetricsUI();
    return;
  }

  logTerminal(`Retrying ${items.length} queued conversions...`, 'warning');
  items.forEach(queued => {
    const { blabItem, miner_identity_email, app_user_selected_amount } = queued;
    const blab = blabItem.blab;
    try {
      const result = processBlabConversion(blab, miner_identity_email, app_user_selected_amount);
      blabItem.converted = true;
      blabItem.conversionReceipt = result.settlementHash;
      state.convertedCount += 1;
      state.totalSatYield += result.satoshiYield;
      logTerminal(`[RETRY SUCCESS] blab: ${blab.substring(0, 10)}... converted for ${miner_identity_email}`, 'success');
    } catch (err) {
      logTerminal(`[RETRY FAILED] blab: ${blab.substring(0, 10)}...: ${err.message}`, 'error');
      retryQueue.enqueue(blabItem, miner_identity_email, app_user_selected_amount, err.message);
    }
  });

  persistState();
  updateMetricsUI();
  renderMinedTable();
}

// Mining Interval Loop
function stepMine() {
  const newBlab = mineSingleBlab();
  state.minedBlabs.push(newBlab);

  // Update telemetry displays
  const dispActiveEmail = document.getElementById('disp-active-email');
  const dispEmailB64 = document.getElementById('disp-email-b64');
  const dispKeyB64 = document.getElementById('disp-key-b64');
  const dispCompoundBlab = document.getElementById('disp-compound-blab');

  if (dispActiveEmail) dispActiveEmail.textContent = newBlab.rawEmail;
  if (dispEmailB64) dispEmailB64.textContent = newBlab.emailB64;
  if (dispKeyB64) dispKeyB64.textContent = newBlab.keyB64;
  if (dispCompoundBlab) dispCompoundBlab.textContent = newBlab.blab;

  logTerminal(`[MINED] ID: ${newBlab.id} | EmailB64: ${newBlab.emailB64.substring(0, 10)}... | [blab]: ${newBlab.blab.substring(0, 16)}...`, 'info');

  // Auto convert if checked
  if (state.autoConvert) {
    handleConversionForBlab(newBlab);
  } else {
    updateMetricsUI();
    renderMinedTable();
    persistState();
  }
}

function toggleMining() {
  const btn = document.getElementById('btn-toggle-mine');
  const btnText = document.getElementById('btn-mine-text');
  const btnIcon = document.getElementById('btn-mine-icon');

  if (!state.isMining) {
    state.isMining = true;
    if (btn) btn.classList.add('mining-active');
    if (btnText) btnText.textContent = 'Stop Mining';
    if (btnIcon) btnIcon.textContent = '⏹';

    logTerminal('=== CRYPTOGRAPHIC MINING STARTED ===', 'highlight');
    stepMine(); // immediate first step
    state.miningIntervalId = setInterval(stepMine, 2200);
  } else {
    state.isMining = false;
    if (state.miningIntervalId) {
      clearInterval(state.miningIntervalId);
      state.miningIntervalId = null;
    }
    if (btn) btn.classList.remove('mining-active');
    if (btnText) btnText.textContent = 'Start Mining';
    if (btnIcon) btnIcon.textContent = '▶';

    logTerminal('=== CRYPTOGRAPHIC MINING STOPPED ===', 'warning');
  }
}

// Tab Switching
function switchTab(targetTab) {
  state.activeTab = targetTab;
  const tabs = document.querySelectorAll('.nav-tab');
  const views = document.querySelectorAll('.tab-view');

  tabs.forEach(tab => {
    if (tab.dataset.tab === targetTab) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  });

  views.forEach(view => {
    if (view.id === `view-${targetTab}`) {
      view.classList.add('active');
    } else {
      view.classList.remove('active');
    }
  });
}

// Export JSON
function exportJsonData() {
  const jsonStr = JSON.stringify(state.minedBlabs, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bitminer_data_${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  logTerminal(`Exported ${state.minedBlabs.length} blabs to JSON file.`, 'info');
}

// Setup Events
function setupEventListeners() {
  document.getElementById('tab-mine')?.addEventListener('click', () => switchTab('mine'));
  document.getElementById('tab-convert')?.addEventListener('click', () => switchTab('convert'));

  document.getElementById('btn-toggle-mine')?.addEventListener('click', toggleMining);
  document.getElementById('btn-convert-all')?.addEventListener('click', convertAllPending);
  document.getElementById('btn-retry-failed')?.addEventListener('click', processRetryQueue);
  document.getElementById('btn-export-json')?.addEventListener('click', exportJsonData);

  document.getElementById('btn-clear-mined')?.addEventListener('click', () => {
    state.minedBlabs = [];
    persistState();
    updateMetricsUI();
    renderMinedTable();
    logTerminal('Mined blabs cache cleared.', 'warning');
  });

  document.getElementById('btn-clear-terminal')?.addEventListener('click', () => {
    const terminal = document.getElementById('terminal-feed');
    if (terminal) terminal.innerHTML = '';
  });

  const autoConvertCheck = document.getElementById('auto-convert-checkbox');
  if (autoConvertCheck) {
    autoConvertCheck.addEventListener('change', (e) => {
      state.autoConvert = e.target.checked;
      logTerminal(`Auto-convert mode: ${state.autoConvert ? 'ENABLED' : 'DISABLED'}`, 'info');
    });
  }

  // PWA Install Prompt handling
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    const pwaBtn = document.getElementById('btn-pwa-install');
    if (pwaBtn) {
      pwaBtn.classList.remove('hidden');
      pwaBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          logTerminal('PWA installation accepted by user.', 'success');
        }
        deferredPrompt = null;
        pwaBtn.classList.add('hidden');
      });
    }
  });

  // Service Worker Registration
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('/sw.js').catch(err => {
      console.info('Service Worker registration skipped or unavailable in dev:', err);
    });
  }
}

// App Initialization
document.addEventListener('DOMContentLoaded', () => {
  loadPersistedState();
  setupEventListeners();
  updateMetricsUI();
  renderMinedTable();
  logTerminal('BitMiner Terminal V2.4 online. Ready for mining and base64 conversion.', 'highlight');
});
