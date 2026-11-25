import {pbkdf2Async} from '@noble/hashes/pbkdf2.js';
import {sha256} from '@noble/hashes/sha2.js';

const encoder = new TextEncoder();
const hex = (bytes: Uint8Array) => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
const decodeHex = (value: string) => Uint8Array.from(value.match(/../g) || [], byte => parseInt(byte, 16));

export const CUSTOMER_PASSWORD_ITERATIONS = 100000;
export const CUSTOMER_PASSWORD_ALGORITHM = 'pbkdf2-sha256';

export function validCustomerPassword(password: string): boolean {
  return [...password].length >= 8 && encoder.encode(password).length <= 256;
}

export function customerRandomToken(): string {
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}

export async function customerTokenHash(token: string): Promise<string> {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(token))));
}

export async function customerPasswordHash(password: string, salt: string, iterations: number): Promise<string> {
  if (!/^[a-f0-9]{64}$/.test(salt) || !Number.isSafeInteger(iterations) || iterations < 100000 || iterations > 2000000) {
    throw new Error('Invalid customer password parameters');
  }
  if (iterations <= 100000) {
    const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    return hex(new Uint8Array(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: decodeHex(salt), iterations}, key, 256)));
  }
  // Preserve hashes created with the earlier work factor; do not rewrite them.
  return hex(await pbkdf2Async(sha256, encoder.encode(password), decodeHex(salt), {c: iterations, dkLen: 32}));
}

export async function verifyCustomerPassword(password: string, salt: string, iterations: number, expected: string): Promise<boolean> {
  if (!/^[a-f0-9]{64}$/.test(expected)) throw new Error('Invalid customer password hash');
  const actual = await customerPasswordHash(password, salt, iterations);
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}
