/**
 * BitMiner Application Engine
 * Core variables specified by engineering requirements:
 * - [blab]: Combined base64 payload from encrypted email & generated key
 * - [miner_identity_email]: Conversion identity email
 * - [app_user_selected_amount]: User-selected unit multiplier for conversion
 */

class BitMinerEngine {
  constructor() {
    // Application State
    this.state = {
      isMining: false,
      mineSpeed: 1200,
      autoConvert: false,
      minedBlabs: [],       // Ledger of all generated blabs
      unconvertedQueue: [], // Queue of blabs pending conversion
      convertedBlabs: [],   // Processed conversion records
      totalCryptoYield: 0.00000000,
      activeTab: 'mine'
    };

    this.mineTimer = null;
    this.terminalLineCount = 0;

    // Cache DOM Elements
    this.dom = {
      tabMine: document.getElementById('tab-mine'),
      tabConvert: document.getElementById('tab-convert'),
      viewMine: document.getElementById('view-mine'),
      viewConvert: document.getElementById('view-convert'),
      metricMinedBlabs: document.getElementById('metric-mined-blabs'),
      metricUnconverted: document.getElementById('metric-unconverted-blabs'),
      metricConverted: document.getElementById('metric-total-converted'),
      metricCryptoYield: document.getElementById('metric-crypto-yield'),
      miningBadge: document.getElementById('mining-badge'),
      btnToggleMine: document.getElementById('btn-toggle-mine'),
      btnSingleMine: document.getElementById('btn-single-mine'),
      mineSpeedInput: document.getElementById('mine-speed'),
      mineSpeedLabel: document.getElementById('mine-speed-label'),
      previewPlainEmail: document.getElementById('preview-plain-email'),
      previewB64Email: document.getElementById('preview-b64-email'),
      previewB64Key: document.getElementById('preview-b64-key'),
      previewBlab: document.getElementById('preview-blab'),
      minerIdentityEmailInput: document.getElementById('miner_identity_email'),
      appUserSelectedAmountInput: document.getElementById('app_user_selected_amount'),
      autoConvertToggle: document.getElementById('auto-convert-toggle'),
      lblQueueCount: document.getElementById('lbl-queue-count'),
      btnProcessConvert: document.getElementById('btn-process-convert'),
      btnConvertAll: document.getElementById('btn-convert-all'),
      btnExportJson: document.getElementById('btn-export-json'),
      feedTerminal: document.getElementById('feed-terminal'),
      btnClearTerminal: document.getElementById('btn-clear-terminal'),
      terminalLineCount: document.getElementById('terminal-line-count'),
      btnPwaInstall: document.getElementById('btn-pwa-install')
    };

    this.bindEvents();
    this.initPWA();
  }

  bindEvents() {
    // Navigation Tab Switching
    this.dom.tabMine.addEventListener('click', () => this.switchTab('mine'));
    this.dom.tabConvert.addEventListener('click', () => this.switchTab('convert'));

    // Mining Controls
    this.dom.btnToggleMine.addEventListener('click', () => this.toggleMining());
    this.dom.btnSingleMine.addEventListener('click', () => this.mineSingleBlab());
    this.dom.mineSpeedInput.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      this.state.mineSpeed = val;
      this.dom.mineSpeedLabel.textContent = (val / 1000).toFixed(1) + 's';
      if (this.state.isMining) {
        this.restartMiningInterval();
      }
    });

    // Conversion Controls
    this.dom.autoConvertToggle.addEventListener('change', (e) => {
      this.state.autoConvert = e.target.checked;
      this.logToTerminal(
        'info',
        `Auto-conversion mode: ${this.state.autoConvert ? 'ENABLED (real-time stream)' : 'DISABLED'}`
      );
      if (this.state.autoConvert && this.state.unconvertedQueue.length > 0) {
        this.processBatchConversion();
      }
    });

    this.dom.btnProcessConvert.addEventListener('click', () => this.processSingleConversion());
    this.dom.btnConvertAll.addEventListener('click', () => this.processBatchConversion());
    this.dom.btnExportJson.addEventListener('click', () => this.exportLedgerJSON());

    // Terminal Clear
    this.dom.btnClearTerminal.addEventListener('click', () => {
      this.dom.feedTerminal.innerHTML = '';
      this.terminalLineCount = 0;
      this.updateTerminalCount();
    });
  }

  switchTab(tabKey) {
    this.state.activeTab = tabKey;
    if (tabKey === 'mine') {
      this.dom.tabMine.classList.add('active');
      this.dom.tabMine.setAttribute('aria-selected', 'true');
      this.dom.tabConvert.classList.remove('active');
      this.dom.tabConvert.setAttribute('aria-selected', 'false');
      this.dom.viewMine.classList.add('active');
      this.dom.viewMine.removeAttribute('hidden');
      this.dom.viewConvert.classList.remove('active');
      this.dom.viewConvert.setAttribute('hidden', 'true');
    } else {
      this.dom.tabConvert.classList.add('active');
      this.dom.tabConvert.setAttribute('aria-selected', 'true');
      this.dom.tabMine.classList.remove('active');
      this.dom.tabMine.setAttribute('aria-selected', 'false');
      this.dom.viewConvert.classList.add('active');
      this.dom.viewConvert.removeAttribute('hidden');
      this.dom.viewMine.classList.remove('active');
      this.dom.viewMine.setAttribute('hidden', 'true');
    }
  }

  // Utility: Base64 UTF-8 safe encoder
  toBase64(str) {
    return btoa(unescape(encodeURIComponent(str)));
  }

  // Random Valid Email Generator
  generateRandomValidEmail() {
    const usernames = [
      'miner.node', 'sat.collector', 'vault.seeker', 'hash.runner',
      'cypher.rig', 'crypto.agent', 'quantum.core', 'delta.worker',
      'block.smith', 'matrix.stratum'
    ];
    const domains = [
      'cryptomine.org', 'bitminer.net', 'stratum-hash.io',
      'node-pool.network', 'cybervault.app', 'blockchain-ops.com'
    ];
    const randUser = usernames[Math.floor(Math.random() * usernames.length)];
    const randDomain = domains[Math.floor(Math.random() * domains.length)];
    const randSalt = Math.floor(1000 + Math.random() * 9000);
    return `${randUser}${randSalt}@${randDomain}`;
  }

  // Random Base64 Key Generator
  generateBase64Key() {
    const randomBytes = new Uint8Array(16);
    crypto.getRandomValues(randomBytes);
    let binary = '';
    for (let i = 0; i < randomBytes.byteLength; i++) {
      binary += String.fromCharCode(randomBytes[i]);
    }
    return btoa(binary);
  }

  /**
   * MINING LOGIC
   * Auto-generates valid email in base64, then base64 key, combining into [blab]
   */
  mineSingleBlab() {
    const plainEmail = this.generateRandomValidEmail();
    const encryptedEmailBase64 = this.toBase64(plainEmail);
    const base64KeyValue = this.generateBase64Key();

    // Combined base64 blab entity
    const blab = `${encryptedEmailBase64}.${base64KeyValue}`;

    const blabRecord = {
      id: 'BLAB-' + Date.now().toString(36).toUpperCase(),
      timestamp: new Date().toISOString(),
      plainEmail,
      encryptedEmailBase64,
      base64KeyValue,
      blab,
      converted: false
    };

    this.state.minedBlabs.push(blabRecord);
    this.state.unconvertedQueue.push(blabRecord);

    // Update preview displays
    this.dom.previewPlainEmail.textContent = plainEmail;
    this.dom.previewB64Email.textContent = encryptedEmailBase64;
    this.dom.previewB64Key.textContent = base64KeyValue;
    this.dom.previewBlab.textContent = blab;

    this.logToTerminal('mine', `Mined [blab]: ${blabRecord.id} -> ${blab}`);
    this.updateMetrics();

    // Auto-convert if enabled
    if (this.state.autoConvert) {
      this.processSingleConversion(blabRecord);
    }

    return blabRecord;
  }

  toggleMining() {
    if (this.state.isMining) {
      this.stopMining();
    } else {
      this.startMining();
    }
  }

  startMining() {
    this.state.isMining = true;
    this.dom.miningBadge.textContent = 'Mining Active';
    this.dom.miningBadge.className = 'badge badge-active';
    this.dom.btnToggleMine.innerHTML = '<span class="btn-icon">&#9632;</span> Stop Auto-Mining';
    this.dom.btnToggleMine.classList.add('btn-glow');
    this.logToTerminal('info', `Mining engine started at ${this.state.mineSpeed}ms interval.`);

    this.mineTimer = setInterval(() => {
      this.mineSingleBlab();
    }, this.state.mineSpeed);
  }

  stopMining() {
    this.state.isMining = false;
    if (this.mineTimer) {
      clearInterval(this.mineTimer);
      this.mineTimer = null;
    }
    this.dom.miningBadge.textContent = 'Engine Idle';
    this.dom.miningBadge.className = 'badge badge-idle';
    this.dom.btnToggleMine.innerHTML = '<span class="btn-icon">&#9654;</span> Start Auto-Mining';
    this.logToTerminal('info', 'Mining engine paused.');
  }

  restartMiningInterval() {
    if (this.mineTimer) {
      clearInterval(this.mineTimer);
    }
    this.mineTimer = setInterval(() => {
      this.mineSingleBlab();
    }, this.state.mineSpeed);
  }

  /**
   * CONVERSION PROCESSING ALGORITHM
   * Uses required core variables:
   * - [blab]
   * - [miner_identity_email]
   * - [app_user_selected_amount]
   */
  processConversionAlgorithm(blab, miner_identity_email, app_user_selected_amount) {
    if (!blab || !miner_identity_email || !app_user_selected_amount) {
      throw new Error('Missing required conversion parameters [blab], [miner_identity_email], or [app_user_selected_amount]');
    }

    // Clean and verify amount
    const parsedAmount = Math.max(1, parseFloat(app_user_selected_amount) || 1);

    // Cryptographic token computation derived from the [blab] combined with [miner_identity_email]
    // and weighted by [app_user_selected_amount]
    const tokenSeed = `${blab}::${miner_identity_email}::${parsedAmount}`;
    const encodedSeed = this.toBase64(tokenSeed);

    // Deterministic hash check simulation for reward calculation
    let checksum = 0;
    for (let i = 0; i < encodedSeed.length; i++) {
      checksum = (checksum + encodedSeed.charCodeAt(i) * (i + 1)) % 100000;
    }

    // Yield in simulated Bitcoin/BitMiner Units
    // Base value scaled by parsedAmount
    const earnedSats = (checksum / 100000000) * (parsedAmount / 10);
    const finalSats = parseFloat(earnedSats.toFixed(8));

    return {
      processedBlab: blab,
      minerIdentity: miner_identity_email,
      selectedAmount: parsedAmount,
      conversionHash: '0x' + encodedSeed.slice(0, 16).toLowerCase(),
      rewardYieldBTC: finalSats,
      processedAt: new Date().toISOString()
    };
  }

  processSingleConversion(targetBlab = null) {
    const miner_identity_email = this.dom.minerIdentityEmailInput.value.trim();
    const app_user_selected_amount = parseFloat(this.dom.appUserSelectedAmountInput.value) || 1;

    if (!miner_identity_email) {
      this.logToTerminal('warn', 'Conversion aborted: Miner Identity Email [miner_identity_email] is required.');
      return;
    }

    let blabRecord = targetBlab;
    if (!blabRecord) {
      if (this.state.unconvertedQueue.length === 0) {
        this.logToTerminal('warn', 'Conversion queue empty. Mine new [blab] units first.');
        return;
      }
      blabRecord = this.state.unconvertedQueue.shift();
    } else {
      // If target passed from stream, remove it from queue
      const qIdx = this.state.unconvertedQueue.indexOf(blabRecord);
      if (qIdx > -1) {
        this.state.unconvertedQueue.splice(qIdx, 1);
      }
    }

    const blab = blabRecord.blab;

    try {
      // Invoke algorithm strictly with required parameters
      const conversionResult = this.processConversionAlgorithm(blab, miner_identity_email, app_user_selected_amount);

      blabRecord.converted = true;
      blabRecord.conversionDetails = conversionResult;
      this.state.convertedBlabs.push(blabRecord);
      this.state.totalCryptoYield += conversionResult.rewardYieldBTC;

      // Output to Feed Terminal
      this.logToTerminal(
        'convert',
        `Converted [blab]: ${blabRecord.id} | Email: ${miner_identity_email} | Amount: ${app_user_selected_amount} | Hash: ${conversionResult.conversionHash} -> +${conversionResult.rewardYieldBTC.toFixed(8)} BTC`
      );
    } catch (err) {
      this.logToTerminal('warn', `Conversion failed for [blab]: ${err.message}`);
      this.state.unconvertedQueue.unshift(blabRecord);
    }

    this.updateMetrics();
  }

  processBatchConversion() {
    if (this.state.unconvertedQueue.length === 0) {
      this.logToTerminal('info', 'No pending blabs in queue to convert.');
      return;
    }

    const initialCount = this.state.unconvertedQueue.length;
    let processedCount = 0;

    while (this.state.unconvertedQueue.length > 0) {
      this.processSingleConversion();
      processedCount++;
    }

    this.logToTerminal('success', `Batch conversion complete: Successfully converted ${processedCount} of ${initialCount} blab(s).`);
    this.updateMetrics();
  }

  exportLedgerJSON() {
    const exportData = {
      exportedAt: new Date().toISOString(),
      minerIdentityEmail: this.dom.minerIdentityEmailInput.value.trim(),
      userSelectedAmount: this.dom.appUserSelectedAmountInput.value,
      totalMined: this.state.minedBlabs.length,
      totalConverted: this.state.convertedBlabs.length,
      totalYieldBTC: this.state.totalCryptoYield.toFixed(8),
      blabLedger: this.state.minedBlabs
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(exportData, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute('href', dataStr);
    dlAnchor.setAttribute('download', `bitminer-ledger-${Date.now()}.json`);
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();

    this.logToTerminal('info', `Exported ledger JSON with ${this.state.minedBlabs.length} records.`);
  }

  updateMetrics() {
    this.dom.metricMinedBlabs.textContent = this.state.minedBlabs.length;
    this.dom.metricUnconverted.textContent = this.state.unconvertedQueue.length;
    this.dom.metricConverted.textContent = this.state.convertedBlabs.length;
    this.dom.metricCryptoYield.textContent = this.state.totalCryptoYield.toFixed(8) + ' BTC';
    this.dom.lblQueueCount.textContent = this.state.unconvertedQueue.length;
  }

  logToTerminal(type, message) {
    const entry = document.createElement('div');
    entry.className = `terminal-log-entry ${type}`;

    const timestamp = document.createElement('span');
    timestamp.className = 'log-timestamp';
    const now = new Date();
    timestamp.textContent = `[${now.toTimeString().slice(0, 8)}]`;

    const msg = document.createElement('span');
    msg.className = 'log-msg';
    msg.textContent = message;

    entry.appendChild(timestamp);
    entry.appendChild(msg);
    this.dom.feedTerminal.appendChild(entry);

    // Auto scroll
    this.dom.feedTerminal.scrollTop = this.dom.feedTerminal.scrollHeight;
    this.terminalLineCount++;
    this.updateTerminalCount();
  }

  updateTerminalCount() {
    this.dom.terminalLineCount.textContent = `${this.terminalLineCount} entries`;
  }

  // Progressive Web App (PWA) Initialization
  initPWA() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('PWA ServiceWorker registration failed:', err);
      });
    }

    let deferredPrompt;
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      this.dom.btnPwaInstall.removeAttribute('hidden');

      this.dom.btnPwaInstall.addEventListener('click', () => {
        this.dom.btnPwaInstall.setAttribute('hidden', 'true');
        if (deferredPrompt) {
          deferredPrompt.prompt();
          deferredPrompt = null;
        }
      });
    });
  }
}

// Initialize on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  window.bitMinerApp = new BitMinerEngine();
  console.log('BitMiner application initialized with core blab algorithm');
});