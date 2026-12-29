import { createHmac, timingSafeEqual } from 'node:crypto';

const SHA256_HEX_PATTERN = /^[\da-f]{64}$/i;

/**
 * Shared HMAC-SHA256 signature utility used by both client payment
 * verification and Razorpay raw-body webhook validation.
 */
export function computeHmacSha256Hex(
  secret: string,
  payload: string | Buffer,
): string {
  return createHmac('sha256', secret).update(payload).digest('hex');
}

export function isValidHexSignature(
  expectedHex: string,
  receivedHex: string,
): boolean {
  if (!SHA256_HEX_PATTERN.test(receivedHex)) {
    return false;
  }

  const expectedBuffer = Buffer.from(expectedHex, 'hex');
  const receivedBuffer = Buffer.from(receivedHex, 'hex');
  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

export function verifyHmacSha256Signature(
  secret: string,
  payload: string | Buffer,
  receivedSignature: string,
): boolean {
  const expected = computeHmacSha256Hex(secret, payload);
  return isValidHexSignature(expected, receivedSignature);
}
