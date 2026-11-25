import assert from 'node:assert/strict';
import {pbkdf2Sync} from 'node:crypto';
import {CUSTOMER_PASSWORD_ITERATIONS, customerPasswordHash, customerRandomToken, customerTokenHash, validCustomerPassword, verifyCustomerPassword} from '../server/customer-credentials.ts';

const salt = customerRandomToken();
const anotherSalt = customerRandomToken();
assert.match(salt, /^[a-f0-9]{64}$/);
assert.notEqual(salt, anotherSalt);
assert.equal(validCustomerPassword('short'), false);
assert.equal(validCustomerPassword('a'.repeat(257)), false);
assert.equal(validCustomerPassword('A strong password'), true);
const hash = await customerPasswordHash('A strong password', salt, CUSTOMER_PASSWORD_ITERATIONS);
assert.equal(hash, pbkdf2Sync('A strong password', Buffer.from(salt, 'hex'), CUSTOMER_PASSWORD_ITERATIONS, 32, 'sha256').toString('hex'), 'Preserve compatibility with existing PBKDF2 hashes.');
assert.notEqual(hash, await customerPasswordHash('A strong password', anotherSalt, CUSTOMER_PASSWORD_ITERATIONS));
assert.equal(await verifyCustomerPassword('A strong password', salt, CUSTOMER_PASSWORD_ITERATIONS, hash), true);
assert.equal(await verifyCustomerPassword('Wrong password', salt, CUSTOMER_PASSWORD_ITERATIONS, hash), false);
assert.notEqual(await customerTokenHash(salt), salt);
await assert.rejects(() => customerPasswordHash('password', 'bad', CUSTOMER_PASSWORD_ITERATIONS));
console.log('Customer credential primitives passed.');
