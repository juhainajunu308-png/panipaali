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
if (typeof firebase !== 'undefined' && !firebase.apps.length) {
  firebase.initializeApp(FIREBASE_CONFIG);
}

// Exported globals (used by all page scripts)
const DB   = (typeof firebase !== 'undefined') ? firebase.firestore() : null;
const AUTH = (typeof firebase !== 'undefined') ? firebase.auth() : null;

// ── Firestore helpers ──
const usersRef  = () => DB ? DB.collection('users') : null;
const callsRef  = () => DB ? DB.collection('calls') : null;
const txnsRef   = () => DB ? DB.collection('transactions') : null;
const presRef   = () => DB ? DB.collection('presence') : null;

// ── Auth state → single source of truth ──
let CURRENT_USER = null;
let USER_DOC     = null;

if (AUTH) {
  AUTH.onAuthStateChanged(async (fbUser) => {
    CURRENT_USER = fbUser;
    if (fbUser) {
      try {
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
            const cb = document.getElementById('currentBalance');
            if (cb) cb.textContent = STATE.credits;
            const bv = document.getElementById('balanceVal');
            if (bv) bv.textContent = STATE.credits;
            const wb = document.getElementById('walletBalance');
            if (wb && typeof fmtMoney === 'function') wb.textContent = fmtMoney(STATE.wallet);
          }
        }
        // Set online presence
        presRef().doc(fbUser.uid).set({
          isOnline: true, updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
        window.addEventListener('beforeunload', () => {
          presRef().doc(fbUser.uid).set({ isOnline: false }, { merge: true });
        });
      } catch (e) {
        console.warn('Firestore user fetch error:', e);
      }
    } else {
      USER_DOC = null;
      // Allow demo user state if available via localStorage
      if (typeof STATE !== 'undefined' && STATE.user) {
        // User logged in via local session demo mode
      }
    }
  });
}

// ── Firestore credit ops ──
async function deductCredits(uid, amount, callId) {
  if (!DB) return;
  const ref = usersRef().doc(uid);
  await DB.runTransaction(async tx => {
    const doc = await tx.get(ref);
    const cur = (doc.exists && doc.data().credits) ? doc.data().credits : 0;
    if (cur < amount) throw new Error('insufficient_credits');
    tx.update(ref, { credits: firebase.firestore.FieldValue.increment(-amount) });
    tx.set(txnsRef().doc(), {
      uid, type: 'call_debit', credits: -amount, callId,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  });
}

async function addEarnings(uid, amount, callId) {
  if (!DB) return;
  await usersRef().doc(uid).update({
    wallet: firebase.firestore.FieldValue.increment(amount)
  });
  await txnsRef().add({
    uid, type: 'call_earn', amount, callId,
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}

async function addCredits(uid, credits, razorpayId, price) {
  if (!DB) return;
  await usersRef().doc(uid).update({
    credits: firebase.firestore.FieldValue.increment(credits)
  });
  await txnsRef().add({
    uid, type: 'credit_purchase', credits, razorpayId, price,
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}
