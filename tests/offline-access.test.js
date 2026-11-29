import test from "node:test";
import assert from "node:assert/strict";
import { verifySignedLease } from "../offline-access.js";

const productionKeyExpiredVector = "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.eyJ2IjoxLCJtb2R1bGUiOiJ2ZW50aWxhdG9yIiwic3ViIjoiMDAwMDAwMDAtMDAwMC00MDAwLTgwMDAtMDAwMDAwMDAwMDAxIiwic2NvcGUiOiJmdWxsIiwiaXNzdWVkQXQiOjE1Nzc4MzY4MDAsImV4cGlyZXNBdCI6MTU3ODQ0MTYwMCwicmVuZXdCeSI6MTU3ODQ0MTYwMH0.Zu3JZeWGbGJDzzbPpcBzBL4wUpQQujpvmsGD0LS4NtQHw4cp23fPs3sspPaXsg3QgCoxSKmdLD5P34zjmHW16w";

const subject = "11111111-2222-4333-8444-555555555555";
const epoch = 1_800_000_000;
const base64url = value => Buffer.from(value).toString("base64url");

async function signedLease(overrides = {}, headerOverrides = {}) {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const key = await crypto.subtle.exportKey("jwk", pair.publicKey);
  const payload = {
    v: 1, module: "ventilator", sub: subject, scope: "full",
    issuedAt: epoch, expiresAt: epoch + 86400, renewBy: epoch + 3600,
    ...overrides,
  };
  const header = { alg: "ES256", typ: "JWT", ...headerOverrides };
  const input = base64url(JSON.stringify(header)) + "." + base64url(JSON.stringify(payload));
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, pair.privateKey, new TextEncoder().encode(input));
  return { token: input + "." + base64url(signature), key };
}

test("signed offline lease is bounded by renewal and subscription deadlines", async () => {
  const { token, key } = await signedLease();
  const claims = await verifySignedLease(token, (epoch + 1800) * 1000, key);
  assert.equal(claims.sub, subject);
  assert.equal(claims.validUntil, epoch + 3600);
  await assert.rejects(verifySignedLease(token, (epoch + 3600) * 1000, key), /expired/);
});

test("tampered signature, module, scope and algorithm are rejected", async () => {
  const { token, key } = await signedLease();
  const parts = token.split(".");
  const tampered = parts[0] + "." + base64url(JSON.stringify({ v: 1, module: "ventilator", sub: subject, scope: "full", issuedAt: epoch, expiresAt: epoch + 999999, renewBy: epoch + 999999 })) + "." + parts[2];
  await assert.rejects(verifySignedLease(tampered, (epoch + 1800) * 1000, key), /signature/);
  for (const claim of [{ module: "echo" }, { scope: "owner" }, { renewBy: epoch + 86401 }, { sub: "another-user" }]) {
    const malformed = await signedLease(claim);
    await assert.rejects(verifySignedLease(malformed.token, (epoch + 1800) * 1000, malformed.key), /claims/);
  }
  const badHeader = await signedLease({}, { alg: "none" });
  await assert.rejects(verifySignedLease(badHeader.token, (epoch + 1800) * 1000, badHeader.key), /signature/);
});

test("free leases verify their identity but cannot be treated as full grants", async () => {
  const { token, key } = await signedLease({ scope: "free" });
  const claims = await verifySignedLease(token, (epoch + 100) * 1000, key);
  assert.equal(claims.scope, "free");
  assert.notEqual(claims.scope, "full");
});

test("pinned production public key verifies an issuer vector then enforces expiry", async () => {
  const claims = await verifySignedLease(productionKeyExpiredVector, 1_577_900_000_000);
  assert.equal(claims.scope, "full");
  await assert.rejects(verifySignedLease(productionKeyExpiredVector, Date.now()), /expired/);
});
