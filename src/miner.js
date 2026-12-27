/**
 * BitMiner Engine and Core Conversion Algorithm
 * Adheres strictly to core variables: [blab], [miner_identity_email], and [app_user_selected_amount]
 */

const EMAIL_PREFIXES = ['satoshi', 'hash.miner', 'crypto.vault', 'block.runner', 'node.validator', 'bit.matrix', 'alpha.cipher'];
const EMAIL_DOMAINS = ['bitminer.io', 'cryptonode.net', 'blockchain.org', 'cypher.me', 'minershub.xyz'];

export function generateRandomEmail() {
  const prefix = EMAIL_PREFIXES[Math.floor(Math.random() * EMAIL_PREFIXES.length)];
  const num = Math.floor(100 + Math.random() * 900);
  const domain = EMAIL_DOMAINS[Math.floor(Math.random() * EMAIL_DOMAINS.length)];
  return `${prefix}${num}@${domain}`;
}

export function encodeBase64(str) {
  return btoa(unescape(encodeURIComponent(str)));
}

export function decodeBase64(str) {
  try {
    return decodeURIComponent(escape(atob(str)));
  } catch (e) {
    return atob(str);
  }
}

export function generateBase64Key() {
  const randomHex = Array.from({ length: 16 }, () =>
    Math.floor(Math.random() * 256).toString(16).padStart(2, '0')
  ).join('');
  return encodeBase64(`key_${randomHex}_${Date.now()}`);
}

/**
 * Generates a singular mining unit:
 * 1. auto generates valid email address in base64 encryption
 * 2. generates base64 key value
 * 3. combines the two generated base64 strings into a [blab]
 */
export function mineBlabUnit() {
  const rawEmail = generateRandomEmail();
  const base64Email = encodeBase64(rawEmail);
  const base64Key = generateBase64Key();
  const blab = `${base64Email}.${base64Key}`;

  return {
    blab,
    rawEmail,
    base64Email,
    base64Key,
    timestamp: new Date().toISOString(),
    status: 'pending'
  };
}

/**
 * Core conversion algorithm processing mined data.
 * Required variables used in conversion algorithm:
 * @param {string} blab - The combined base64 mined string
 * @param {string} miner_identity_email - Verified miner email address identity
 * @param {number|string} app_user_selected_amount - Selected user conversion amount
 */
export function processBlabConversion(blab, miner_identity_email, app_user_selected_amount) {
  if (!blab || typeof blab !== 'string') {
    throw new Error('Invalid blab string provided for conversion processing');
  }
  if (!miner_identity_email) {
    throw new Error('Miner identity email is required for conversion');
  }

  const parts = blab.split('.');
  const encodedEmailPart = parts[0] || '';
  const encodedKeyPart = parts[1] || '';

  const decodedMinedEmail = decodeBase64(encodedEmailPart);
  const parsedAmount = parseFloat(app_user_selected_amount) || 1.0;

  // Deterministic calculation based on blab entropy and user selected amount
  let hashSum = 0;
  for (let i = 0; i < blab.length; i++) {
    hashSum = (hashSum + blab.charCodeAt(i) * (i + 1)) % 1000000;
  }

  const convertedUnits = Number((parsedAmount * (1 + (hashSum % 100) / 1000)).toFixed(6));
  const txHash = '0x' + encodeBase64(`${blab}:${miner_identity_email}:${app_user_selected_amount}`).replace(/[^a-zA-Z0-9]/g, '').slice(0, 24).toLowerCase();

  return {
    blab,
    miner_identity_email,
    app_user_selected_amount: parsedAmount,
    decodedMinedEmail,
    convertedUnits,
    txHash,
    processedAt: new Date().toISOString(),
    status: 'converted'
  };
}

export const BitMinerStorage = {
  STORAGE_KEY: 'bitminer_data_v1',
  load() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.error('Failed to parse localStorage data', e);
    }
    return {
      blabs: [],
      conversions: [],
      stats: {
        totalMined: 0,
        totalConverted: 0,
        totalSats: 0
      }
    };
  },
  save(data) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save to localStorage', e);
    }
  }
};