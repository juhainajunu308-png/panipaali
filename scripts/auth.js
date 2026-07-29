/* Auth page logic — Integrated with Firebase Auth & Firestore */

let currentRole = getParam('role') || STATE.role || 'caller';
let currentMode = getParam('mode') || 'signup';
let selectedGender = null;
let authMethod = 'email';

document.addEventListener('DOMContentLoaded', () => {
  setMode(currentMode);
  setRole(currentRole);

  // Auto-rotate brand taglines
  let tagIdx = 0;
  setInterval(() => {
    tagIdx = (tagIdx + 1) % 3;
    showTag(tagIdx);
  }, 4000);
});

function showTag(i) {
  [0, 1, 2].forEach(j => {
    const t = document.getElementById('tag' + j);
    const d = document.getElementById('dot' + j);
    if (t) t.className = 'brand-tagline' + (j === i ? ' brand-tagline--active' : '');
    if (d) d.className = 'brand-dot' + (j === i ? ' brand-dot--active' : '');
  });
}

function setMode(mode) {
  currentMode = mode;
  const sf = document.getElementById('signupForm');
  const lf = document.getElementById('loginForm');
  const st = document.getElementById('signupTab');
  const lt = document.getElementById('loginTab');
  if (!sf) return;
  if (mode === 'signup') {
    sf.style.display = 'flex';
    lf.style.display = 'none';
    st.className = 'auth-tab auth-tab--active';
    lt.className = 'auth-tab';
  } else {
    sf.style.display = 'none';
    lf.style.display = 'flex';
    st.className = 'auth-tab';
    lt.className = 'auth-tab auth-tab--active';
  }
}

function setRole(role) {
  currentRole = role;
  const cb = document.getElementById('callerRoleBtn');
  const lb = document.getElementById('listenerRoleBtn');
  if (!cb) return;
  if (role === 'caller') {
    cb.className = 'role-btn role-btn--active';
    lb.className = 'role-btn';
  } else {
    cb.className = 'role-btn';
    lb.className = 'role-btn role-btn--active';
  }
}

function setAuthMethod(method, formType = 'signup') {
  authMethod = method;
  if (formType === 'signup') {
    const ef = document.getElementById('emailFields');
    const pf = document.getElementById('phoneFields');
    const et = document.getElementById('emailMethodTab');
    const pt = document.getElementById('phoneMethodTab');
    if (method === 'email') {
      ef.style.display = 'block'; pf.style.display = 'none';
      et.className = 'auth-method-tab auth-method-tab--active';
      pt.className = 'auth-method-tab';
    } else {
      ef.style.display = 'none'; pf.style.display = 'block';
      et.className = 'auth-method-tab';
      pt.className = 'auth-method-tab auth-method-tab--active';
    }
  } else {
    const ef = document.getElementById('emailFieldsLogin');
    const pf = document.getElementById('phoneFieldsLogin');
    const et = document.getElementById('emailMethodTabLogin');
    const pt = document.getElementById('phoneMethodTabLogin');
    if (method === 'email') {
      ef.style.display = 'block'; pf.style.display = 'none';
      et.className = 'auth-method-tab auth-method-tab--active';
      pt.className = 'auth-method-tab';
    } else {
      ef.style.display = 'none'; pf.style.display = 'block';
      et.className = 'auth-method-tab';
      pt.className = 'auth-method-tab auth-method-tab--active';
    }
  }
}

function selectGender(btn, gender) {
  selectedGender = gender;
  document.querySelectorAll('.gender-pill').forEach(b => b.className = 'gender-pill');
  btn.className = 'gender-pill gender-pill--active';
}

function togglePass(inputId, btn) {
  const inp = document.getElementById(inputId);
  if (!inp) return;
  inp.type = inp.type === 'password' ? 'text' : 'password';
  btn.textContent = inp.type === 'password' ? '👁' : '🙈';
}

async function handleSignup(e) {
  e.preventDefault();
  const nickname = document.getElementById('signupName')?.value.trim();
  let email = document.getElementById('signupEmail')?.value.trim();
  const phone = document.getElementById('signupPhone')?.value.trim();
  const pass = document.getElementById('signupPass')?.value;

  if (!nickname) { showToast('Enter a public nickname', 'fire'); return; }
  if (!selectedGender) { showToast('Select your gender', 'fire'); return; }

  if (!email && phone) {
    // Generate clean internal auth email for phone user
    email = `91${phone.replace(/\D/g, '')}@panipaali.app`;
  }

  if (!email || !pass) { showToast('Please enter your phone/email & password', 'fire'); return; }

  const btn = document.getElementById('signupBtn');
  if (btn) { btn.textContent = '⏳ Creating account...'; btn.disabled = true; }

  try {
    const cred = await AUTH.createUserWithEmailAndPassword(email, pass);
    const user = cred.user;
    
    // Update profile display name with Nickname
    await user.updateProfile({ displayName: nickname });

    // Store user document in Firestore with nickname & privacy setting
    await usersRef().doc(user.uid).set({
      name: nickname,
      nickname: nickname,
      email: email,
      phone: phone || '',
      role: currentRole,
      gender: selectedGender,
      credits: 250, // 250 welcome credits
      wallet: 0,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    STATE.user = { name: nickname, nickname: nickname, uid: user.uid };
    STATE.role = currentRole;
    STATE.credits = 250;
    saveState();

    showToast(`Welcome, ${nickname}! 🎉`, 'earn');
    setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
  } catch (err) {
    if (btn) { btn.textContent = 'Create My Account 🚀'; btn.disabled = false; }
    showToast(err.message || 'Signup failed', 'fire');
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail')?.value.trim();
  const pass = document.getElementById('loginPass')?.value;

  if (!email || !pass) { showToast('Please enter email & password', 'fire'); return; }

  const btn = e.target.querySelector('button[type="submit"]');
  if (btn) { btn.textContent = '⏳ Logging in...'; btn.disabled = true; }

  try {
    const cred = await AUTH.signInWithEmailAndPassword(email, pass);
    const user = cred.user;

    // Fetch user doc
    const snap = await usersRef().doc(user.uid).get();
    if (snap.exists) {
      const data = snap.data();
      STATE.user = { name: data.name || user.displayName || 'User', uid: user.uid };
      STATE.credits = data.credits || 0;
      STATE.wallet = data.wallet || 0;
      STATE.role = data.role || currentRole;
    } else {
      STATE.user = { name: user.displayName || 'User', uid: user.uid };
    }
    saveState();

    showToast('Welcome back! 🔥', 'earn');
    setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
  } catch (err) {
    if (btn) { btn.textContent = 'Log Me In 🔥'; btn.disabled = false; }
    showToast(err.message || 'Login failed', 'fire');
  }
}

async function googleAuth() {
  const provider = new firebase.auth.GoogleAuthProvider();
  try {
    const result = await AUTH.signInWithPopup(provider);
    const user = result.user;

    const userDocRef = usersRef().doc(user.uid);
    const snap = await userDocRef.get();

    if (!snap.exists) {
      await userDocRef.set({
        name: user.displayName || 'User',
        email: user.email,
        role: currentRole,
        gender: selectedGender || 'any',
        credits: 250,
        wallet: 0,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      STATE.credits = 250;
    } else {
      const data = snap.data();
      STATE.credits = data.credits || 0;
      STATE.wallet = data.wallet || 0;
    }

    STATE.user = { name: user.displayName || 'User', uid: user.uid };
    STATE.role = currentRole;
    saveState();

    showToast(`Welcome, ${user.displayName}! 🎉`, 'earn');
    setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
  } catch (err) {
    showToast(err.message || 'Google Auth failed', 'fire');
  }
}
