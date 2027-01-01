export const PRIVATE_VAULT_VERSION = 3;
export const PRIVATE_VAULT_ITERATIONS = 600_000;
export const PRIVATE_STATE_FIELDS = Object.freeze([
  'psyche',
  'logs',
  'tx',
  'bills',
  'journal',
  'mood',
  'sleep',
  'cycle',
  'cycles',
  'health',
  'relationships'
]);

const ENVELOPE_TYPE = 'divinity-sync-private-state';
const ENCRYPTED_MEDIA_TYPE = 'application/vnd.divinity-sync.encrypted';
const MEDIA_MAGIC_V1 = new TextEncoder().encode('DSME1');
const MEDIA_MAGIC = new TextEncoder().encode('DSME2');
const MEDIA_CHUNK_SIZE = 1024 * 1024;
const MIN_PASSPHRASE_LENGTH = 12;
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const aadForState = (version, state = {}) => new TextEncoder().encode(version < 3
  ? `${ENVELOPE_TYPE}:v${version}`
  : `${ENVELOPE_TYPE}:v${version}:${JSON.stringify({
    schemaVersion: state.schemaVersion ?? null,
    at: state.at ?? null
  })}`);

function bytesToBase64(bytes) {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

function base64ToBytes(value) {
  if (typeof value !== 'string' || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
    throw new TypeError('Encrypted data is not valid base64.');
  }
  const binary = atob(value);
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

function requireCrypto() {
  if (!globalThis.crypto?.subtle || !globalThis.crypto.getRandomValues) {
    throw new Error('This browser does not support secure vault encryption.');
  }
}

function validatePassphrase(passphrase) {
  if (typeof passphrase !== 'string' || passphrase.length < MIN_PASSPHRASE_LENGTH) {
    throw new TypeError(`Vault passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters.`);
  }
}

async function deriveVaultKeys(passphrase, salt) {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PRIVATE_VAULT_ITERATIONS, hash: 'SHA-256' },
    material,
    512
  ));
  const [stateKey, mediaKey] = await Promise.all([
    crypto.subtle.importKey('raw', bits.subarray(0, 32), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']),
    crypto.subtle.importKey('raw', bits.subarray(32), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])
  ]);
  bits.fill(0);
  return { key: stateKey, mediaKey };
}

function validateEnvelope(state) {
  if (!isRecord(state) || !isRecord(state.privateVault)) {
    throw new TypeError('Profile does not contain an encrypted private vault.');
  }
  const { type, version, kdf, iterations, salt, iv, ciphertext } = state.privateVault;
  if (type !== ENVELOPE_TYPE || ![1, 2, PRIVATE_VAULT_VERSION].includes(version)) {
    throw new RangeError('Private vault uses an unsupported format.');
  }
  if (kdf !== 'PBKDF2-SHA-256' || iterations !== PRIVATE_VAULT_ITERATIONS
    || typeof salt !== 'string' || typeof iv !== 'string' || typeof ciphertext !== 'string') {
    throw new TypeError('Private vault envelope is malformed.');
  }
  return state.privateVault;
}

function createEnvelope(version, salt, iv, ciphertext) {
  return {
    type: ENVELOPE_TYPE,
    version,
    kdf: 'PBKDF2-SHA-256',
    iterations: PRIVATE_VAULT_ITERATIONS,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(ciphertext)
  };
}

function stateAadCandidates(version, state) {
  const primary = aadForState(version, state);
  if (version !== 2) return [primary];
  return [
    primary,
    new TextEncoder().encode(`${ENVELOPE_TYPE}:v2:${JSON.stringify({
      schemaVersion: state.schemaVersion ?? null,
      at: state.at ?? null
    })}`)
  ];
}

export function hasPrivateVault(state) {
  return isRecord(state) && isRecord(state.privateVault);
}

export async function createPrivateVault(passphrase) {
  requireCrypto();
  validatePassphrase(passphrase);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return Object.freeze({ salt: bytesToBase64(salt), ...(await deriveVaultKeys(passphrase, salt)) });
}

export async function sealPrivateState(state, vault) {
  requireCrypto();
  if (!isRecord(state)) throw new TypeError('Profile state must be an object.');
  if (!vault || typeof vault.salt !== 'string' || !vault.key) {
    throw new TypeError('An unlocked private vault is required.');
  }

  const { privateVault: _oldEnvelope, ...stateWithoutEnvelope } = state;
  const privateState = { ...stateWithoutEnvelope };
  const publicState = {};
  for (const field of ['schemaVersion', 'at']) {
    if (Object.hasOwn(privateState, field)) {
      publicState[field] = privateState[field];
      delete privateState[field];
    }
  }

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: aadForState(PRIVATE_VAULT_VERSION, publicState) },
    vault.key,
    new TextEncoder().encode(JSON.stringify(privateState))
  );
  return {
    ...publicState,
    privateVault: {
      ...createEnvelope(PRIVATE_VAULT_VERSION, base64ToBytes(vault.salt), iv, new Uint8Array(ciphertext))
    }
  };
}

export async function openPrivateState(state, vault) {
  requireCrypto();
  const envelope = validateEnvelope(state);
  if (!vault || vault.salt !== envelope.salt || !vault.key) {
    throw new TypeError('The unlocked vault does not match this profile.');
  }

  try {
    const decryptParams = {
      name: 'AES-GCM',
      iv: base64ToBytes(envelope.iv)
    };
    const ciphertext = base64ToBytes(envelope.ciphertext);
    let plaintext;
    for (const additionalData of stateAadCandidates(envelope.version, state)) {
      try {
        plaintext = await crypto.subtle.decrypt({ ...decryptParams, additionalData }, vault.key, ciphertext);
        break;
      } catch {
        continue;
      }
    }
    if (!plaintext) throw new TypeError('Encrypted state authentication failed.');
    const privateState = JSON.parse(new TextDecoder().decode(plaintext));
    if (!isRecord(privateState)) throw new TypeError('Encrypted private state has an invalid shape.');
    if (envelope.version === 1
      && Object.keys(privateState).some(field => !PRIVATE_STATE_FIELDS.includes(field))) {
      throw new TypeError('Legacy encrypted private state has an invalid shape.');
    }
    return { ...state, ...privateState, privateVault: envelope };
  } catch {
    throw new Error('Vault passphrase is incorrect or encrypted data is damaged.');
  }
}

export async function unlockPrivateState(state, passphrase) {
  requireCrypto();
  validatePassphrase(passphrase);
  const envelope = validateEnvelope(state);
  const salt = base64ToBytes(envelope.salt);
  const vault = Object.freeze({ salt: envelope.salt, ...(await deriveVaultKeys(passphrase, salt)) });
  return { state: await openPrivateState(state, vault), vault };
}

export async function encryptPrivateState(state, passphrase) {
  return sealPrivateState(state, await createPrivateVault(passphrase));
}

export async function decryptPrivateState(state, passphrase) {
  return (await unlockPrivateState(state, passphrase)).state;
}

function mediaHeader(mimeType, fileSize, chunkCount, noncePrefix) {
  const mime = new TextEncoder().encode(mimeType);
  if (mime.length > 255) throw new TypeError('Media type is too long to encrypt.');
  const header = new Uint8Array(MEDIA_MAGIC.length + 1 + mime.length + 4 + 4 + 8 + noncePrefix.length);
  header.set(MEDIA_MAGIC);
  header[MEDIA_MAGIC.length] = mime.length;
  header.set(mime, MEDIA_MAGIC.length + 1);
  const view = new DataView(header.buffer);
  let offset = MEDIA_MAGIC.length + 1 + mime.length;
  view.setUint32(offset, MEDIA_CHUNK_SIZE);
  view.setUint32(offset + 4, chunkCount);
  view.setBigUint64(offset + 8, BigInt(fileSize));
  offset += 16;
  header.set(noncePrefix, offset);
  return header;
}

export async function isEncryptedMedia(blob) {
  if (!blob || typeof blob.slice !== 'function') return false;
  if (blob.type === ENCRYPTED_MEDIA_TYPE) return true;
  const prefix = new Uint8Array(await blob.slice(0, MEDIA_MAGIC.length).arrayBuffer());
  return [MEDIA_MAGIC, MEDIA_MAGIC_V1].some(magic =>
    prefix.length === magic.length && magic.every((byte, index) => byte === prefix[index]));
}

export async function encryptMediaBlob(blob, vault) {
  requireCrypto();
  if (!blob || typeof blob.slice !== 'function' || !vault?.mediaKey) {
    throw new TypeError('A media file and unlocked private vault are required.');
  }
  if (await isEncryptedMedia(blob)) throw new TypeError('Media file is already encrypted.');

  const chunkCount = Math.ceil(blob.size / MEDIA_CHUNK_SIZE);
  if (chunkCount > 0xffffffff) throw new RangeError('This media file is too large to encrypt.');
  const noncePrefix = crypto.getRandomValues(new Uint8Array(8));
  const header = mediaHeader(blob.type || 'application/octet-stream', blob.size, chunkCount, noncePrefix);
  const parts = [header];
  for (let index = 0; index < chunkCount; index++) {
    const start = index * MEDIA_CHUNK_SIZE;
    const end = Math.min(start + MEDIA_CHUNK_SIZE, blob.size);
    const iv = new Uint8Array(12);
    iv.set(noncePrefix);
    new DataView(iv.buffer).setUint32(8, index);
    const aad = new Uint8Array(header.length + 4);
    aad.set(header);
    new DataView(aad.buffer).setUint32(header.length, index);
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: aad },
      vault.mediaKey,
      await blob.slice(start, end).arrayBuffer()
    );
    parts.push(ciphertext);
  }
  return new Blob(parts, { type: ENCRYPTED_MEDIA_TYPE });
}

export async function decryptMediaBlob(blob, vault) {
  requireCrypto();
  if (!blob || typeof blob.slice !== 'function' || !vault?.key || !vault?.mediaKey) {
    throw new TypeError('A media file and unlocked private vault are required.');
  }

  const prefix = new Uint8Array(await blob.slice(0, MEDIA_MAGIC.length).arrayBuffer());
  const isV2 = prefix.length === MEDIA_MAGIC.length && MEDIA_MAGIC.every((byte, index) => byte === prefix[index]);
  const isV1 = prefix.length === MEDIA_MAGIC_V1.length && MEDIA_MAGIC_V1.every((byte, index) => byte === prefix[index]);
  if (!isV1 && !isV2) {
    if (blob.type === ENCRYPTED_MEDIA_TYPE) throw new Error('Encrypted media is damaged or belongs to a different vault.');
    return blob;
  }

  try {
    if (isV1) {
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const mimeLength = bytes[MEDIA_MAGIC_V1.length];
      const headerLength = MEDIA_MAGIC_V1.length + 1 + mimeLength + 12;
      if (bytes.length <= headerLength) throw new TypeError('Encrypted media is truncated.');
      const mimeType = new TextDecoder().decode(bytes.subarray(MEDIA_MAGIC_V1.length + 1, MEDIA_MAGIC_V1.length + 1 + mimeLength));
      const aad = bytes.subarray(0, MEDIA_MAGIC_V1.length + 1 + mimeLength);
      const iv = bytes.subarray(aad.length, headerLength);
      const plaintext = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv, additionalData: aad },
        vault.key,
        bytes.subarray(headerLength)
      );
      return new Blob([plaintext], { type: mimeType });
    }

    const initial = new Uint8Array(await blob.slice(0, MEDIA_MAGIC.length + 1).arrayBuffer());
    if (initial.length !== MEDIA_MAGIC.length + 1) throw new TypeError('Encrypted media is truncated.');
    const mimeLength = initial[MEDIA_MAGIC.length];
    const headerLength = MEDIA_MAGIC.length + 1 + mimeLength + 4 + 4 + 8 + 8;
    const header = new Uint8Array(await blob.slice(0, headerLength).arrayBuffer());
    if (header.length !== headerLength) throw new TypeError('Encrypted media header is truncated.');
    const mimeType = new TextDecoder().decode(header.subarray(MEDIA_MAGIC.length + 1, MEDIA_MAGIC.length + 1 + mimeLength));
    const view = new DataView(header.buffer, header.byteOffset, header.byteLength);
    const metaOffset = MEDIA_MAGIC.length + 1 + mimeLength;
    const chunkSize = view.getUint32(metaOffset);
    const chunkCount = view.getUint32(metaOffset + 4);
    const fileSizeBig = view.getBigUint64(metaOffset + 8);
    if (chunkSize !== MEDIA_CHUNK_SIZE || fileSizeBig > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new TypeError('Encrypted media metadata is invalid.');
    }
    const fileSize = Number(fileSizeBig);
    if (chunkCount !== Math.ceil(fileSize / chunkSize)
      || blob.size !== headerLength + fileSize + chunkCount * 16) {
      throw new TypeError('Encrypted media length does not match its header.');
    }
    const noncePrefix = header.subarray(headerLength - 8);
    const parts = [];
    let offset = headerLength;
    for (let index = 0; index < chunkCount; index++) {
      const plainLength = Math.min(chunkSize, fileSize - index * chunkSize);
      const cipherLength = plainLength + 16;
      const iv = new Uint8Array(12);
      iv.set(noncePrefix);
      new DataView(iv.buffer).setUint32(8, index);
      const aad = new Uint8Array(header.length + 4);
      aad.set(header);
      new DataView(aad.buffer).setUint32(header.length, index);
      const encryptedChunk = await blob.slice(offset, offset + cipherLength).arrayBuffer();
      parts.push(await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv, additionalData: aad },
        vault.mediaKey,
        encryptedChunk
      ));
      offset += cipherLength;
    }
    return new Blob(parts, { type: mimeType });
  } catch {
    throw new Error('Encrypted media is damaged or belongs to a different vault.');
  }
}
