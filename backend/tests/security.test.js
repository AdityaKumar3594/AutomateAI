import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import jwt from "jsonwebtoken";
import { decrypt, encrypt } from "../config/encrypt-decrypt.js";

const TEST_KEY = crypto.randomBytes(32).toString("hex");
const TEST_JWT_SECRET = "test-oauth-state-secret";

test("encrypt and decrypt round-trip preserves plaintext with unique IVs", () => {
  const prevKey = process.env.ENCRYPTION_KEY;
  process.env.ENCRYPTION_KEY = TEST_KEY;
  try {
    const secret = "ya29.mock-access-token-12345";
    const first = encrypt(secret);
    const second = encrypt(secret);

    assert.notEqual(first, second);
    assert.equal(decrypt(first), secret);
    assert.equal(decrypt(second), secret);
  } finally {
    process.env.ENCRYPTION_KEY = prevKey;
  }
});

test("decrypt rejects tampered ciphertext and malformed values", () => {
  const prevKey = process.env.ENCRYPTION_KEY;
  process.env.ENCRYPTION_KEY = TEST_KEY;
  try {
    const encrypted = encrypt("sensitive-token");
    const [iv, tag, data] = encrypted.split(":");
    const tamperedData = (data[0] === "0" ? "1" : "0") + data.slice(1);

    assert.throws(() => decrypt(`${iv}:${tag}:${tamperedData}`));
    assert.throws(() => decrypt("not-a-valid-payload"), /Invalid Encrypted value/);
    assert.throws(() => decrypt(""), /Invalid Encrypted value/);
  } finally {
    process.env.ENCRYPTION_KEY = prevKey;
  }
});

test("encrypt rejects invalid ENCRYPTION_KEY", () => {
  const prevKey = process.env.ENCRYPTION_KEY;
  process.env.ENCRYPTION_KEY = "short-key";
  try {
    assert.throws(() => encrypt("hello"), /64 hex characters/);
  } finally {
    process.env.ENCRYPTION_KEY = prevKey;
  }
});

test("OAuth state JWT verification enforces secret, expiry, and purpose", () => {
  const googleState = jwt.sign(
    { userId: "user-123", purpose: "google-oauth" },
    TEST_JWT_SECRET,
    { expiresIn: "10m" },
  );
  const decoded = jwt.verify(googleState, TEST_JWT_SECRET);
  assert.equal(decoded.userId, "user-123");
  assert.equal(decoded.purpose, "google-oauth");

  const metaState = jwt.sign(
    { userId: "user-123", purpose: "meta-oauth" },
    TEST_JWT_SECRET,
    { expiresIn: "10m" },
  );
  assert.notEqual(jwt.verify(metaState, TEST_JWT_SECRET).purpose, "google-oauth");

  assert.throws(() => jwt.verify(googleState, "wrong-secret"));

  const expiredState = jwt.sign(
    { userId: "user-123", purpose: "google-oauth" },
    TEST_JWT_SECRET,
    { expiresIn: -1 },
  );
  assert.throws(() => jwt.verify(expiredState, TEST_JWT_SECRET));
});
