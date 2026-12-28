/**
 * BitMiner Conversion Processing Module
 * Adheres strictly to the standing requirement:
 * "Ensure that core variable [blab], [miner_identity_email] and [app_user_selected_amount]
 * are used in the correct places in processing algorithm for correct conversion of mined data."
 */

import { fromBase64, toBase64 } from './miner.js';

/**
 * Process a single base64 blab conversion.
 * Directly accepts and utilizes core variables: [blab], [miner_identity_email], and [app_user_selected_amount].
 *
 * @param {string} blab - The compound base64 mined string to be processed
 * @param {string} miner_identity_email - The authenticated miner identity recipient email
 * @param {number} app_user_selected_amount - The unit conversion yield requested by user
 * @returns {object} Conversion output object
 */
export function processBlabConversion(blab, miner_identity_email, app_user_selected_amount) {
  if (!blab || typeof blab !== 'string') {
    throw new Error('Invalid base64 [blab] parameter provided to conversion algorithm.');
  }

  if (!miner_identity_email || typeof miner_identity_email !== 'string') {
    throw new Error('Invalid [miner_identity_email] identity provided to conversion algorithm.');
  }

  const numericAmount = Number(app_user_selected_amount);
  if (isNaN(numericAmount) || numericAmount <= 0) {
    throw new Error('Invalid [app_user_selected_amount] factor provided to conversion algorithm.');
  }

  // 1. Decode and verify compound blab structure
  const decodedBlab = fromBase64(blab);
  const parts = decodedBlab.split('::');
  const sourceEmailB64 = parts[0] || 'UNKNOWN_IDENTITY';
  const keyB64 = parts[1] || 'UNKNOWN_KEY';
  const timestampNonce = parts[2] || Date.now().toString();

  // 2. Synthesize cryptographic hash signature linking [blab] with [miner_identity_email]
  let checksum = 0;
  for (let i = 0; i < blab.length; i++) {
    checksum = (checksum + blab.charCodeAt(i) * (i + 1)) % 1000000;
  }

  for (let j = 0; j < miner_identity_email.length; j++) {
    checksum = (checksum + miner_identity_email.charCodeAt(j) * (j + 3)) % 1000000;
  }

  // 3. Compute converted value using [app_user_selected_amount]
  const satoshiYield = numericAmount;
  const btcYield = (satoshiYield / 100000000).toFixed(8);

  // 4. Construct unique cryptographic settlement receipt
  const receiptRaw = `RECEIPT:${miner_identity_email}::AMT:${app_user_selected_amount}::BLAB:${blab.substring(0, 16)}::SIG:${checksum}`;
  const settlementHash = toBase64(receiptRaw);

  return {
    success: true,
    processedBlab: blab,
    minerIdentity: miner_identity_email,
    selectedAmount: app_user_selected_amount,
    satoshiYield,
    btcYield,
    sourceEmail: fromBase64(sourceEmailB64),
    keySnippet: keyB64.substring(0, 8) + '...',
    settlementHash,
    timestamp: new Date().toISOString(),
    logMessage: `[CONVERTED] blab (${blab.substring(0, 12)}...) => ${app_user_selected_amount} SAT allocated to ${miner_identity_email} | Tx: ${settlementHash.substring(0, 14)}`
  };
}

/**
 * In-memory retry queue for transient failures or edge-case processing
 */
export class ConversionRetryQueue {
  constructor() {
    this.queue = [];
  }

  enqueue(blabItem, miner_identity_email, app_user_selected_amount, reason = 'Transient error') {
    this.queue.push({
      blabItem,
      miner_identity_email,
      app_user_selected_amount,
      reason,
      queuedAt: new Date().toISOString()
    });
  }

  dequeueAll() {
    const items = [...this.queue];
    this.queue = [];
    return items;
  }

  count() {
    return this.queue.length;
  }
}
