/**
 * BitMiner Cryptographic Mining Engine
 * Generates encrypted base64 identity emails and base64 key values to produce compound blab strings.
 */

const DOMAINS = ['bitminer.net', 'cryptonode.org', 'skokos-saas.io', 'decentral.tech', 'genesis.vault'];
const USER_PREFIXES = ['miner.x86', 'hashnode', 'quantum.pulse', 'alpha.operator', 'vector.core', 'delta.worker', 'stratum.rig'];

/**
 * Generate a random valid email address
 * @returns {string}
 */
export function generateRandomEmail() {
  const prefix = USER_PREFIXES[Math.floor(Math.random() * USER_PREFIXES.length)];
  const randHex = Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');
  const domain = DOMAINS[Math.floor(Math.random() * DOMAINS.length)];
  return `${prefix}.${randHex}@${domain}`;
}

/**
 * Convert a string to base64 encoding
 * @param {string} input
 * @returns {string}
 */
export function toBase64(input) {
  try {
    return btoa(input);
  } catch (e) {
    return btoa(encodeURIComponent(input));
  }
}

/**
 * Decode a base64 string safely
 * @param {string} b64
 * @returns {string}
 */
export function fromBase64(b64) {
  try {
    return atob(b64);
  } catch (e) {
    return b64;
  }
}

/**
 * Generate a secure base64 key value representing cryptographic hash proof
 * @returns {string}
 */
export function generateBase64Key() {
  const array = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(array);
  } else {
    for (let i = 0; i < 16; i++) {
      array[i] = Math.floor(Math.random() * 256);
    }
  }
  let binary = '';
  for (let i = 0; i < array.length; i++) {
    binary += String.fromCharCode(array[i]);
  }
  return btoa(binary);
}

/**
 * Mine a single cryptographic blab unit by compounding base64 email & base64 key
 * @returns {{ id: string, timestamp: string, rawEmail: string, emailB64: string, keyB64: string, blab: string, converted: boolean }}
 */
export function mineSingleBlab() {
  const rawEmail = generateRandomEmail();
  const emailB64 = toBase64(rawEmail);
  const keyB64 = generateBase64Key();

  // Compound base64 token combination representing [blab]
  const rawCombo = `${emailB64}::${keyB64}::${Date.now()}`;
  const blab = toBase64(rawCombo);
  const id = 'blab_' + Math.random().toString(36).substring(2, 10);

  return {
    id,
    timestamp: new Date().toISOString(),
    rawEmail,
    emailB64,
    keyB64,
    blab,
    converted: false,
    conversionReceipt: null
  };
}
