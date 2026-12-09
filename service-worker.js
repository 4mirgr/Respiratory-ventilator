import { verifySignedLease } from "./offline-access.js";

const SCOPE = new URL(self.registration.scope);
const CACHE_PREFIX = "ventilator-private-offline-v1-";
const DB_NAME = "ventilator-private-offline-v1";
const STORE = "lease";
const FILES = [
  "./", "./index.html", "./app.js", "./content.js", "./resident-cases.js", "./model.js", "./waveforms.js",
  "./organ-motion.js", "./offline-access.js", "./styles.css", "./device.css",
  "./organ-motion.css", "./manifest.webmanifest", "./manifest.en.webmanifest",
  "./assets/Vazirmatn.woff2", "./assets/Vazirmatn-400.woff", "./assets/Vazirmatn-700.woff",
  "./assets/dr-gerami.webp", "./assets/ventilator-housing.webp",
  "./assets/alveoli.webp", "./assets/heart-lungs.webp", "./assets/favicon.png",
  "./assets/apple-touch-icon.png", "./assets/icon-192.png", "./assets/icon-512.png",
  "./assets/icon-maskable-512.png",
];
const allowed = new Set(FILES.map(path => new URL(path, SCOPE).pathname));

function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readState() {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).get("current");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}

async function writeState(value) {
  const db = await database();
  try {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, "readwrite");
      transaction.objectStore(STORE).put(value, "current");
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
  } finally { db.close(); }
}

async function removeState() {
  const db = await database();
  try {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, "readwrite");
      transaction.objectStore(STORE).delete("current");
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
  } finally { db.close(); }
}

async function deletePrivateCaches(keep = null) {
  for (const name of await caches.keys()) {
    if (name.startsWith(CACHE_PREFIX) && name !== keep) await caches.delete(name);
  }
}

async function clearLease() {
  await removeState();
  await deletePrivateCaches();
  return { type: "LEASE_CLEARED", status: "not-ready" };
}

async function syncSubject(subject) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(subject)) {
    throw new Error("Invalid account subject");
  }
  const state = await readState();
  if (state?.token) {
    let same = false;
    try { same = (await verifySignedLease(state.token)).sub === subject; } catch {}
    if (!same) await clearLease();
  }
  return { type: "SUBJECT_SYNCED" };
}

async function validState() {
  const state = await readState();
  if (!state?.token || !state.cacheName?.startsWith(CACHE_PREFIX)) return null;
  try {
    const claims = await verifySignedLease(state.token);
    const seconds = Math.floor(Date.now() / 1000);
    // A backwards clock change is rejected. Local storage deletion or a modified
    // device clock cannot be made tamper-proof in a browser-only installation.
    if (seconds + 60 < state.maxSeenAt || claims.scope !== "full") throw new Error("Offline access unavailable");
    if (!(await caches.has(state.cacheName))) throw new Error("Offline files unavailable");
    if (seconds > state.maxSeenAt + 60) await writeState({ ...state, maxSeenAt: seconds });
    return { ...state, claims };
  } catch {
    await clearLease();
    return null;
  }
}

async function installLease(token) {
  const claims = await verifySignedLease(token);
  if (claims.scope !== "full") {
    await clearLease();
    return { status: "free" };
  }
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const hash = Array.from(new Uint8Array(digest).slice(0, 8), byte => byte.toString(16).padStart(2, "0")).join("");
  const cacheName = CACHE_PREFIX + hash;
  const cache = await caches.open(cacheName);
  try {
    for (const path of FILES) {
      const url = new URL(path, SCOPE);
      const response = await fetch(new Request(url, { credentials: "same-origin", cache: "reload" }));
      const contentType = response.headers.get("Content-Type") || "";
      const expected = /(?:\.html)?$/.test(path) && (path === "./" || path.endsWith(".html"))
        ? "text/html" : path.endsWith(".js") ? "javascript" : null;
      if (!response.ok || response.redirected || new URL(response.url).pathname !== url.pathname ||
          (expected && !contentType.includes(expected))) throw new Error("Offline file fetch denied");
      // Keep only public representation/security headers. In particular, never
      // replay any account cookie or per-request header from an offline cache.
      const cachedHeaders = new Headers();
      for (const name of ["Content-Type", "Content-Security-Policy", "Referrer-Policy", "X-Content-Type-Options"]) {
        const value = response.headers.get(name);
        if (value) cachedHeaders.set(name, value);
      }
      await cache.put(url, new Response(response.body, { status: response.status, headers: cachedHeaders }));
    }
  } catch (error) {
    await caches.delete(cacheName);
    throw error;
  }
  await writeState({ token, cacheName, maxSeenAt: Math.floor(Date.now() / 1000) });
  await deletePrivateCaches(cacheName);
  return { status: "ready", validUntil: claims.validUntil, scope: claims.scope };
}

self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("message", event => {
  const reply = event.ports[0];
  if (!reply) return;
  event.waitUntil((async () => {
    try {
      if (event.data?.type === "CLEAR_LEASE") return reply.postMessage(await clearLease());
      if (event.data?.type === "SYNC_SUBJECT") return reply.postMessage(await syncSubject(event.data.subject));
      if (event.data?.type === "GET_STATUS") {
        const state = await validState();
        return reply.postMessage(state
          ? { status: "ready", validUntil: state.claims.validUntil, scope: state.claims.scope }
          : { status: "not-ready" });
      }
      if (event.data?.type === "INSTALL_LEASE" && event.source?.url?.startsWith(SCOPE.href)) {
        return reply.postMessage(await installLease(event.data.lease));
      }
      reply.postMessage({ status: "error" });
    } catch { reply.postMessage({ status: "error" }); }
  })());
});

function lockedPage() {
  const body = '<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ونتیلاتور · دسترسی آفلاین</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#081520;color:#e8f8f7;font:1rem/1.8 sans-serif}main{max-width:32rem;padding:2rem;text-align:center}a{color:#79e5dc}</style><main><h1>دسترسی آفلاین پایان یافته است</h1><p>برای تمدید دسترسی، به اینترنت وصل شوید و با حساب خود وارد شوید.</p><p lang="en" dir="ltr">Offline access has expired. Reconnect and sign in to renew it.</p><a href="/pages/account.html?next=%2Frespiratory%2Fventilator%2F">ورود به حساب · Sign in</a></main></html>';
  return new Response(body, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname) || !allowed.has(url.pathname)) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.redirected || [401, 403].includes(response.status)) await clearLease();
      return response;
    } catch {
      const state = await validState();
      if (state) {
        const cache = await caches.open(state.cacheName);
        const target = request.mode === "navigate" ? new URL("./", SCOPE) : request;
        const cached = await cache.match(target, { ignoreSearch: true });
        if (cached) return cached;
      }
      return request.mode === "navigate" ? lockedPage() : new Response("Offline access unavailable", { status: 503 });
    }
  })());
});
