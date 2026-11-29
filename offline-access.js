// Public verification key for short-lived, server-issued educational leases.
// The signing key stays on the website server and must never enter this app.
export const OFFLINE_PUBLIC_KEY = Object.freeze({
  kty: "EC", crv: "P-256",
  x: "yevVJdpTg7kUZKQBSIz8Xd_g7rtV5NiM6cEgUhNCUN0",
  y: "aDCHaUryD_KZaS-2wvWqHHWu1d8_g5EdAxOYGOZkIt0",
  ext: true, key_ops: ["verify"],
});

const decoder = new TextDecoder();

function base64url(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("Invalid lease encoding");
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), character => character.charCodeAt(0));
}

export async function verifySignedLease(token, now = Date.now(), trustedKey = OFFLINE_PUBLIC_KEY) {
  if (typeof token !== "string" || token.length > 4096) throw new Error("Invalid lease");
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Invalid lease");
  const header = JSON.parse(decoder.decode(base64url(parts[0])));
  if (header.alg !== "ES256" || header.typ !== "JWT" || header.crit !== undefined) throw new Error("Unsupported lease signature");
  const signature = base64url(parts[2]);
  if (signature.length !== 64) throw new Error("Invalid lease signature");
  const key = await crypto.subtle.importKey("jwk", trustedKey, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  const valid = await crypto.subtle.verify(
    { name: "ECDSA", hash: "SHA-256" }, key, signature, new TextEncoder().encode(parts[0] + "." + parts[1]),
  );
  if (!valid) throw new Error("Invalid lease signature");
  const payload = JSON.parse(decoder.decode(base64url(parts[1])));
  const seconds = Math.floor(now / 1000);
  if (payload.v !== 1 || payload.module !== "ventilator" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.sub) ||
      !["full", "free"].includes(payload.scope) ||
      ![payload.issuedAt, payload.expiresAt, payload.renewBy].every(Number.isSafeInteger) ||
      payload.issuedAt > seconds + 60 || payload.expiresAt <= payload.issuedAt ||
      payload.renewBy <= payload.issuedAt || payload.renewBy > payload.expiresAt) {
    throw new Error("Invalid lease claims");
  }
  const validUntil = Math.min(payload.expiresAt, payload.renewBy);
  if (seconds >= validUntil) throw new Error("Lease expired");
  return { ...payload, validUntil };
}

function message(worker, type, lease) {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timeout = setTimeout(() => reject(new Error("Offline worker timed out")), 45000);
    channel.port1.onmessage = event => {
      clearTimeout(timeout);
      channel.port1.close();
      resolve(event.data);
    };
    worker.postMessage({ type, lease }, [channel.port2]);
  });
}

export async function startOfflineAccess(onStatus) {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    onStatus({ status: "unsupported" });
    return { clear: async () => {} };
  }
  let state = { status: "not-ready" };
  let clockAnchor = null;
  let renewing = false;
  let expiryTimer;
  let checkExpiry = () => {};
  const emit = next => {
    const prior = state;
    clearTimeout(expiryTimer);
    state = next;
    if (next.status === "ready" && Number.isSafeInteger(next.validUntil)) {
      if (prior.status !== "ready" || prior.validUntil !== next.validUntil || !clockAnchor) {
        clockAnchor = { wall: Date.now(), monotonic: performance.now() };
      }
      expiryTimer = setTimeout(() => checkExpiry(), Math.max(0, next.validUntil * 1000 - Date.now()));
    } else clockAnchor = null;
    onStatus(next);
  };
  let worker;
  try {
    await navigator.serviceWorker.register("./service-worker.js?v=1", { type: "module", scope: "./" });
    worker = (await navigator.serviceWorker.ready).active;
  } catch {
    emit({ status: "unsupported" });
    return { clear: async () => {} };
  }
  const report = async () => {
    try { emit(await message(worker, "GET_STATUS")); }
    catch { emit({ status: "not-ready" }); }
  };
  const renew = async () => {
    if (renewing) return;
    if (!navigator.onLine) return report();
    renewing = true;
    try {
      const response = await fetch("/api/education/offline-lease?module=ventilator", {
        credentials: "same-origin", cache: "no-store", headers: { Accept: "application/json" },
      });
      if ([401, 403].includes(response.status)) {
        emit(await message(worker, "CLEAR_LEASE"));
        return;
      }
      if (!response.ok) return report();
      const body = await response.json();
      if (typeof body.lease !== "string") return report();
      emit(await message(worker, "INSTALL_LEASE", body.lease));
    } catch { await report(); }
    finally { renewing = false; }
  };
  await report();
  await renew();
  window.addEventListener("online", renew);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) renew(); });
  checkExpiry = () => {
    if (state.status !== "ready" || !clockAnchor) return;
    // performance.now() keeps an already-open tab expiring even if the user
    // moves the device wall clock backwards. The worker also tracks wall time.
    const effectiveNow = Math.max(Date.now(), clockAnchor.wall + performance.now() - clockAnchor.monotonic);
    if (effectiveNow >= state.validUntil * 1000) {
      emit({ status: "expired" });
      message(worker, "CLEAR_LEASE").catch(() => {});
    } else if (navigator.onLine && state.validUntil * 1000 - effectiveNow < 60000) renew();
  };
  window.addEventListener("offline", checkExpiry);
  setInterval(checkExpiry, 15000);
  return {
    clear: async () => emit(await message(worker, "CLEAR_LEASE")),
    refresh: report,
  };
}
