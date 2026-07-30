// @ts-check
import crypto from 'crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/**
 * Decodes an RFC 4648 base32 string (no padding) into a Buffer.
 * Authenticator-app TOTP secrets are always base32.
 * @param {string} input
 */
function base32Decode(input) {
  const clean = input.replace(/=+$/, '').toUpperCase().replace(/\s+/g, '');
  let bits = '';
  for (const char of clean) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) throw new Error(`Invalid base32 character in TOTP secret: "${char}"`);
    bits += idx.toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

/**
 * Generates an RFC 6238 TOTP code for the given base32 secret — the same
 * algorithm any authenticator app (Google Authenticator, Authy, 1Password)
 * runs against the secret new-portal's MFA enrollment screen displays
 * (mfa-gate.tsx `EnrollPanel`). Lets NewPortal MFA specs complete a real
 * enrollment/challenge round-trip headlessly, without a live phone.
 * @param {string} base32Secret
 * @param {{digits?: number, period?: number, at?: number}} [opts]
 */
export function generateTotp(base32Secret, opts = {}) {
  const digits = opts.digits ?? 6;
  const period = opts.period ?? 30;
  const at = opts.at ?? Date.now();
  const counter = Math.floor(at / 1000 / period);

  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeUIntBE(counter, 2, 6); // top 2 bytes stay 0 for any realistic timestamp

  const key = base32Decode(base32Secret);
  const hmac = crypto.createHmac('sha1', key).update(counterBuffer).digest();

  const offset = hmac[hmac.length - 1] & 0x0f;
  const binCode =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(binCode % 10 ** digits).padStart(digits, '0');
}
