import './src/style.css';
import {
  mineBlabUnit,
  processBlabConversion,
  BitMinerStorage,
  encodeBase64
} from './src/miner.js';

// Application State
let activeTab = 'mine'; // 'mine' | 'convert'
let isMining = false;
let miningTimer = null;
let autoConvert = false;
let minerIdentityEmail = 'operator.prime@bitminer.io';
let userSelectedAmount = 5.0;

let state = BitMinerStorage.load();

// Terminal Feed Log Array
const feedLogs = [
  { time: getFormattedTime(), type: 'info', msg: 'BitMiner System Initialized. Engine ready.' },
  { time: getFormattedTime(), type: 'info', msg: 'Ready to Mine base64 encrypted email & key blabs.' }
];

function getFormattedTime() {
  const d = new Date();
  return d.toTimeString().split(' ')[0] + '.' + d.getMilliseconds().toString().padStart(3, '0');
}

function logToTerminal(type, msg) {
  feedLogs.unshift({ time: getFormattedTime(), type, msg });
  if (feedLogs.length > 80) feedLogs.pop();
  renderTerminalLines();
}

function renderTerminalLines() {
  const body = document.getElementById('terminal-feed-body');
  if (!body) return;
  body.innerHTML = feedLogs
    .map(
      (l) => `
    <div class="term-line">
      <span class="term-time">[${l.time}]</span>
      <span class="term-type ${l.type}">&lt;${l.type.toUpperCase()}&gt;</span>
      <span class="term-msg">${l.msg}</span>
    </div>`
    )
    .join('');
}

function renderApp() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="app-container">
      <!-- Top Header & Navigation -->
      <header class="header-banner">
        <div class="brand">
          <div class="brand-icon">⚡</div>
          <div>
            <div class="brand-title">BitMiner</div>
            <div class="brand-subtitle">Decentralized Blab Cryptominer & Converter</div>
          </div>
        </div>

        <nav class="menu-nav" aria-label="Navigation Menu">
          <button id="nav-mine-btn" class="nav-btn ${activeTab === 'mine' ? 'active' : ''}">
            ⛏️ Mine
          </button>
          <button id="nav-convert-btn" class="nav-btn ${activeTab === 'convert' ? 'active' : ''}">
            🔄 Convert
          </button>
        </nav>

        <button id="pwa-install-btn" class="pwa-badge-btn">📲 Install App</button>
      </header>

      <!-- Top Statistics Overview -->
      <section class="stats-row">
        <div class="stat-card">
          <div class="stat-label">Mined Blabs</div>
          <div class="stat-value" id="stat-mined-count">${state.blabs.length}</div>
          <div class="stat-sub">Base64 Encrypted Pairs</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Processed Conversions</div>
          <div class="stat-value" id="stat-converted-count">${state.conversions.length}</div>
          <div class="stat-sub">Auto & Manual Completed</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Total Converted Volume</div>
          <div class="stat-value" id="stat-volume">${state.stats.totalSats.toFixed(4)} BTC</div>
          <div class="stat-sub">Calculated via Blab Conversion</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Miner Status</div>
          <div class="stat-value" id="stat-status" style="color: ${isMining ? '#38ef7d' : '#8c9dc3'};">
            ${isMining ? 'ACTIVE MINING' : 'IDLE'}
          </div>
          <div class="stat-sub">Hashrate: ${isMining ? '84.6 MH/s' : '0.0 MH/s'}</div>
        </div>
      </section>

      <!-- Main 2-Column Grid -->
      <main class="main-grid">
        <!-- Left Pane: Controlled by Tab (Mine / Convert) -->
        <section class="card" id="interactive-panel">
          ${activeTab === 'mine' ? renderMineView() : renderConvertView()}
        </section>

        <!-- Right Pane: Real-time Terminal Feed -->
        <section class="terminal-container" aria-label="Feed Terminal">
          <div class="terminal-header">
            <div class="terminal-dots">
              <span class="terminal-dot dot-red"></span>
              <span class="terminal-dot dot-yellow"></span>
              <span class="terminal-dot dot-green"></span>
            </div>
            <div class="terminal-title">TERMINAL FEED // BITMINER_CORE_V1</div>
            <div class="terminal-actions">
              <button class="term-action-btn" id="clear-term-btn">Clear</button>
              <button class="term-action-btn" id="export-json-btn">Export JSON</button>
            </div>
          </div>
          <div class="terminal-body" id="terminal-feed-body"></div>
        </section>
      </main>
    </div>
  `;

  renderTerminalLines();
  bindEventListeners();
}

function renderMineView() {
  const pendingCount = state.blabs.filter((b) => b.status === 'pending').length;
  return `
    <div class="card-header">
      <div class="card-title">
        <span class="card-title-icon">⛏️</span>
        Mining Operation Engine
      </div>
      <span class="status-badge ${isMining ? 'status-converted' : 'status-pending'}">
        ${isMining ? 'Loop Running' : 'Standby'}
      </span>
    </div>

    <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.5;">
      When mining starts, the engine auto generates a valid email address in base64 encryption,
      generates a secure base64 cryptographic key, and combines them into a base64 <strong>blab</strong> string.
    </p>

    <div style="display: flex; gap: 12px;">
      <button id="toggle-mine-btn" class="btn ${isMining ? 'btn-danger' : 'btn-primary'}" style="flex: 1;">
        ${isMining ? '⏹️ Stop Mining' : '⚡ Start Auto-Mining'}
      </button>
      <button id="single-mine-btn" class="btn btn-secondary" ${isMining ? 'disabled' : ''}>
        + Mine Single Blab
      </button>
    </div>

    <div class="switch-row">
      <div>
        <div style="font-weight: 600; font-size: 0.9rem;">Live Auto-Convert</div>
        <div style="font-size: 0.75rem; color: var(--text-muted);">Immediately convert blabs upon mining</div>
      </div>
      <label class="toggle">
        <input type="checkbox" id="auto-convert-toggle" ${autoConvert ? 'checked' : ''}>
        <span class="toggle-slider"></span>
      </label>
    </div>

    <div style="margin-top: 10px;">
      <div style="font-size: 0.85rem; font-weight: 700; margin-bottom: 8px; display: flex; justify-content: space-between;">
        <span>Mined Blabs Queue</span>
        <span style="color: var(--text-cyan);">${pendingCount} Pending</span>
      </div>
      <div class="blab-queue">
        ${renderBlabQueueItems()}
      </div>
    </div>
  `;
}

function renderConvertView() {
  const pendingBlabs = state.blabs.filter((b) => b.status === 'pending');
  return `
    <div class="card-header">
      <div class="card-title">
        <span class="card-title-icon">🔄</span>
        Blab Conversion Processor
      </div>
      <span class="status-badge status-pending">
        ${pendingBlabs.length} Ready to Convert
      </span>
    </div>

    <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.5;">
      Convert generated base64 blabs into verified cryptocurrency units. Adjust your miner identity email and conversion amount below.
    </p>

    <div class="form-group">
      <label class="form-label" for="miner-identity-email-input">Miner Identity Email [miner_identity_email]</label>
      <input type="email" id="miner-identity-email-input" class="form-input" value="${minerIdentityEmail}" placeholder="your.email@miner.io" />
    </div>

    <div class="form-group">
      <label class="form-label" for="user-amount-input">Conversion Multiplier Amount [app_user_selected_amount]</label>
      <input type="number" id="user-amount-input" class="form-input" value="${userSelectedAmount}" step="0.5" min="0.1" max="1000" />
    </div>

    <div style="display: flex; gap: 12px;">
      <button id="process-all-convert-btn" class="btn btn-primary" style="flex: 1;" ${pendingBlabs.length === 0 ? 'disabled' : ''}>
        🚀 Process All (${pendingBlabs.length}) Blabs
      </button>
      <button id="process-one-convert-btn" class="btn btn-secondary" ${pendingBlabs.length === 0 ? 'disabled' : ''}>
        Convert Next 1
      </button>
    </div>

    <div style="margin-top: 10px;">
      <div style="font-size: 0.85rem; font-weight: 700; margin-bottom: 8px;">Recent Converted Transactions</div>
      <div class="blab-queue">
        ${renderConvertedQueueItems()}
      </div>
    </div>
  `;
}

function renderBlabQueueItems() {
  if (state.blabs.length === 0) {
    return `<div class="empty-state">No blabs mined yet. Press "Start Auto-Mining" or "Mine Single Blab" above.</div>`;
  }
  return state.blabs
    .slice(0, 15)
    .map(
      (item) => `
    <div class="blab-item">
      <div>
        <div class="blab-code" title="${item.blab}">${item.blab}</div>
        <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 2px;">
          Email: ${item.rawEmail}
        </div>
      </div>
      <span class="status-badge ${item.status === 'converted' ? 'status-converted' : 'status-pending'}">
        ${item.status}
      </span>
    </div>
  `
    )
    .join('');
}

function renderConvertedQueueItems() {
  if (state.conversions.length === 0) {
    return `<div class="empty-state">No conversions processed yet. Mine blabs then trigger conversion.</div>`;
  }
  return state.conversions
    .slice(0, 15)
    .map(
      (c) => `
    <div class="blab-item">
      <div>
        <div style="font-weight: 700; color: #38ef7d;">+${c.convertedUnits} BTC</div>
        <div class="blab-code" style="font-size: 0.72rem; color: var(--text-muted);">TX: ${c.txHash}</div>
      </div>
      <div style="text-align: right;">
        <div style="font-size: 0.75rem; color: var(--text-cyan);">${c.miner_identity_email}</div>
        <div style="font-size: 0.7rem; color: var(--text-muted);">Amt: ${c.app_user_selected_amount}</div>
      </div>
    </div>
  `
    )
    .join('');
}

function executeMiningStep() {
  const unit = mineBlabUnit();
  state.blabs.unshift(unit);
  state.stats.totalMined += 1;

  logToTerminal(
    'mine',
    `Mined Email: <span class="highlight">${unit.rawEmail}</span> (base64: ${unit.base64Email})`
  );
  logToTerminal(
    'key',
    `Generated Base64 Key: <span class="highlight">${unit.base64Key.slice(0, 20)}...</span>`
  );
  logToTerminal(
    'mine',
    `Created Blab: <span class="highlight">${unit.blab.slice(0, 28)}...</span>`
  );

  // Auto-conversion requirement if enabled
  if (autoConvert) {
    executeSingleConversion(unit.blab);
  } else {
    BitMinerStorage.save(state);
  }

  updateStatsUI();
  refreshQueueUI();
}

/**
 * Executes conversion ensuring explicit use of required core variables:
 * [blab], [miner_identity_email], and [app_user_selected_amount]
 */
function executeSingleConversion(targetBlab) {
  let blabItem = null;
  if (targetBlab) {
    blabItem = state.blabs.find((b) => b.blab === targetBlab && b.status === 'pending');
  } else {
    blabItem = state.blabs.find((b) => b.status === 'pending');
  }

  if (!blabItem) {
    logToTerminal('info', 'No pending blabs available for conversion.');
    return false;
  }

  // CORE VARIABLES AS REQUIRED BY SPECIFICATION
  const blab = blabItem.blab;
  const miner_identity_email = minerIdentityEmail.trim() || 'miner.identity@bitminer.io';
  const app_user_selected_amount = parseFloat(userSelectedAmount) || 1.0;

  try {
    const conversionResult = processBlabConversion(
      blab,
      miner_identity_email,
      app_user_selected_amount
    );

    blabItem.status = 'converted';
    state.conversions.unshift(conversionResult);
    state.stats.totalConverted += 1;
    state.stats.totalSats += conversionResult.convertedUnits;

    BitMinerStorage.save(state);

    // Feed terminal output for each singular processed blab
    logToTerminal(
      'convert',
      `SUCCESS: Processed blab [<span class="highlight">${blab.slice(0, 16)}...</span>] for identity [<span class="highlight">${miner_identity_email}</span>] at amount [${app_user_selected_amount}] => Credited: <span class="highlight">+${conversionResult.convertedUnits} BTC</span> (Tx: ${conversionResult.txHash})`
    );

    return true;
  } catch (err) {
    logToTerminal('error', `Conversion failed for blab: ${err.message}`);
    return false;
  }
}

function executeAllConversions() {
  const pending = state.blabs.filter((b) => b.status === 'pending');
  if (pending.length === 0) {
    logToTerminal('info', 'No pending blabs in queue to convert.');
    return;
  }

  logToTerminal('info', `Batch conversion initiated for ${pending.length} blabs...`);
  let successCount = 0;
  for (const item of pending) {
    const ok = executeSingleConversion(item.blab);
    if (ok) successCount++;
  }
  logToTerminal('convert', `Batch completed: ${successCount} blabs successfully converted.`);
  updateStatsUI();
  refreshQueueUI();
}

function updateStatsUI() {
  const minedCountEl = document.getElementById('stat-mined-count');
  const convertedCountEl = document.getElementById('stat-converted-count');
  const volumeEl = document.getElementById('stat-volume');
  const statusEl = document.getElementById('stat-status');

  if (minedCountEl) minedCountEl.textContent = state.blabs.length;
  if (convertedCountEl) convertedCountEl.textContent = state.conversions.length;
  if (volumeEl) volumeEl.textContent = state.stats.totalSats.toFixed(4) + ' BTC';
  if (statusEl) {
    statusEl.textContent = isMining ? 'ACTIVE MINING' : 'IDLE';
    statusEl.style.color = isMining ? '#38ef7d' : '#8c9dc3';
  }
}

function refreshQueueUI() {
  const panel = document.getElementById('interactive-panel');
  if (panel) {
    panel.innerHTML = activeTab === 'mine' ? renderMineView() : renderConvertView();
    bindInteractivePanelEvents();
  }
}

function bindEventListeners() {
  // Nav buttons
  const mineBtn = document.getElementById('nav-mine-btn');
  const convertBtn = document.getElementById('nav-convert-btn');
  const pwaBtn = document.getElementById('pwa-install-btn');
  const clearTermBtn = document.getElementById('clear-term-btn');
  const exportJsonBtn = document.getElementById('export-json-btn');

  mineBtn?.addEventListener('click', () => {
    activeTab = 'mine';
    renderApp();
  });

  convertBtn?.addEventListener('click', () => {
    activeTab = 'convert';
    renderApp();
  });

  clearTermBtn?.addEventListener('click', () => {
    feedLogs.length = 0;
    logToTerminal('info', 'Terminal feed cleared.');
  });

  exportJsonBtn?.addEventListener('click', () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute('href', dataStr);
    dlAnchor.setAttribute('download', `bitminer-data-${Date.now()}.json`);
    dlAnchor.click();
    logToTerminal('info', 'Exported miner data state to JSON file.');
  });

  pwaBtn?.addEventListener('click', () => {
    if (window.deferredPrompt) {
      window.deferredPrompt.prompt();
      window.deferredPrompt.userChoice.then((choiceResult) => {
        if (choiceResult.outcome === 'accepted') {
          logToTerminal('info', 'User accepted the PWA install prompt.');
        }
        window.deferredPrompt = null;
      });
    } else {
      logToTerminal('info', 'PWA installation: Ready. Use browser menu if prompt does not auto-display.');
    }
  });

  bindInteractivePanelEvents();
}

function bindInteractivePanelEvents() {
  if (activeTab === 'mine') {
    const toggleMineBtn = document.getElementById('toggle-mine-btn');
    const singleMineBtn = document.getElementById('single-mine-btn');
    const autoConvertToggle = document.getElementById('auto-convert-toggle');

    toggleMineBtn?.addEventListener('click', () => {
      isMining = !isMining;
      if (isMining) {
        logToTerminal('info', 'Autonomous mining loop initiated.');
        miningTimer = setInterval(executeMiningStep, 1800);
      } else {
        logToTerminal('info', 'Mining loop stopped.');
        clearInterval(miningTimer);
        miningTimer = null;
      }
      renderApp();
    });

    singleMineBtn?.addEventListener('click', () => {
      executeMiningStep();
    });

    autoConvertToggle?.addEventListener('change', (e) => {
      autoConvert = e.target.checked;
      logToTerminal(
        'info',
        `Auto-conversion ${autoConvert ? 'ENABLED' : 'DISABLED'}. Mined blabs will ${autoConvert ? 'instantly convert' : 'accumulate in queue'}.`
      );
    });
  } else if (activeTab === 'convert') {
    const emailInput = document.getElementById('miner-identity-email-input');
    const amountInput = document.getElementById('user-amount-input');
    const processAllBtn = document.getElementById('process-all-convert-btn');
    const processOneBtn = document.getElementById('process-one-convert-btn');

    emailInput?.addEventListener('input', (e) => {
      minerIdentityEmail = e.target.value;
    });

    amountInput?.addEventListener('input', (e) => {
      userSelectedAmount = parseFloat(e.target.value) || 1.0;
    });

    processAllBtn?.addEventListener('click', () => {
      executeAllConversions();
    });

    processOneBtn?.addEventListener('click', () => {
      const ok = executeSingleConversion();
      if (ok) {
        updateStatsUI();
        refreshQueueUI();
      }
    });
  }
}

// PWA Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.log('SW registration note:', err);
    });
  });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.deferredPrompt = e;
});

// Mount Application
renderApp();
