// Firebase Free (Spark Plan) Bridge with automatic LocalStorage fallback
// Works smoothly on GitHub Pages without any build tool or server.

const FIREBASE_STORAGE_KEY = 'smm_firebase_config_override';

function loadConfig() {
  try {
    const saved = localStorage.getItem(FIREBASE_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.apiKey && parsed.projectId) return parsed;
    }
  } catch (e) {
    console.warn('Invalid saved Firebase config override', e);
  }
  const cfg = window.FIREBASE_CONFIG || {};
  if (cfg.apiKey && cfg.projectId) return cfg;
  return null;
}

const state = {
  enabled: false,
  db: null,
  auth: null,
  sdk: null,
  projectId: ''
};

window.SMMCloud = {
  isEnabled: () => state.enabled,
  getProjectId: () => state.projectId,
  saveConfigOverride(cfg) {
    if (cfg && cfg.apiKey && cfg.projectId) {
      localStorage.setItem(FIREBASE_STORAGE_KEY, JSON.stringify(cfg));
    } else {
      localStorage.removeItem(FIREBASE_STORAGE_KEY);
    }
  },
  getConfigOverride() {
    try {
      const raw = localStorage.getItem(FIREBASE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  async saveOrder(order) {
    if (!state.enabled) return false;
    const { doc, setDoc } = state.sdk.firestore;
    await setDoc(doc(state.db, 'orders', order.orderId), {
      orderId: order.orderId,
      customerName: order.customerName,
      phone: order.phone,
      email: order.email || '',
      items: order.items,
      total: Number(order.total),
      discount: Number(order.discount || 0),
      paymentMethod: order.paymentMethod,
      senderNumber: order.senderNumber || '',
      trxId: order.trxId,
      status: 'pending',
      createdAt: new Date(order.createdAt || Date.now()),
      userId: state.auth.currentUser ? state.auth.currentUser.uid : null
    });
    return true;
  },
  async updateOrderStatus(orderId, status) {
    if (!state.enabled) return false;
    const { doc, updateDoc } = state.sdk.firestore;
    await updateDoc(doc(state.db, 'orders', orderId), { status });
    return true;
  },
  async deleteOrder(orderId) {
    if (!state.enabled) return false;
    const { doc, deleteDoc } = state.sdk.firestore;
    await deleteDoc(doc(state.db, 'orders', orderId));
    return true;
  },
  async fetchOrders() {
    if (!state.enabled) return null;
    const { collection, getDocs } = state.sdk.firestore;
    const snap = await getDocs(collection(state.db, 'orders'));
    return snap.docs.map((d) => ({ ...d.data(), orderId: d.id }));
  },
  async saveMessage(msg) {
    if (!state.enabled) return false;
    const { collection, addDoc } = state.sdk.firestore;
    await addDoc(collection(state.db, 'messages'), {
      name: msg.name,
      phone: msg.phone,
      message: msg.message,
      createdAt: new Date()
    });
    return true;
  },
  async saveRefill(refill) {
    if (!state.enabled) return false;
    const { collection, addDoc } = state.sdk.firestore;
    await addDoc(collection(state.db, 'refills'), {
      orderId: refill.orderId,
      phone: refill.phone,
      reason: refill.reason,
      status: 'pending',
      createdAt: new Date()
    });
    return true;
  },
  async signInAdmin(email, password) {
    if (!state.enabled) return null;
    const { signInWithEmailAndPassword } = state.sdk.auth;
    const cred = await signInWithEmailAndPassword(state.auth, email, password);
    return cred.user;
  },
  async signOutAdmin() {
    if (!state.enabled) return;
    const { signOut } = state.sdk.auth;
    await signOut(state.auth);
  },
  async saveSettings(settings) {
    if (!state.enabled) return false;
    const { doc, setDoc } = state.sdk.firestore;
    await setDoc(doc(state.db, 'settings', 'storefront'), {
      siteName: settings.siteName,
      phone: settings.phone,
      whatsapp: settings.whatsapp,
      bkash: settings.bkash,
      nagad: settings.nagad,
      rocket: settings.rocket,
      officeAddress: settings.officeAddress,
      hours: settings.hours
    }, { merge: true });
    return true;
  }
};

async function initFirebase() {
  const cfg = loadConfig();
  if (!cfg) {
    window.dispatchEvent(new CustomEvent('smm-cloud-ready', { detail: { enabled: false } }));
    return;
  }
  try {
    const appMod = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js');
    const fsMod = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');
    const authMod = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js');
    const app = appMod.initializeApp(cfg);
    state.db = fsMod.getFirestore(app);
    state.auth = authMod.getAuth(app);
    state.sdk = { app: appMod, firestore: fsMod, auth: authMod };
    state.enabled = true;
    state.projectId = cfg.projectId;
    window.dispatchEvent(new CustomEvent('smm-cloud-ready', { detail: { enabled: true, projectId: cfg.projectId } }));
  } catch (err) {
    console.warn('Firebase init failed, staying in local mode:', err);
    window.dispatchEvent(new CustomEvent('smm-cloud-ready', { detail: { enabled: false } }));
  }
}

initFirebase();
