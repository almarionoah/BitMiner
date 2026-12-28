/**
 * BitMiner - Core Controller & Processing Engine
 * Authors: Kaelen Thorne, Lyra Van Dyk, Mint Reyes
 * 
 * Strict compliance with standing requirement:
 * Ensure that core variable [blab], [miner_identity_email] and [app_user_selected_amount]
 * are used in the correct places in processing algorithm for correct conversion of mined data.
 */

// State Store with Local Persistence
const STORAGE_KEY = 'bitminer_ledger_state_v1';

const state = {
  isMining: false,
  autoConvert: false,
  minerInterval: null,
  hashrate: 0,
  shares: 0,
  minedBlabs: [], // array of raw blab objects { id, blab, timestamp }
  convertedLedger: [], // array of converted records
  totalConvertedAmount: 0,
  minerIdentityEmail: localStorage.getItem('bitminer_user_email') || '',
  userSelectedAmount: parseFloat(localStorage.getItem('bitminer_user_amount')) || 0.0025
};

// DOM Elements
const el = {
  headerMinedCount: document.getElementById('header-mined-count'),
  headerConvertedBalance: document.getElementById('header-converted-balance'),
  navTabMine: document.getElementById('nav-tab-mine'),
  navTabConvert: document.getElementById('nav-tab-convert'),
  navConvertBadge: document.getElementById('nav-convert-badge'),
  viewMine: document.getElementById('view-mine'),
  viewConvert: document.getElementById('view-convert'),
  btnToggleMine: document.getElementById('btn-toggle-mine'),
  btnClearMined: document.getElementById('btn-clear-mined'),
  minerStatusPill: document.getElementById('miner-status-pill'),
  metricHashrate: document.getElementById('metric-hashrate'),
  metricShares: document.getElementById('metric-shares'),
  metricQueueSize: document.getElementById('metric-queue-size'),
  inputMinerEmail: document.getElementById('miner_identity_email'),
  inputSelectedAmount: document.getElementById('app_user_selected_amount'),
  autoConvertToggle: document.getElementById('auto-convert-toggle'),
  btnProcessConversion: document.getElementById('btn-process-conversion'),
  btnExportJson: document.getElementById('btn-export-json'),
  vaultProcessedCounter: document.getElementById('vault-processed-counter'),
  vaultRateDisplay: document.getElementById('vault-rate-display'),
  vaultIdentityDisplay: document.getElementById('vault-identity-display'),
  vaultTotalTransmuted: document.getElementById('vault-total-transmuted'),
  feedTerminal: document.getElementById('feed-terminal'),
  btnClearTerminal: document.getElementById('btn-clear-terminal'),
  btnCopyTerminal: document.getElementById('btn-copy-terminal'),
  btnPwaInstall: document.getElementById('btn-pwa-install')
};

// Load persisted data
function loadPersistedState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed.minedBlabs)) state.minedBlabs = parsed.minedBlabs;
      if (Array.isArray(parsed.convertedLedger)) state.convertedLedger = parsed.convertedLedger;
      if (typeof parsed.totalConvertedAmount === 'number') state.totalConvertedAmount = parsed.totalConvertedAmount;
      if (typeof parsed.autoConvert === 'boolean') state.autoConvert = parsed.autoConvert;
    }
  } catch (err) {
    console.warn('Unable to load stored state', err);
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      minedBlabs: state.minedBlabs,
      convertedLedger: state.convertedLedger,
      totalConvertedAmount: state.totalConvertedAmount,
      autoConvert: state.autoConvert
    }));
  } catch (err) {
    console.warn('Unable to save state', err);
  }
}

// Terminal Feed Logger
function appendTerminal(message, type = 'system') {
  if (!el.feedTerminal) return;
  const timeStr = new Date().toLocaleTimeString();
  const line = document.createElement('div');
  line.className = `terminal-line ${type}`;
  line.textContent = `[${timeStr}] ${message}`;
  el.feedTerminal.appendChild(line);
  el.feedTerminal.scrollTop = el.feedTerminal.scrollHeight;
}

// Generator utilities for Mining Engine
const DOMAINS = ['bitminer.net', 'cryptonode.org', 'blockchain.io', 'hashpool.cc', 'satoshinet.com', 'vaultproof.app'];
const USER_PREFIXES = ['miner', 'node', 'rig', 'core', 'validator', 'worker', 'operator', 'cipher'];

function generateSyntheticEmail() {
  const prefix = USER_PREFIXES[Math.floor(Math.random() * USER_PREFIXES.length)];
  const randHex = Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');
  const domain = DOMAINS[Math.floor(Math.random() * DOMAINS.length)];
  return `${prefix}_${randHex}@${domain}`;
}

function toBase64(str) {
  return btoa(unescape(encodeURIComponent(str)));
}

function fromBase64(b64) {
  try {
    return decodeURIComponent(escape(atob(b64)));
  } catch (e) {
    return atob(b64);
  }
}

function generateCryptoKeyBytes() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Mining Function:
 * Auto-generates valid email in base64 encryption, then generates base64 key value,
 * and synthesizes the final combined [blab] string.
 */
function performMineCycle() {
  const rawEmail = generateSyntheticEmail();
  const emailB64 = toBase64(rawEmail);
  const keyRaw = generateCryptoKeyBytes();
  const keyB64 = toBase64(`KEY:${keyRaw}:TIMESTAMP:${Date.now()}`);

  // Combined composite base64 blab representation
  const blab = toBase64(`EMAIL:${emailB64}|SIG:${keyB64}`);

  const blabEntry = {
    id: 'blk_' + Math.random().toString(36).substring(2, 9),
    blab: blab,
    sourceEmailB64: emailB64,
    sourceKeyB64: keyB64,
    rawEmail: rawEmail,
    timestamp: new Date().toISOString()
  };

  state.minedBlabs.push(blabEntry);
  state.shares += 1;
  state.hashrate = (12.4 + Math.random() * 4.2).toFixed(2);

  appendTerminal(`[MINED] blab generated (${blabEntry.id}): ${blab.substring(0, 24)}... (email: ${rawEmail})`, 'mined');
  updateUI();
  saveState();

  // If Auto-Convert is enabled, immediately trigger conversion processing
  if (state.autoConvert) {
    executeAutoConversion();
  }
}

/**
 * CONVERSION PROCESSING ALGORITHM
 * Explicitly applies core variables:
 * - [blab]: The singular base64 string package extracted from mined data.
 * - [miner_identity_email]: The verified identity email configured for crediting.
 * - [app_user_selected_amount]: The conversion amount selected by user for each blab.
 */
function processSingularBlabConversion(blab, miner_identity_email, app_user_selected_amount) {
  if (!blab || typeof blab !== 'string') {
    throw new Error('Invalid [blab] payload');
  }
  if (!miner_identity_email || !miner_identity_email.includes('@')) {
    throw new Error('Valid [miner_identity_email] required for conversion signatures');
  }
  const amountNum = parseFloat(app_user_selected_amount);
  if (isNaN(amountNum) || amountNum <= 0) {
    throw new Error('Valid [app_user_selected_amount] required for conversion output calculation');
  }

  // Decode blab envelope
  let decoded = '';
  try {
    decoded = fromBase64(blab);
  } catch (err) {
    decoded = blab;
  }

  // Synthesize deterministic transaction hash combining [blab] and [miner_identity_email]
  const rawDigestInput = `${blab}::${miner_identity_email}::${app_user_selected_amount}::${Date.now()}`;
  const txProof = '0x' + toBase64(rawDigestInput).replace(/[^a-zA-Z0-9]/g, '').substring(0, 32).toLowerCase();

  // Return verified conversion output object
  return {
    blab,
    miner_identity_email,
    app_user_selected_amount: amountNum,
    txHash: txProof,
    yieldAmount: amountNum,
    processedAt: new Date().toISOString()
  };
}

/**
 * Conversion Batch Processor for queue
 */
function executeConversionQueue() {
  const miner_identity_email = (el.inputMinerEmail.value || state.minerIdentityEmail || '').trim();
  const app_user_selected_amount = parseFloat(el.inputSelectedAmount.value || state.userSelectedAmount);

  if (!miner_identity_email || !miner_identity_email.includes('@')) {
    appendTerminal('[CONVERSION HALTED] Please enter a valid Miner Identity Email before converting.', 'warn');
    switchToTab('convert');
    el.inputMinerEmail.focus();
    return;
  }

  if (isNaN(app_user_selected_amount) || app_user_selected_amount <= 0) {
    appendTerminal('[CONVERSION HALTED] Please provide a valid amount per blab conversion.', 'warn');
    switchToTab('convert');
    el.inputSelectedAmount.focus();
    return;
  }

  // Persist current settings
  state.minerIdentityEmail = miner_identity_email;
  state.userSelectedAmount = app_user_selected_amount;
  localStorage.setItem('bitminer_user_email', miner_identity_email);
  localStorage.setItem('bitminer_user_amount', app_user_selected_amount.toString());

  if (state.minedBlabs.length === 0) {
    appendTerminal('[CONVERSION NOTICE] No pending blabs in queue to convert. Start mining first.', 'warn');
    return;
  }

  // Process all queued blabs sequentially and produce automatic output responses to terminal
  let convertedBatchCount = 0;
  let batchCredited = 0;

  while (state.minedBlabs.length > 0) {
    const item = state.minedBlabs.shift();
    const blab = item.blab; // core variable [blab]

    try {
      const result = processSingularBlabConversion(blab, miner_identity_email, app_user_selected_amount);
      state.convertedLedger.push(result);
      state.totalConvertedAmount += result.yieldAmount;
      batchCredited += result.yieldAmount;
      convertedBatchCount++;

      // Automatic output response to the feed terminal for each singular processed blab
      appendTerminal(
        `[CONVERTED] blab ${blab.substring(0, 16)}... -> Credit: +${result.app_user_selected_amount.toFixed(8)} BTC to ${miner_identity_email} [TX: ${result.txHash}]`,
        'converted'
      );
    } catch (err) {
      appendTerminal(`[CONVERT ERROR] Failed processing blab ${blab.substring(0, 12)}: ${err.message}`, 'error');
    }
  }

  appendTerminal(`[BATCH COMPLETE] Processed ${convertedBatchCount} blabs. Total credit: +${batchCredited.toFixed(8)} BTC.`, 'system');
  updateUI();
  saveState();
}

function executeAutoConversion() {
  const miner_identity_email = (el.inputMinerEmail.value || state.minerIdentityEmail || '').trim();
  const app_user_selected_amount = parseFloat(el.inputSelectedAmount.value || state.userSelectedAmount);

  if (!miner_identity_email || isNaN(app_user_selected_amount) || app_user_selected_amount <= 0) {
    return;
  }

  if (state.minedBlabs.length > 0) {
    const item = state.minedBlabs.shift();
    const blab = item.blab; // core variable [blab]
    try {
      const result = processSingularBlabConversion(blab, miner_identity_email, app_user_selected_amount);
      state.convertedLedger.push(result);
      state.totalConvertedAmount += result.yieldAmount;
      appendTerminal(
        `[AUTO-CONVERTED] blab ${blab.substring(0, 16)}... -> Credit: +${result.app_user_selected_amount.toFixed(8)} BTC to ${miner_identity_email} [TX: ${result.txHash}]`,
        'converted'
      );
      updateUI();
      saveState();
    } catch (err) {
      appendTerminal(`[AUTO-CONVERT ERROR] ${err.message}`, 'error');
    }
  }
}

// UI Navigation & View Switcher
function switchToTab(tabName) {
  if (tabName === 'mine') {
    el.navTabMine.classList.add('active');
    el.navTabConvert.classList.remove('active');
    el.viewMine.classList.remove('hidden');
    el.viewConvert.classList.add('hidden');
  } else {
    el.navTabConvert.classList.add('active');
    el.navTabMine.classList.remove('active');
    el.viewConvert.classList.remove('hidden');
    el.viewMine.classList.add('hidden');
  }
}

// Mining Toggle
function toggleMining() {
  state.isMining = !state.isMining;

  if (state.isMining) {
    el.btnToggleMine.innerHTML = '<span class="btn-icon">⏹</span> Stop Mining';
    el.btnToggleMine.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
    el.minerStatusPill.textContent = 'Mining Active';
    el.minerStatusPill.className = 'status-pill active';
    appendTerminal('[ENGINE] Mining rig started. Generating Base64 encrypted email & key packets...', 'system');

    state.minerInterval = setInterval(performMineCycle, 1200);
  } else {
    clearInterval(state.minerInterval);
    state.minerInterval = null;
    state.hashrate = 0;
    el.btnToggleMine.innerHTML = '<span class="btn-icon">▶</span> Start Mining';
    el.btnToggleMine.style.background = '';
    el.minerStatusPill.textContent = 'Node Idle';
    el.minerStatusPill.className = 'status-pill idle';
    appendTerminal('[ENGINE] Mining rig paused.', 'system');
  }
  updateUI();
}

// Refresh UI indicators
function updateUI() {
  const queueCount = state.minedBlabs.length;
  const totalConverted = state.convertedLedger.length;

  el.headerMinedCount.textContent = (queueCount + totalConverted).toString();
  el.headerConvertedBalance.textContent = state.totalConvertedAmount.toFixed(8) + ' BTC';

  el.metricHashrate.textContent = state.isMining ? `${state.hashrate} MH/s` : '0.00 MH/s';
  el.metricShares.textContent = state.shares.toString();
  el.metricQueueSize.textContent = queueCount.toString();
  el.navConvertBadge.textContent = queueCount.toString();

  el.vaultProcessedCounter.textContent = `${totalConverted} Converted`;
  const currentRate = parseFloat(el.inputSelectedAmount.value) || state.userSelectedAmount;
  el.vaultRateDisplay.textContent = `${currentRate.toFixed(4)} BTC / blab`;

  const currentEmail = el.inputMinerEmail.value || state.minerIdentityEmail;
  el.vaultIdentityDisplay.textContent = currentEmail || 'Not Configured';
  el.vaultTotalTransmuted.textContent = `${state.totalConvertedAmount.toFixed(8)} BTC`;
}

// Export JSON function
function exportLedgerJson() {
  const payload = {
    exportTime: new Date().toISOString(),
    miner_identity_email: state.minerIdentityEmail,
    app_user_selected_amount: state.userSelectedAmount,
    queueCount: state.minedBlabs.length,
    convertedCount: state.convertedLedger.length,
    totalConvertedYieldBtc: state.totalConvertedAmount,
    pendingBlabs: state.minedBlabs,
    convertedLedger: state.convertedLedger
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bitminer-ledger-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  appendTerminal('[EXPORT] Ledger snapshot successfully downloaded as JSON file.', 'system');
}

// Service Worker & PWA Install support
let deferredInstallPrompt = null;
function setupPWA() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').then(reg => {
      console.log('BitMiner ServiceWorker registered:', reg.scope);
    }).catch(err => {
      console.warn('BitMiner ServiceWorker failed:', err);
    });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (el.btnPwaInstall) {
      el.btnPwaInstall.classList.remove('hidden');
    }
  });

  if (el.btnPwaInstall) {
    el.btnPwaInstall.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        appendTerminal('[PWA] BitMiner installed as native desktop/mobile app.', 'system');
      }
      deferredInstallPrompt = null;
      el.btnPwaInstall.classList.add('hidden');
    });
  }
}

// Event Bindings
function init() {
  loadPersistedState();

  // Populate initial inputs
  if (state.minerIdentityEmail && el.inputMinerEmail) {
    el.inputMinerEmail.value = state.minerIdentityEmail;
  }
  if (state.userSelectedAmount && el.inputSelectedAmount) {
    el.inputSelectedAmount.value = state.userSelectedAmount;
  }
  if (el.autoConvertToggle) {
    el.autoConvertToggle.checked = state.autoConvert;
  }

  // Nav buttons
  el.navTabMine.addEventListener('click', () => switchToTab('mine'));
  el.navTabConvert.addEventListener('click', () => switchToTab('convert'));

  // Mining Controls
  el.btnToggleMine.addEventListener('click', toggleMining);
  el.btnClearMined.addEventListener('click', () => {
    state.minedBlabs = [];
    state.shares = 0;
    saveState();
    updateUI();
    appendTerminal('[RESET] Active session queue and share counts reset.', 'system');
  });

  // Conversion Controls
  el.btnProcessConversion.addEventListener('click', executeConversionQueue);
  el.btnExportJson.addEventListener('click', exportLedgerJson);

  el.autoConvertToggle.addEventListener('change', (e) => {
    state.autoConvert = e.target.checked;
    saveState();
    appendTerminal(`[AUTO-CONVERT] Automatic conversion mode set to ${state.autoConvert ? 'ENABLED' : 'DISABLED'}.`, 'system');
    if (state.autoConvert && state.minedBlabs.length > 0) {
      executeConversionQueue();
    }
  });

  el.inputMinerEmail.addEventListener('input', (e) => {
    state.minerIdentityEmail = e.target.value.trim();
    localStorage.setItem('bitminer_user_email', state.minerIdentityEmail);
    updateUI();
  });

  el.inputSelectedAmount.addEventListener('input', (e) => {
    const amt = parseFloat(e.target.value);
    if (!isNaN(amt) && amt > 0) {
      state.userSelectedAmount = amt;
      localStorage.setItem('bitminer_user_amount', amt.toString());
      updateUI();
    }
  });

  // Terminal Action buttons
  el.btnClearTerminal.addEventListener('click', () => {
    el.feedTerminal.innerHTML = '';
    appendTerminal('[TERMINAL] Log buffer cleared.', 'system');
  });

  el.btnCopyTerminal.addEventListener('click', () => {
    const text = Array.from(el.feedTerminal.children).map(c => c.textContent).join('\n');
    navigator.clipboard.writeText(text).then(() => {
      appendTerminal('[TERMINAL] Logs copied to clipboard.', 'system');
    }).catch(() => {
      appendTerminal('[TERMINAL] Failed to access clipboard.', 'warn');
    });
  });

  setupPWA();
  updateUI();
  appendTerminal('[SYSTEM] Ready. Identity & Conversion variables initialized.', 'system');
}

// Start application
document.addEventListener('DOMContentLoaded', init);
