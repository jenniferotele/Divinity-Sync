import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createPrivateVault,
  decryptMediaBlob,
  decryptPrivateState,
  encryptMediaBlob,
  encryptPrivateState,
  hasPrivateVault,
  isEncryptedMedia,
  openPrivateState,
  sealPrivateState,
  unlockPrivateState
} from '../../src/services/vault-crypto.js';

const passphrase = 'a long private phrase for my vault';
const profile = {
  schemaVersion: 1,
  theme: { bg: '#f8ece8' },
  psyche: { answers: { q1: 'private answer' } },
  logs: { journal: [{ text: 'private journal note' }] },
  tx: [{ amount: 125 }],
  bills: [{ name: 'private bill' }]
};

test('encrypts sensitive profile fields and restores them with the vault passphrase', async () => {
  const encrypted = await encryptPrivateState(profile, passphrase);

  assert.equal(hasPrivateVault(encrypted), true);
  for (const field of ['theme', 'psyche', 'logs', 'tx', 'bills']) {
    assert.equal(Object.hasOwn(encrypted, field), false);
  }
  assert.equal(JSON.stringify(encrypted).includes('private journal note'), false);
  assert.equal(encrypted.schemaVersion, profile.schemaVersion);

  const decrypted = await decryptPrivateState(encrypted, passphrase);
  assert.deepEqual(
    Object.fromEntries(Object.entries(decrypted).filter(([key]) => key !== 'privateVault')),
    profile
  );
  assert.deepEqual(decrypted.privateVault, encrypted.privateVault);
});

test('uses a fresh encryption envelope for each save', async () => {
  const first = await encryptPrivateState(profile, passphrase);
  const second = await encryptPrivateState(profile, passphrase);

  assert.notEqual(first.privateVault.salt, second.privateVault.salt);
  assert.notEqual(first.privateVault.iv, second.privateVault.iv);
  assert.notEqual(first.privateVault.ciphertext, second.privateVault.ciphertext);
});

test('reuses an unlocked key while rotating the nonce for every state save', async () => {
  const vault = await createPrivateVault(passphrase);
  const first = await sealPrivateState(profile, vault);
  const second = await sealPrivateState({ ...profile, at: 123 }, vault);

  assert.equal(first.privateVault.salt, second.privateVault.salt);
  assert.notEqual(first.privateVault.iv, second.privateVault.iv);
  assert.equal((await openPrivateState(second, vault)).at, 123);
});

test('rejects a wrong passphrase and tampered ciphertext', async () => {
  const encrypted = await encryptPrivateState(profile, passphrase);

  await assert.rejects(
    decryptPrivateState(encrypted, 'a different private phrase'),
    /passphrase is incorrect or encrypted data is damaged/
  );
  const tampered = {
    ...encrypted,
    privateVault: {
      ...encrypted.privateVault,
      ciphertext: `${encrypted.privateVault.ciphertext[0] === 'A' ? 'B' : 'A'}${encrypted.privateVault.ciphertext.slice(1)}`
    }
  };
  await assert.rejects(decryptPrivateState(tampered, passphrase), /passphrase is incorrect or encrypted data is damaged/);
  await assert.rejects(
    decryptPrivateState({ ...encrypted, schemaVersion: 2 }, passphrase),
    /passphrase is incorrect or encrypted data is damaged/
  );
});

test('rejects weak setup passphrases and unsupported vault versions', async () => {
  await assert.rejects(encryptPrivateState(profile, 'too short'), /at least 12 characters/);
  const encrypted = await encryptPrivateState(profile, passphrase);
  const future = { ...encrypted, privateVault: { ...encrypted.privateVault, version: 99 } };
  await assert.rejects(decryptPrivateState(future, passphrase), /unsupported format/);
});

test('migrates the earlier field-encrypted vault format without losing data', async () => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600_000, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
  const oldPrivateState = { psyche: profile.psyche, logs: profile.logs, tx: profile.tx, bills: profile.bills };
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode('divinity-sync-private-state:v1') },
    key,
    new TextEncoder().encode(JSON.stringify(oldPrivateState))
  );
  const bytesToBase64 = bytes => Buffer.from(bytes).toString('base64');
  const legacy = {
    schemaVersion: 1,
    at: 321,
    theme: profile.theme,
    privateVault: {
      type: 'divinity-sync-private-state',
      version: 1,
      kdf: 'PBKDF2-SHA-256',
      iterations: 600_000,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(ciphertext))
    }
  };

  const opened = await unlockPrivateState(legacy, passphrase);
  assert.deepEqual(opened.state.psyche, profile.psyche);
  assert.deepEqual(opened.state.theme, profile.theme);
  assert.equal(opened.state.at, 321);
});

test('opens the previous full-state envelope format for forward migration', async () => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 600_000, hash: 'SHA-256' },
    material,
    256
  );
  const key = await crypto.subtle.importKey('raw', bits, { name: 'AES-GCM' }, false, ['encrypt']);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode('divinity-sync-private-state:v2') },
    key,
    new TextEncoder().encode(JSON.stringify({
      theme: profile.theme,
      psyche: profile.psyche,
      logs: profile.logs,
      tx: profile.tx,
      bills: profile.bills
    }))
  );
  const bytesToBase64 = bytes => Buffer.from(bytes).toString('base64');
  const legacy = {
    schemaVersion: 1,
    at: 456,
    privateVault: {
      type: 'divinity-sync-private-state',
      version: 2,
      kdf: 'PBKDF2-SHA-256',
      iterations: 600_000,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(ciphertext))
    }
  };

  const opened = await unlockPrivateState(legacy, passphrase);
  assert.deepEqual(opened.state.theme, profile.theme);
  assert.deepEqual(opened.state.logs, profile.logs);
  assert.equal(opened.state.at, 456);

  const dynamicIv = crypto.getRandomValues(new Uint8Array(12));
  const dynamicCiphertext = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: dynamicIv,
      additionalData: new TextEncoder().encode('divinity-sync-private-state:v2:{"schemaVersion":1,"at":789}')
    },
    key,
    new TextEncoder().encode(JSON.stringify({ theme: profile.theme }))
  );
  const dynamicLegacy = {
    schemaVersion: 1,
    at: 789,
    privateVault: {
      ...legacy.privateVault,
      iv: bytesToBase64(dynamicIv),
      ciphertext: bytesToBase64(new Uint8Array(dynamicCiphertext))
    }
  };
  assert.deepEqual((await unlockPrivateState(dynamicLegacy, passphrase)).state.theme, profile.theme);
});

test('encrypts media bytes, preserves the content type, and detects tampering', async () => {
  const vault = await createPrivateVault(passphrase);
  const original = new Blob(['private photo payload'], { type: 'image/png' });
  const encrypted = await encryptMediaBlob(original, vault);

  assert.equal(await isEncryptedMedia(encrypted), true);
  assert.equal(encrypted.type, 'application/vnd.divinity-sync.encrypted');
  assert.equal((await encrypted.text()).includes('private photo payload'), false);
  const restored = await decryptMediaBlob(encrypted, vault);
  assert.equal(restored.type, 'image/png');
  assert.equal(await restored.text(), 'private photo payload');
  await assert.rejects(
    decryptMediaBlob(encrypted, await createPrivateVault(passphrase)),
    /different vault/
  );
  assert.equal(await isEncryptedMedia(original), false);
  assert.equal(await decryptMediaBlob(original, vault), original);
  const bytes = new Uint8Array(await encrypted.arrayBuffer());
  bytes[bytes.length - 1] ^= 1;
  await assert.rejects(decryptMediaBlob(new Blob([bytes], { type: encrypted.type }), vault), /damaged or belongs to a different vault/);
});

test('encrypts and restores media larger than one chunk without changing its bytes', async () => {
  const vault = await createPrivateVault(passphrase);
  const payload = new Uint8Array(1024 * 1024 + 29);
  for (let index = 0; index < payload.length; index++) payload[index] = index % 251;
  const encrypted = await encryptMediaBlob(new Blob([payload], { type: 'video/webm' }), vault);
  const restored = await decryptMediaBlob(encrypted, vault);

  assert.equal(restored.type, 'video/webm');
  assert.deepEqual(new Uint8Array(await restored.arrayBuffer()), payload);
});
