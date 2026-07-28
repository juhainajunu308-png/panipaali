/* Dashboard page logic */

const TIPS = [
  '"I hear you" and "that sounds really tough" go a long way.',
  'Just being present is enough. You don\'t need solutions.',
  'Let them finish before responding. Silence is okay.',
  'Stay calm. Your calmness is contagious.',
  'Don\'t judge. Everyone is fighting a battle you know nothing about.',
];

document.addEventListener('DOMContentLoaded', () => {
  // Greeting
  const g = document.getElementById('greetingText');
  if (g) g.textContent = getGreeting();

  // User name
  const n = document.getElementById('userNameDisplay');
  if (n && STATE.user) n.textContent = STATE.user.name || 'Fren';

  // Credits
  const b = document.getElementById('balanceDisplay');
  if (b) b.textContent = `${STATE.credits} credits`;

  // Wallet balance
  const w = document.getElementById('walletBal');
  if (w) w.textContent = fmtMoney(STATE.wallet);

  // Stats from localStorage
  document.getElementById('totalCalls').textContent = localStorage.getItem('pp_calls') || '3';
  document.getElementById('totalMins').textContent = (localStorage.getItem('pp_mins') || '29') + 'm';
  document.getElementById('myRating').textContent = localStorage.getItem('pp_rating') || '4.8â­';

  // Listener tip rotation
  const tipEl = document.getElementById('listenerTip');
  if (tipEl) tipEl.textContent = TIPS[Math.floor(Math.random() * TIPS.length)];

  // Queue count animation
  animateQueueCount();

  // Check if this user is a listener by default
  if (STATE.role === 'listener') {
    document.getElementById('listenerToggle').checked = true;
    toggleListenerMode(document.getElementById('listenerToggle'));
  }

  // Simulate incoming call after 8s (listener mode demo)
  if (STATE.role === 'listener') {
    setTimeout(() => simulateIncomingCall(), 8000);
  }
});

function toggleListenerMode(toggle) {
  const callerHero = document.getElementById('callerHero');
  const listenerHero = document.getElementById('listenerHero');
  const status = document.getElementById('listenerStatus');
  if (toggle.checked) {
    callerHero.style.display = 'none';
    listenerHero.style.display = 'block';
    status.style.display = 'inline-flex';
    STATE.role = 'listener';
    showToast('ðŸŸ¢ You\'re now available to receive calls!', 'earn');
  } else {
    callerHero.style.display = 'block';
    listenerHero.style.display = 'none';
    status.style.display = 'none';
    STATE.role = 'caller';
    showToast('You\'re now in Caller mode', 'default');
    const icp = document.getElementById('incomingCallPreview');
    if (icp) icp.style.display = 'none';
  }
  saveState();
}

function selectListenerGender(gender, btn) {
  STATE.listenerGender = gender;
  saveState();
  document.querySelectorAll('.gender-select-btn').forEach(b => b.className = 'gender-select-btn');
  btn.className = 'gender-select-btn gender-select-btn--active';

  const label = { any: 'real human', male: 'male listener', female: 'female listener' };
  showToast(`Preference set: ${label[gender] || gender}`, 'default');
}

function animateQueueCount() {
  const el = document.getElementById('queueCount');
  if (!el) return;
  let count = 12;
  setInterval(() => {
    count = Math.max(5, count + Math.floor(Math.random() * 5) - 2);
    el.textContent = count;
  }, 3000);
}

function simulateIncomingCall() {
  const icp = document.getElementById('incomingCallPreview');
  if (!icp) return;
  if (document.getElementById('listenerToggle')?.checked) {
    icp.style.display = 'flex';
    showToast('ðŸ“ž Incoming call! Accept to start earning.', 'earn', 5000);
  }
}

function declineCall() {
  const icp = document.getElementById('incomingCallPreview');
  if (icp) icp.style.display = 'none';
  showToast('Call declined', 'default');
  // Simulate next call in a few seconds
  setTimeout(() => simulateIncomingCall(), 10000);
}

function showProfile() {
  showToast('Profile page coming soon!', 'gold');
}
