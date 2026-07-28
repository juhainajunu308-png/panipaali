/* ═══════════════════════════════════════════
   Panipaali — Firebase Config + Init
   Using compat SDK (no bundler needed)
═══════════════════════════════════════════ */

const FIREBASE_CONFIG = {
  apiKey:            "AIzaSyB0iYeJmcE4nweaYjOb7VTItw8v4ihDA2c",
  authDomain:        "panipaali-8b59c.firebaseapp.com",
  projectId:         "panipaali-8b59c",
  storageBucket:     "panipaali-8b59c.firebasestorage.app",
  messagingSenderId: "1497396008",
  appId:             "1:1497396008:web:6f857296c7dd7257ee961d",
  measurementId:     "G-C7EQNNSPF6"
};

// Initialize
firebase.initializeApp(FIREBASE_CONFIG);

// Exported globals (used by all page scripts)
const DB   = firebase.firestore();
const AUTH = firebase.auth();

// ── Firestore helpers ──
const usersRef  = () => DB.collection('users');
const callsRef  = () => DB.collection('calls');
const txnsRef   = () => DB.collection('transactions');
const presRef   = () => DB.collection('presence');

// ── Auth state → single source of truth ──
let CURRENT_USER = null;
let USER_DOC     = null;

AUTH.onAuthStateChanged(async (fbUser) => {
  CURRENT_USER = fbUser;
  if (fbUser) {
    const snap = await usersRef().doc(fbUser.uid).get();
    if (snap.exists) {
      USER_DOC = snap.data();
      // Sync to local state
      if (typeof STATE !== 'undefined') {
        STATE.credits = USER_DOC.credits || 0;
        STATE.wallet  = USER_DOC.wallet  || 0;
        STATE.role    = USER_DOC.role    || 'caller';
        STATE.user    = { name: USER_DOC.name, uid: fbUser.uid };
        // Update UI if elements already rendered
        const cd = document.getElementById('creditDisplay');
        if (cd) cd.textContent = STATE.credits;
      }
    }
    // Set online presence
    presRef().doc(fbUser.uid).set({
      isOnline: true, updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    window.addEventListener('beforeunload', () => {
      presRef().doc(fbUser.uid).set({ isOnline: false }, { merge: true });
    });
  } else {
    USER_DOC = null;
    // Guard non-public pages
    const page = location.pathname.split('/').pop() || '';
    const pub = ['index.html', 'auth.html', 'terms.html', 'privacy.html', ''];
    if (!pub.some(p => page === p || page === '')) {
      location.href = 'auth.html';
    }
  }
});

// ── Firestore credit ops ──
async function deductCredits(uid, amount, callId) {
  const ref = usersRef().doc(uid);
  await DB.runTransaction(async tx => {
    const doc = await tx.get(ref);
    const cur = doc.data().credits || 0;
    if (cur < amount) throw new Error('insufficient_credits');
    tx.update(ref, { credits: firebase.firestore.FieldValue.increment(-amount) });
    tx.set(txnsRef().doc(), {
      uid, type: 'call_debit', credits: -amount, callId,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  });
}

async function addEarnings(uid, amount, callId) {
  await usersRef().doc(uid).update({
    wallet: firebase.firestore.FieldValue.increment(amount)
  });
  await txnsRef().add({
    uid, type: 'call_earn', amount, callId,
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}

async function addCredits(uid, credits, razorpayId, price) {
  await usersRef().doc(uid).update({
    credits: firebase.firestore.FieldValue.increment(credits)
  });
  await txnsRef().add({
    uid, type: 'credit_purchase', credits, razorpayId, price,
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}
