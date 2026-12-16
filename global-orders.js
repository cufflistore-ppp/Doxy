/**
 * DOXY JOKI - Antrian & Admin Global (Firebase)
 * authDomain = firebaseapp.com (stabil). Login Google pakai GIS (tanpa redirect).
 */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCtjrrkTeXpCobS2z-7ykN8A9XpO0dPfx4",
  authDomain: "doxyjoki-5605a.firebaseapp.com",
  databaseURL: "https://doxyjoki-5605a-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "doxyjoki-5605a",
  storageBucket: "doxyjoki-5605a.firebasestorage.app",
  messagingSenderId: "356197387717",
  appId: "1:356197387717:web:1bb5526f11b54cb52c8fac",
  measurementId: "G-ZC0NC8C1TF"
};

/**
 * Web Client ID dari Google Cloud (bukan apiKey).
 * Cara ambil:
 * 1. https://console.cloud.google.com/apis/credentials?project=doxyjoki-5605a
 * 2. OAuth 2.0 Client IDs → "Web client (auto created by Google Service)"
 * 3. Copy Client ID (bentuk: xxxxx.apps.googleusercontent.com)
 * 4. Tempel di bawah
 *
 * JUGA di edit client itu (Google Cloud Console → OAuth client):
 * Authorized JavaScript origins → Add domain Vercel kamu, contoh:
 *   https://NAMA-SITE-KAMU.vercel.app
 * Authorized redirect URIs → Add:
 *   https://doxyjoki-5605a.firebaseapp.com/__/auth/handler
 *   https://NAMA-SITE-KAMU.vercel.app
 *
 * Firebase Console → Authentication → Settings → Authorized domains:
 *   Tambah juga domain Vercel (xxx.vercel.app)
 */
const GOOGLE_WEB_CLIENT_ID = "442340334430-h7utbdqjrscmn44ehmgd7unh3teaijrh.apps.googleusercontent.com";

const LOCAL_ORDERS_KEY = "voxyy_orders";
let _db = null;
let _ready = false;
let _listeners = [];
let _lastOrders = [];

function isGlobalConfigured() {
  return !!(
    FIREBASE_CONFIG.apiKey &&
    FIREBASE_CONFIG.apiKey.length > 10 &&
    FIREBASE_CONFIG.databaseURL &&
    String(FIREBASE_CONFIG.databaseURL).includes("http")
  );
}

function getLocalOrders() {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function setLocalOrders(orders) {
  try {
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders || []));
  } catch (e) {}
}


function normalizeOrderFields(order) {
  if (!order || typeof order !== "object") return order;
  const o = { ...order };
  // Keep one canonical field for the joki form while accepting older field names.
  o.nama = o.nama || o.customerName || o.name || "";
  o.wa = o.wa || o.whatsapp || o.nomorWa || o.nomor || "";
  o.formatJoki = o.formatJoki || o.format || o.catatan || o.detail || o.deskripsi || "";
  o.catatan = o.catatan || o.formatJoki || "";
  return o;
}

function stripMeta(order) {
  if (!order || typeof order !== "object") return order;
  const copy = { ...order };
  delete copy._id;
  return copy;
}

function statusScore(st) {
  const s = String(st || "").toLowerCase();
  if (s.includes("sukses") || s.includes("selesai")) return 3;
  if (s.includes("proses") || s.includes("verifikasi")) return 2;
  if (s.includes("belum")) return 1;
  return 0;
}

function mergeOrders(a, b) {
  const map = new Map();
  const absorb = (o) => {
    if (!o || !o.kode) return;
    const k = String(o.kode).toUpperCase();
    const prev = map.get(k);
    if (!prev) {
      map.set(k, { ...o });
      return;
    }
    const m = { ...prev, ...o };
    if (statusScore(prev.status) > statusScore(o.status)) m.status = prev.status;
    const ca = Number(prev.createdAt) || 0;
    const cb = Number(o.createdAt) || 0;
    m.createdAt = ca && cb ? Math.min(ca, cb) : ca || cb || Date.now();
    map.set(k, m);
  };
  (a || []).forEach(absorb);
  (b || []).forEach(absorb);
  return Array.from(map.values()).sort(
    (x, y) => (Number(y.createdAt) || 0) - (Number(x.createdAt) || 0)
  );
}

function kodeKey(kode) {
  return String(kode || "")
    .trim()
    .toUpperCase()
    .replace(/[.#$\[\]]/g, "_");
}

function initFirebase() {
  if (_ready) return true;
  if (!isGlobalConfigured()) return false;
  if (typeof firebase === "undefined") return false;
  try {
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    _db = firebase.database();
    _ready = true;
    _db.ref("orders").on(
      "value",
      (snap) => {
        const val = snap.val() || {};
        const list = Object.keys(val).map((k) => ({
          ...normalizeOrderFields(val[k]),
          _id: k,
          kode: val[k].kode || k
        }));
        list.sort(
          (a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)
        );
        _lastOrders = list;
        setLocalOrders(list.map(stripMeta));
        _listeners.forEach((fn) => {
          try {
            fn(list);
          } catch (e) {}
        });
      },
      (err) => console.error("[Voxyy] DB:", err)
    );
    return true;
  } catch (e) {
    console.error("[Voxyy] init:", e);
    return false;
  }
}

function onOrdersChange(fn) {
  if (typeof fn === "function") _listeners.push(fn);
  initFirebase();
  if (_lastOrders.length) {
    try {
      fn(_lastOrders);
    } catch (e) {}
  }
}

async function getOrders() {
  const local = getLocalOrders();
  if (!isGlobalConfigured()) return local;
  initFirebase();
  if (!_db) return local;
  if (_lastOrders.length) return mergeOrders(_lastOrders, local);
  try {
    const snap = await _db.ref("orders").once("value");
    const val = snap.val() || {};
    const list = Object.keys(val).map((k) => ({
      ...normalizeOrderFields(val[k]),
      _id: k,
      kode: val[k].kode || k
    }));
    list.sort(
      (a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)
    );
    _lastOrders = list;
    const merged = mergeOrders(list, local);
    setLocalOrders(merged.map(stripMeta));
    return merged;
  } catch (e) {
    return local;
  }
}

async function addOrder(order) {
  if (!order || !order.kode) return { ok: false };
  order = normalizeOrderFields(order);
  if (!order.createdAt) order.createdAt = Date.now();
  const local = getLocalOrders();
  const t = String(order.kode).toUpperCase();
  const li = local.findIndex(
    (o) => String(o.kode || "").toUpperCase() === t
  );
  if (li >= 0) local[li] = { ...local[li], ...stripMeta(order) };
  else local.unshift(stripMeta(order));
  setLocalOrders(local);
  if (!isGlobalConfigured()) return { ok: true, mode: "local" };
  initFirebase();
  if (!_db) return { ok: true, mode: "local" };
  try {
    await _db.ref("orders/" + kodeKey(order.kode)).set(stripMeta(order));
    return { ok: true, mode: "global" };
  } catch (e) {
    return { ok: false, mode: "local", error: String(e) };
  }
}

async function updateOrderByKode(kode, patch) {
  if (!kode) return { ok: false };
  const t = String(kode).trim().toUpperCase();
  let local = getLocalOrders();
  const li = local.findIndex(
    (o) => String(o.kode || "").toUpperCase() === t
  );
  if (li >= 0) {
    local[li] = { ...local[li], ...patch };
    setLocalOrders(local);
  }
  if (!isGlobalConfigured()) return { ok: li >= 0, mode: "local" };
  initFirebase();
  if (!_db) return { ok: li >= 0, mode: "local" };
  try {
    const ref = _db.ref("orders/" + kodeKey(kode));
    // Order sudah diketahui dari kode; jangan baca seluruh node dulu.
    // update() cukup satu request jaringan, jauh lebih cepat daripada once()+update().
    if (li >= 0) {
      await ref.update(patch);
    } else {
      // Fallback satu request jika order belum ada di cache lokal.
      await ref.set(stripMeta({ kode, createdAt: Date.now(), ...patch }));
    }
    return { ok: true, mode: "global" };
  } catch (e) {
    return { ok: li >= 0, mode: "local", error: String(e) };
  }
}

async function updateOrderByIndex(index, patch) {
  const orders = await getOrders();
  if (!orders[index]) return { ok: false, error: "not_found" };
  return updateOrderByKode(orders[index].kode, patch);
}

async function deleteOrderByKode(kode) {
  if (!kode) return { ok: false };
  const t = String(kode).trim().toUpperCase();
  setLocalOrders(
    getLocalOrders().filter((o) => String(o.kode || "").toUpperCase() !== t)
  );
  if (!isGlobalConfigured()) return { ok: true, mode: "local" };
  initFirebase();
  if (!_db) return { ok: true, mode: "local" };
  try {
    await _db.ref("orders/" + kodeKey(kode)).remove();
    return { ok: true, mode: "global" };
  } catch (e) {
    return { ok: true, mode: "local", error: String(e) };
  }
}

async function deleteOrderByIndex(index) {
  const orders = await getOrders();
  if (!orders[index]) return { ok: false };
  return deleteOrderByKode(orders[index].kode);
}

async function saveOrders(orders) {
  const list = Array.isArray(orders) ? orders : [];
  setLocalOrders(list.map(stripMeta));
  for (const o of list) {
    if (o && o.kode) {
      try {
        await addOrder(o);
      } catch (e) {}
    }
  }
  return { ok: true };
}

function findOrderByKodeInList(orders, kode) {
  if (!kode) return null;
  const t = String(kode).trim().toUpperCase();
  return (
    (orders || []).find((o) => String(o.kode || "").toUpperCase() === t) ||
    null
  );
}

window.VoxyyOrders = {
  isGlobalConfigured,
  getOrders,
  saveOrders,
  addOrder,
  updateOrderByKode,
  updateOrderByIndex,
  deleteOrderByIndex,
  deleteOrderByKode,
  findOrderByKodeInList,
  normalizeOrderFields,
  getLocalOrders,
  setLocalOrders,
  onOrdersChange,
  initFirebase,
  FIREBASE_CONFIG,
  GOOGLE_WEB_CLIENT_ID
};
