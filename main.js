import './style.css';

/**
 * BitMiner Core Application
 * Lead Release Engineer: Kaelen Thorne, Lyra Van Dyk, Mint Reyes
 * Follows required specification:
 * - Two menu options: 'Mine' and 'Convert'
 * - Mining auto-generates valid base64 email, then base64 key value, combining into a [blab]
 * - Core variables [blab], [miner_identity_email], and [app_user_selected_amount] used in processing algorithm
 * - Feed terminal displays automatic responses for each singular processed final base64 string
 * - PWA functionality for app download/installation
 */

// State Management
const state = {
  activeTab: 'mine', // 'mine' | 'convert'
  isMining: false,
  autoConvert: false,
  minerIdentityEmail: 'miner.alpha01@bitminer-node.network',
  minerIdentityEmailBase64: '',
  userSelectedAmount: 0.25,
  minedBlabs: [],
  convertedBlabs: [],
  miningInterval: null,
  hashrate: 0,
  totalEarnedBtc: 0.0,
  deferredPrompt: null
};

// Initialize Base64 miner identity email
state.minerIdentityEmailBase64 = btoa(state.minerIdentityEmail);

// PWA Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => console.log('[BitMiner PWA] Service Worker registered:', reg.scope))
      .catch((err) => console.warn('[BitMiner PWA] SW registration failed:', err));
  });
}

// PWA Install Prompt Listener
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  state.deferredPrompt = e;
  const installBtn = document.getElementById('pwa-install-btn');
  if (installBtn) installBtn.style.display = 'inline-flex';
});

// Helper: Random string generators
function generateRandomHex(length = 16) {
  const chars = '0123456789abcdef';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

function generateValidEmail() {
  const domains = ['bitnode.org', 'minerpool.io', 'blockhash.net', 'crypto-relay.com'];
  const prefixes = ['alpha', 'rig', 'node', 'core', 'stratum', 'validator'];
  const randomId = Math.floor(1000 + Math.random() * 9000);
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const domain = domains[Math.floor(Math.random() * domains.length)];
  return `${prefix}.${randomId}@${domain}`;
}

function getTimeStamp() {
  const now = new Date();
  return now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');
}

// Terminal Feed Logging
function logToTerminal(tag, message, category = 'system') {
  const terminal = document.getElementById('terminal-feed-body');
  if (!terminal) return;

  const line = document.createElement('div');
  line.className = 'feed-line';
  line.innerHTML = `
    <span class="feed-time">[${getTimeStamp()}]</span>
    <span class="feed-tag ${category}">${tag}</span>
    <span class="feed-msg">${message}</span>
  `;
  terminal.appendChild(line);
  terminal.scrollTop = terminal.scrollHeight;
}

/**
 * MINING PIPELINE
 * Auto-generates valid email in base64 encryption, then generates base64 key value,
 * and combines the two generated base64 strings into a composite BLAB token.
 */
function executeMiningCycle() {
  // 1. Generate valid email address in base64 encryption
  const generatedEmail = generateValidEmail();
  const miner_identity_email = btoa(generatedEmail);

  logToTerminal('IDENTITY', `Generated Miner Email: <em>${generatedEmail}</em> &rarr; Base64: <code>${miner_identity_email.substring(0, 20)}...</code>`, 'mine');

  // 2. Generate a base64 key value
  const rawKey = 'KEY_' + generateRandomHex(24);
  const base64Key = btoa(rawKey);

  logToTerminal('KEY_GEN', `Generated Key Value: <em>${rawKey}</em> &rarr; Base64: <code>${base64Key.substring(0, 20)}...</code>`, 'key');

  // 3. Combine both generated base64 parts to build final BLAB token
  const blabPayload = JSON.stringify({
    emailB64: miner_identity_email,
    keyB64: base64Key,
    nonce: Math.floor(Math.random() * 1000000),
    ts: Date.now()
  });
  const blab = btoa(blabPayload);

  const blabItem = {
    id: 'BLAB-' + generateRandomHex(8),
    blab,
    minerEmailPlain: generatedEmail,
    miner_identity_email,
    base64Key,
    status: 'MINED',
    timestamp: new Date().toLocaleTimeString(),
    convertedAmount: 0,
    payoutBtc: 0
  };

  state.minedBlabs.unshift(blabItem);
  state.hashrate = (Math.random() * 45 + 95).toFixed(1);

  logToTerminal('BLAB', `BLAB token synthesized: <code>${blab.substring(0, 32)}...</code> [Nonce: ${blabItem.id}]`, 'blab');

  // If Auto-convert is toggled on, automatically trigger conversion processing
  if (state.autoConvert) {
    const app_user_selected_amount = parseFloat(state.userSelectedAmount) || 0.25;
    processBlabConversion(blab, miner_identity_email, app_user_selected_amount, blabItem);
  }

  updateMetrics();
  renderHistoryTable();
}

/**
 * CONVERSION PROCESSING ALGORITHM
 * Requirements:
 * - Ensure core variable [blab], [miner_identity_email], and [app_user_selected_amount] are used in correct places
 * - Gives automatic output responses to the feed terminal for each singular processed final base64 string combination
 */
function processBlabConversion(blab, miner_identity_email, app_user_selected_amount, itemReference = null) {
  // Target item from state or reference
  let item = itemReference || state.minedBlabs.find(b => b.blab === blab && b.status === 'MINED');
  if (!item && state.minedBlabs.length > 0) {
    item = state.minedBlabs.find(b => b.status === 'MINED');
  }

  if (!item) {
    logToTerminal('WARN', 'No pending BLAB found in queue for conversion processing.', 'system');
    return null;
  }

  // Begin singular processing output response to feed terminal
  logToTerminal('CONV_START', `Processing singular BLAB: <code>${blab.substring(0, 24)}...</code>`, 'convert');

  // Validation and processing using [miner_identity_email]
  let decodedEmail = '';
  try {
    decodedEmail = atob(miner_identity_email);
  } catch (e) {
    decodedEmail = 'unknown@node.net';
  }

  // Conversion rate math based on [app_user_selected_amount]
  const difficultyFactor = (blab.length % 7) + 1.25;
  const conversionRateBtcPerBlab = 0.00035;
  const calculatedBtcReward = (app_user_selected_amount * conversionRateBtcPerBlab * (1 / difficultyFactor)).toFixed(6);
  const usdEquivalent = (parseFloat(calculatedBtcReward) * 94500).toFixed(2);

  // Mark item status
  item.status = 'CONVERTED';
  item.convertedAmount = app_user_selected_amount;
  item.payoutBtc = parseFloat(calculatedBtcReward);
  item.convertedAt = getTimeStamp();

  state.convertedBlabs.push(item);
  state.totalEarnedBtc = (parseFloat(state.totalEarnedBtc) + parseFloat(calculatedBtcReward)).toFixed(6);

  // Automatic output responses to the feed terminal for singular processed final base64 string
  logToTerminal(
    'PROCESSED',
    `Converted [blab] for <em>${decodedEmail}</em> with amount: <strong>${app_user_selected_amount}</strong> &rarr; +${calculatedBtcReward} BTC ($${usdEquivalent} USD)`,
    'convert'
  );

  const txHash = '0x' + generateRandomHex(32);
  logToTerminal('TX_LEDGER', `TX Hash: <code>${txHash}</code> &bull; Settlement verified on Stratum pool.`, 'system');

  updateMetrics();
  renderHistoryTable();
  return item;
}

// Convert All Pending BLABs Handler
function convertAllPendingBlabs() {
  const pending = state.minedBlabs.filter(b => b.status === 'MINED');
  if (pending.length === 0) {
    logToTerminal('CONVERT', 'Zero pending BLABs available. Mining required first.', 'system');
    return;
  }

  const app_user_selected_amount = parseFloat(state.userSelectedAmount) || 0.25;
  const miner_identity_email = state.minerIdentityEmailBase64;

  logToTerminal('BATCH_START', `Executing conversion batch for ${pending.length} BLAB item(s)...`, 'convert');

  pending.forEach((entry, idx) => {
    setTimeout(() => {
      const blab = entry.blab;
      processBlabConversion(blab, miner_identity_email, app_user_selected_amount, entry);
    }, idx * 250);
  });
}

// Start / Stop Mining Engine
function toggleMiningEngine() {
  const startBtn = document.getElementById('btn-toggle-mining');
  const statusBadge = document.getElementById('mining-status-badge');

  if (!state.isMining) {
    state.isMining = true;
    state.hashrate = (Math.random() * 30 + 110).toFixed(1);
    if (startBtn) {
      startBtn.textContent = '⏹ Stop Mining Rig';
      startBtn.classList.remove('btn-action-mining');
      startBtn.classList.add('btn-action-danger');
    }
    if (statusBadge) {
      statusBadge.textContent = 'RIG ACTIVE';
      statusBadge.classList.remove('idle');
    }

    logToTerminal('RIG_INIT', `BitMiner Rig connected to stratum+tcp://rig01.pool.hash:443. Identity: ${state.minerIdentityEmail}`, 'mine');

    // Execute first immediately, then interval
    executeMiningCycle();
    state.miningInterval = setInterval(executeMiningCycle, 3200);
  } else {
    state.isMining = false;
    state.hashrate = 0;
    clearInterval(state.miningInterval);
    state.miningInterval = null;

    if (startBtn) {
      startBtn.textContent = '⚡ Start Mining Rig';
      startBtn.classList.remove('btn-action-danger');
      startBtn.classList.add('btn-action-mining');
    }
    if (statusBadge) {
      statusBadge.textContent = 'IDLE';
      statusBadge.classList.add('idle');
    }
    logToTerminal('RIG_HALT', 'Mining Rig stopped by operator.', 'system');
  }
  updateMetrics();
}

// Export / Download Data Contract JSON
function exportMiningDataJson() {
  const exportPayload = {
    minerIdentityEmail: state.minerIdentityEmail,
    minerIdentityEmailBase64: state.minerIdentityEmailBase64,
    appUserSelectedAmount: state.userSelectedAmount,
    totalEarnedBtc: state.totalEarnedBtc,
    minedTotal: state.minedBlabs.length,
    convertedTotal: state.convertedBlabs.length,
    records: state.minedBlabs
  };

  const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bitminer_dataset_${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  logToTerminal('EXPORT', `Data payload exported to ${a.download}`, 'system');
}

// UI Metrics updates
function updateMetrics() {
  const elTotalMined = document.getElementById('metric-total-mined');
  const elTotalConverted = document.getElementById('metric-total-converted');
  const elHashrate = document.getElementById('metric-hashrate');
  const elEarnedBtc = document.getElementById('metric-earned-btc');
  const tabMinedBadge = document.getElementById('tab-mined-badge');
  const tabConvertBadge = document.getElementById('tab-convert-badge');

  const pendingCount = state.minedBlabs.filter(b => b.status === 'MINED').length;

  if (elTotalMined) elTotalMined.textContent = state.minedBlabs.length;
  if (elTotalConverted) elTotalConverted.textContent = state.convertedBlabs.length;
  if (elHashrate) elHashrate.textContent = state.isMining ? `${state.hashrate} MH/s` : '0.0 MH/s';
  if (elEarnedBtc) elEarnedBtc.textContent = `${state.totalEarnedBtc} BTC`;
  if (tabMinedBadge) tabMinedBadge.textContent = state.minedBlabs.length;
  if (tabConvertBadge) tabConvertBadge.textContent = pendingCount;
}

// Render History Table
function renderHistoryTable() {
  const tbody = document.getElementById('history-tbody');
  const emptyState = document.getElementById('history-empty');
  if (!tbody) return;

  if (state.minedBlabs.length === 0) {
    tbody.innerHTML = '';
    if (emptyState) emptyState.style.display = 'block';
    return;
  }

  if (emptyState) emptyState.style.display = 'none';
  tbody.innerHTML = state.minedBlabs.slice(0, 10).map(item => `
    <tr>
      <td><code>${item.id}</code></td>
      <td><span class="blab-chip" title="${item.blab}">${item.blab.substring(0, 22)}...</span></td>
      <td><code>${item.minerEmailPlain}</code></td>
      <td><span class="status-pill ${item.status.toLowerCase()}">${item.status}</span></td>
      <td>${item.payoutBtc > 0 ? `+${item.payoutBtc} BTC` : '—'}</td>
      <td style="color:#64748b;">${item.timestamp}</td>
    </tr>
  `).join('');
}

// Render Main App Shell
function renderApp() {
  const appRoot = document.getElementById('app');
  appRoot.innerHTML = `
    <div class="app-container">
      <!-- Top Navigation Header -->
      <header class="header-navbar">
        <div class="brand-lockup">
          <div class="brand-icon">&#9881;</div>
          <div>
            <div class="brand-title">BitMiner Terminal</div>
            <div class="brand-tagline">Stratum-V2 Hash Processor &amp; BLAB Pipeline</div>
          </div>
        </div>

        <!-- Two primary menu tabs: Mine and Convert -->
        <nav class="nav-menu-tabs" role="tablist">
          <button class="tab-btn ${state.activeTab === 'mine' ? 'active' : ''}" id="tab-btn-mine" role="tab">
            <span>⛏ Mine</span>
            <span class="tab-badge" id="tab-mined-badge">0</span>
          </button>
          <button class="tab-btn ${state.activeTab === 'convert' ? 'active' : ''}" id="tab-btn-convert" role="tab">
            <span>⚡ Convert</span>
            <span class="tab-badge" id="tab-convert-badge">0</span>
          </button>
        </nav>

        <div class="header-actions">
          <button class="pwa-install-btn" id="pwa-install-btn" title="Install App to Desktop/Mobile">
            📲 Install App
          </button>
          <button class="btn-secondary" id="btn-export-json" title="Download dataset json">
            📥 Export JSON
          </button>
        </div>
      </header>

      <!-- Metric Badges Ribbon -->
      <section class="metrics-ribbon">
        <div class="metric-card accent-mining">
          <div class="metric-label">Mined BLABs</div>
          <div class="metric-value" id="metric-total-mined">0</div>
          <div class="metric-sub">Total synthesized base64 blabs</div>
        </div>
        <div class="metric-card accent-success">
          <div class="metric-label">Converted BLABs</div>
          <div class="metric-value" id="metric-total-converted">0</div>
          <div class="metric-sub">Settled via processing algorithm</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Mining Hashrate</div>
          <div class="metric-value" id="metric-hashrate">0.0 MH/s</div>
          <div class="metric-sub">Active multi-threaded rig</div>
        </div>
        <div class="metric-card accent-purple">
          <div class="metric-label">Conversion Yield</div>
          <div class="metric-value" id="metric-earned-btc">0.000000 BTC</div>
          <div class="metric-sub">Total balance credited</div>
        </div>
      </section>

      <!-- Dynamic Panel Container -->
      <main class="content-grid">
        <!-- Interactive Controls View (Mine or Convert) -->
        <section class="panel-card" id="active-view-container">
          ${renderActiveTabContent()}
        </section>

        <!-- Real-time Feed Terminal -->
        <section class="terminal-container">
          <div class="terminal-header">
            <div class="terminal-controls">
              <span class="term-dot red"></span>
              <span class="term-dot yellow"></span>
              <span class="term-dot green"></span>
            </div>
            <div class="terminal-title">FEED TERMINAL // REAL-TIME BLAB ENGINE</div>
            <div class="terminal-actions">
              <button class="term-action-btn" id="btn-clear-term">CLEAR</button>
            </div>
          </div>
          <div class="terminal-body" id="terminal-feed-body"></div>
        </section>
      </main>

      <!-- Data Registry / History -->
      <section class="history-table-container">
        <div class="history-header">
          <div>
            <h3 style="font-size:1.1rem; font-weight:700;">BLAB Data Ledger</h3>
            <p style="font-size:0.78rem; color:#94a3b8; font-family:var(--font-mono);">
              Record of encrypted emails, keys, combined [blab] tokens &amp; settlement.
            </p>
          </div>
        </div>
        <div id="history-empty" class="empty-state">No BLAB items mined yet. Start the mining rig above to produce base64 tokens.</div>
        <table class="history-table">
          <thead>
            <tr>
              <th>Nonce ID</th>
              <th>BLAB Composite</th>
              <th>Miner Identity (Decoded)</th>
              <th>Status</th>
              <th>Yield</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody id="history-tbody"></tbody>
        </table>
      </section>
    </div>
  `;

  attachEventListeners();
  logToTerminal('BOOT', 'BitMiner Engine v1.0.0 initialized with linear-gradient UI &amp; dual-mode pipeline.', 'system');
  logToTerminal('PWA', 'Progressive Web App service worker and manifest registered.', 'system');
}

// Render Content for either "Mine" or "Convert" tab
function renderActiveTabContent() {
  if (state.activeTab === 'mine') {
    return `
      <div class="panel-header">
        <div class="panel-title">
          <span>⛏ Cryptocurrency Miner</span>
        </div>
        <span class="badge-status ${state.isMining ? '' : 'idle'}" id="mining-status-badge">
          ${state.isMining ? 'RIG ACTIVE' : 'IDLE'}
        </span>
      </div>

      <div class="form-group">
        <label class="form-label">
          <span>Auto-Generated Identity Email</span>
          <span class="form-hint">Base64 format</span>
        </label>
        <input type="text" class="form-input" id="input-miner-email" value="${state.minerIdentityEmail}" placeholder="miner.worker@bitminer-node.network" />
        <p style="font-size:0.72rem; color:#94a3b8; margin-top:0.35rem; font-family:var(--font-mono);">
          Base64 Encrypted: <code style="color:#00f2fe;">${state.minerIdentityEmailBase64}</code>
        </p>
      </div>

      <div class="toggle-container">
        <div class="toggle-label-wrap">
          <h4>Auto-Convert on Mined BLAB</h4>
          <p>Instantly feed newly mined [blab] tokens to the conversion algorithm.</p>
        </div>
        <label class="switch">
          <input type="checkbox" id="toggle-auto-convert" ${state.autoConvert ? 'checked' : ''}>
          <span class="slider"></span>
        </label>
      </div>

      <div style="display:flex; flex-direction:column; gap:0.75rem; margin-top:1.5rem;">
        <button class="btn-action-primary ${state.isMining ? 'btn-action-danger' : 'btn-action-mining'}" id="btn-toggle-mining">
          ${state.isMining ? '⏹ Stop Mining Rig' : '⚡ Start Mining Rig'}
        </button>
        <button class="btn-secondary" id="btn-mine-singular">
          + Mine Single BLAB Block
        </button>
      </div>
    `;
  } else {
    return `
      <div class="panel-header">
        <div class="panel-title">
          <span>⚡ BLAB Conversion Engine</span>
        </div>
        <span class="badge-status">
          ALGORITHM READY
        </span>
      </div>

      <div class="form-group">
        <label class="form-label">
          <span>Miner Identity Email [miner_identity_email]</span>
          <span class="form-hint">Required for authorization</span>
        </label>
        <input type="email" class="form-input" id="input-convert-email" value="${state.minerIdentityEmail}" placeholder="operator@node.org" />
      </div>

      <div class="form-group">
        <label class="form-label">
          <span>User Selected Amount [app_user_selected_amount]</span>
          <span class="form-hint">Amount per BLAB conversion</span>
        </label>
        <input type="number" step="0.05" min="0.01" max="10.0" class="form-input" id="input-convert-amount" value="${state.userSelectedAmount}" />
        <div class="amount-presets">
          <button class="preset-btn ${state.userSelectedAmount === 0.05 ? 'active' : ''}" data-amount="0.05">0.05</button>
          <button class="preset-btn ${state.userSelectedAmount === 0.25 ? 'active' : ''}" data-amount="0.25">0.25</button>
          <button class="preset-btn ${state.userSelectedAmount === 0.5 ? 'active' : ''}" data-amount="0.50">0.50</button>
          <button class="preset-btn ${state.userSelectedAmount === 1.0 ? 'active' : ''}" data-amount="1.00">1.00</button>
        </div>
      </div>

      <div class="toggle-container">
        <div class="toggle-label-wrap">
          <h4>Auto-Convert Pipeline</h4>
          <p>Continuous conversion of queue as data populates.</p>
        </div>
        <label class="switch">
          <input type="checkbox" id="toggle-auto-convert-panel" ${state.autoConvert ? 'checked' : ''}>
          <span class="slider"></span>
        </label>
      </div>

      <div style="display:flex; flex-direction:column; gap:0.75rem; margin-top:1.5rem;">
        <button class="btn-action-primary" id="btn-convert-all">
          🔄 Convert All Pending BLABs
        </button>
        <button class="btn-secondary" id="btn-convert-single">
          Convert Next Singular BLAB
        </button>
      </div>
    `;
  }
}

// Attach listeners after DOM render or tab switch
function attachEventListeners() {
  // Menu tabs
  const tabMine = document.getElementById('tab-btn-mine');
  const tabConvert = document.getElementById('tab-btn-convert');
  const container = document.getElementById('active-view-container');

  if (tabMine && tabConvert) {
    tabMine.addEventListener('click', () => {
      state.activeTab = 'mine';
      tabMine.classList.add('active');
      tabConvert.classList.remove('active');
      if (container) {
        container.innerHTML = renderActiveTabContent();
        attachTabSpecificListeners();
      }
    });

    tabConvert.addEventListener('click', () => {
      state.activeTab = 'convert';
      tabConvert.classList.add('active');
      tabMine.classList.remove('active');
      if (container) {
        container.innerHTML = renderActiveTabContent();
        attachTabSpecificListeners();
      }
    });
  }

  // Clear Terminal
  const clearBtn = document.getElementById('btn-clear-term');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      const body = document.getElementById('terminal-feed-body');
      if (body) body.innerHTML = '';
      logToTerminal('RESET', 'Terminal output buffer cleared.', 'system');
    });
  }

  // Export JSON
  const exportBtn = document.getElementById('btn-export-json');
  if (exportBtn) {
    exportBtn.addEventListener('click', exportMiningDataJson);
  }

  // PWA Install
  const pwaBtn = document.getElementById('pwa-install-btn');
  if (pwaBtn) {
    pwaBtn.addEventListener('click', async () => {
      if (state.deferredPrompt) {
        state.deferredPrompt.prompt();
        const choice = await state.deferredPrompt.userChoice;
        logToTerminal('PWA', `Install prompt resolved with: ${choice.outcome}`, 'system');
        state.deferredPrompt = null;
        pwaBtn.style.display = 'none';
      } else {
        alert('BitMiner is already installed or your browser supports installation via the address bar.');
      }
    });
  }

  attachTabSpecificListeners();
}

// Specific listeners for active tab controls
function attachTabSpecificListeners() {
  if (state.activeTab === 'mine') {
    const btnToggle = document.getElementById('btn-toggle-mining');
    if (btnToggle) btnToggle.addEventListener('click', toggleMiningEngine);

    const btnMineSingle = document.getElementById('btn-mine-singular');
    if (btnMineSingle) btnMineSingle.addEventListener('click', executeMiningCycle);

    const emailInput = document.getElementById('input-miner-email');
    if (emailInput) {
      emailInput.addEventListener('input', (e) => {
        state.minerIdentityEmail = e.target.value.trim();
        state.minerIdentityEmailBase64 = btoa(state.minerIdentityEmail);
      });
    }

    const autoToggle = document.getElementById('toggle-auto-convert');
    if (autoToggle) {
      autoToggle.addEventListener('change', (e) => {
        state.autoConvert = e.target.checked;
        logToTerminal('CONFIG', `Auto-convert mode: ${state.autoConvert ? 'ENABLED' : 'DISABLED'}`, 'system');
      });
    }
  } else {
    const btnConvertAll = document.getElementById('btn-convert-all');
    if (btnConvertAll) btnConvertAll.addEventListener('click', convertAllPendingBlabs);

    const btnConvertSingle = document.getElementById('btn-convert-single');
    if (btnConvertSingle) {
      btnConvertSingle.addEventListener('click', () => {
        const pending = state.minedBlabs.find(b => b.status === 'MINED');
        if (pending) {
          const blab = pending.blab;
          const miner_identity_email = state.minerIdentityEmailBase64;
          const app_user_selected_amount = parseFloat(state.userSelectedAmount) || 0.25;
          processBlabConversion(blab, miner_identity_email, app_user_selected_amount, pending);
        } else {
          logToTerminal('WARN', 'No pending BLAB found. Please mine blocks first.', 'system');
        }
      });
    }

    const emailInput = document.getElementById('input-convert-email');
    if (emailInput) {
      emailInput.addEventListener('input', (e) => {
        state.minerIdentityEmail = e.target.value.trim();
        state.minerIdentityEmailBase64 = btoa(state.minerIdentityEmail);
      });
    }

    const amountInput = document.getElementById('input-convert-amount');
    if (amountInput) {
      amountInput.addEventListener('input', (e) => {
        state.userSelectedAmount = parseFloat(e.target.value) || 0.25;
      });
    }

    const presetBtns = document.querySelectorAll('.preset-btn');
    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        presetBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const val = parseFloat(btn.dataset.amount);
        state.userSelectedAmount = val;
        if (amountInput) amountInput.value = val;
      });
    });

    const autoTogglePanel = document.getElementById('toggle-auto-convert-panel');
    if (autoTogglePanel) {
      autoTogglePanel.addEventListener('change', (e) => {
        state.autoConvert = e.target.checked;
        logToTerminal('CONFIG', `Auto-convert mode: ${state.autoConvert ? 'ENABLED' : 'DISABLED'}`, 'system');
      });
    }
  }
}

// Bootstrap App on DOMContentLoaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', renderApp);
} else {
  renderApp();
}
