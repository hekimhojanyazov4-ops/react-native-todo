// Pure-JS cryptographic module (zero native dependencies, works in Expo Go & any APK).
// Uses SHA-256 (FIPS 180-4), HMAC-SHA256, PBKDF2-HMAC-SHA256 key derivation,
// HMAC-SHA256 CTR keystream encryption, and Encrypt-then-MAC authentication.

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
  0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const DEFAULT_ITERATIONS = 4096;
const W = new Uint32Array(64);

function rotr(value: number, shift: number): number {
  return (value >>> shift) | (value << (32 - shift));
}

function utf8Encode(str: string): Uint8Array {
  const bytes: number[] = [];

  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);

    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(++i);
      code = 0x10000 + (((code & 0x3ff) << 10) | (next & 0x3ff));
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    } else {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }

  return Uint8Array.from(bytes);
}

function utf8Decode(bytes: Uint8Array): string {
  let out = "";
  let i = 0;

  while (i < bytes.length) {
    const b1 = bytes[i++];

    if (b1 < 0x80) {
      out += String.fromCharCode(b1);
    } else if (b1 < 0xe0) {
      const b2 = bytes[i++] & 0x3f;
      out += String.fromCharCode(((b1 & 0x1f) << 6) | b2);
    } else if (b1 < 0xf0) {
      const b2 = bytes[i++] & 0x3f;
      const b3 = bytes[i++] & 0x3f;
      out += String.fromCharCode(((b1 & 0x0f) << 12) | (b2 << 6) | b3);
    } else {
      const b2 = bytes[i++] & 0x3f;
      const b3 = bytes[i++] & 0x3f;
      const b4 = bytes[i++] & 0x3f;
      const cp =
        (((b1 & 0x07) << 18) | (b2 << 12) | (b3 << 6) | b4) - 0x10000;
      out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    }
  }

  return out;
}

export function sha256(message: Uint8Array): Uint8Array {
  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const msgLen = message.length;
  const totalLen = Math.ceil((msgLen + 9) / 64) * 64;
  const padded = new Uint8Array(totalLen);
  padded.set(message);
  padded[msgLen] = 0x80;

  const bitLenHigh = Math.floor((msgLen * 8) / 0x100000000);
  const bitLenLow = (msgLen * 8) >>> 0;
  const view = new DataView(padded.buffer);
  view.setUint32(totalLen - 8, bitLenHigh, false);
  view.setUint32(totalLen - 4, bitLenLow, false);

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let t = 0; t < 16; t++) {
      W[t] = view.getUint32(offset + t * 4, false);
    }

    for (let t = 16; t < 64; t++) {
      const s0 = rotr(W[t - 15], 7) ^ rotr(W[t - 15], 18) ^ (W[t - 15] >>> 3);
      const s1 = rotr(W[t - 2], 17) ^ rotr(W[t - 2], 19) ^ (W[t - 2] >>> 10);
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let t = 0; t < 64; t++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t] + W[t]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return out;
}

export function hmacSha256(key: Uint8Array, message: Uint8Array): Uint8Array {
  const blockSize = 64;
  const k = key.length > blockSize ? sha256(key) : key;
  const ipad = new Uint8Array(blockSize + message.length);
  const opad = new Uint8Array(blockSize + 32);

  for (let i = 0; i < blockSize; i++) {
    const kb = i < k.length ? k[i] : 0;
    ipad[i] = kb ^ 0x36;
    opad[i] = kb ^ 0x5c;
  }

  ipad.set(message, blockSize);
  const inner = sha256(ipad);
  opad.set(inner, blockSize);
  return sha256(opad);
}

function pbkdf2(
  password: Uint8Array,
  salt: Uint8Array,
  iterations: number,
  keyLen: number,
): Uint8Array {
  const blocks = Math.ceil(keyLen / 32);
  const derived = new Uint8Array(blocks * 32);
  const saltBlock = new Uint8Array(salt.length + 4);
  saltBlock.set(salt);

  for (let blockIdx = 1; blockIdx <= blocks; blockIdx++) {
    saltBlock[salt.length] = (blockIdx >>> 24) & 0xff;
    saltBlock[salt.length + 1] = (blockIdx >>> 16) & 0xff;
    saltBlock[salt.length + 2] = (blockIdx >>> 8) & 0xff;
    saltBlock[salt.length + 3] = blockIdx & 0xff;

    let u = hmacSha256(password, saltBlock);
    const t = new Uint8Array(u);

    for (let i = 1; i < iterations; i++) {
      u = hmacSha256(password, u);
      for (let j = 0; j < 32; j++) {
        t[j] ^= u[j];
      }
    }

    derived.set(t, (blockIdx - 1) * 32);
  }

  return derived.slice(0, keyLen);
}

function randomBytes(length: number): Uint8Array {
  const out = new Uint8Array(length);
  const webCrypto = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;

  if (webCrypto && typeof webCrypto.getRandomValues === "function") {
    webCrypto.getRandomValues(out);
    return out;
  }

  // Fallback mixed entropy hashed through SHA-256
  const seed = utf8Encode(
    `${Date.now()}-${Math.random()}-${Math.random()}-${Math.random()}-${performance?.now?.() ?? 0}`,
  );
  let block = sha256(seed);
  let pos = 0;
  let counter = 0;

  while (pos < length) {
    if (pos > 0) {
      const nextInput = new Uint8Array(block.length + 4);
      nextInput.set(block);
      nextInput[block.length] = counter++;
      block = sha256(nextInput);
    }

    for (let i = 0; i < block.length && pos < length; i++) {
      out[pos++] = block[i] ^ Math.floor(Math.random() * 256);
    }
  }

  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

export function hexToBytes(hex: string): Uint8Array {
  if (hex.length % 2 !== 0) {
    throw new Error("Invalid hex length");
  }

  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function xorKeystream(
  encKey: Uint8Array,
  iv: Uint8Array,
  data: Uint8Array,
): Uint8Array {
  const out = new Uint8Array(data.length);
  const blockInput = new Uint8Array(iv.length + 4);
  blockInput.set(iv);

  let offset = 0;
  let counter = 0;

  while (offset < data.length) {
    blockInput[iv.length] = (counter >>> 24) & 0xff;
    blockInput[iv.length + 1] = (counter >>> 16) & 0xff;
    blockInput[iv.length + 2] = (counter >>> 8) & 0xff;
    blockInput[iv.length + 3] = counter & 0xff;

    const keystream = hmacSha256(encKey, blockInput);
    const chunkLen = Math.min(32, data.length - offset);

    for (let i = 0; i < chunkLen; i++) {
      out[offset + i] = data[offset + i] ^ keystream[i];
    }

    offset += chunkLen;
    counter++;
  }

  return out;
}

export interface VaultKeys {
  encKey: Uint8Array;
  macKey: Uint8Array;
  saltHex: string;
  iterations: number;
}

export interface EncryptedEnvelope {
  v: 1;
  salt: string;
  iv: string;
  iterations: number;
  ciphertext: string;
  mac: string;
}

export function deriveVaultKeys(
  password: string,
  saltHex?: string,
  iterations: number = DEFAULT_ITERATIONS,
): VaultKeys {
  const saltBytes = saltHex ? hexToBytes(saltHex) : randomBytes(16);
  const master = pbkdf2(utf8Encode(password), saltBytes, iterations, 64);

  return {
    encKey: master.slice(0, 32),
    macKey: master.slice(32, 64),
    saltHex: bytesToHex(saltBytes),
    iterations,
  };
}

export function encryptWithKeys(
  keys: VaultKeys,
  plaintext: string,
): EncryptedEnvelope {
  const ivBytes = randomBytes(16);
  const plainBytes = utf8Encode(plaintext);
  const cipherBytes = xorKeystream(keys.encKey, ivBytes, plainBytes);

  const authInput = new Uint8Array(ivBytes.length + cipherBytes.length);
  authInput.set(ivBytes, 0);
  authInput.set(cipherBytes, ivBytes.length);
  const macBytes = hmacSha256(keys.macKey, authInput);

  return {
    v: 1,
    salt: keys.saltHex,
    iv: bytesToHex(ivBytes),
    iterations: keys.iterations,
    ciphertext: bytesToHex(cipherBytes),
    mac: bytesToHex(macBytes),
  };
}

export function decryptWithKeys(
  keys: VaultKeys,
  envelope: EncryptedEnvelope,
): string | null {
  try {
    const ivBytes = hexToBytes(envelope.iv);
    const cipherBytes = hexToBytes(envelope.ciphertext);

    const authInput = new Uint8Array(ivBytes.length + cipherBytes.length);
    authInput.set(ivBytes, 0);
    authInput.set(cipherBytes, ivBytes.length);
    const expectedMac = bytesToHex(hmacSha256(keys.macKey, authInput));

    if (!constantTimeEqual(expectedMac, envelope.mac)) {
      return null;
    }

    const plainBytes = xorKeystream(keys.encKey, ivBytes, cipherBytes);
    return utf8Decode(plainBytes);
  } catch {
    return null;
  }
}

export function isEncryptedEnvelope(value: unknown): value is EncryptedEnvelope {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;

  return (
    obj.v === 1 &&
    typeof obj.salt === "string" &&
    typeof obj.iv === "string" &&
    typeof obj.iterations === "number" &&
    Number.isFinite(obj.iterations) &&
    obj.iterations > 0 &&
    typeof obj.ciphertext === "string" &&
    typeof obj.mac === "string"
  );
}
