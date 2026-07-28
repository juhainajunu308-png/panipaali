/* Match page logic */

const LISTENERS = [
  { name: 'Riya', avatar: 'R', gender: 'female', rating: 4.9, calls: '1.2k', quote: '"I\'m here to listen. Take your time." 💙', tags: ['Fast responder', 'Verified listener'] },
  { name: 'Sneha', avatar: 'S', gender: 'female', rating: 4.8, calls: '2.4k', quote: '"Tell me everything. I\'ve got all the time in the world." 🌙', tags: ['Empathetic', 'Calm voice'] },
  { name: 'Amit', avatar: 'A', gender: 'male', rating: 4.7, calls: '890', quote: '"Let it out. No judgment here." 🤝', tags: ['Patient', 'Good listener'] },
  { name: 'Karan', avatar: 'K', gender: 'male', rating: 4.9, calls: '3.1k', quote: '"I\'ve heard it all. You\'re safe to vent." 💪', tags: ['Verified listener', 'Top rated'] },
  { name: 'Maya', avatar: 'M', gender: 'female', rating: 4.6, calls: '560', quote: '"Everyone needs someone to listen. I\'m that someone." ✨', tags: ['Kind', 'Helpful'] },
];

let timerInterval = null;
let timerSec = 0;
let matchTimeout = null;
let precallDone = false;

// Pre-call popup controls
function toggleConnectReady(checkbox) {
  const btn = document.getElementById('precallProceedBtn');
  if (btn) { btn.disabled = !checkbox.checked; }
}

function dismissPrecall() {
  const ov = document.getElementById('precallOverlay');
  if (ov) {
    ov.style.animation = 'none';
    ov.style.opacity = '0';
    ov.style.transition = 'opacity 0.3s ease';
    setTimeout(() => { ov.style.display = 'none'; }, 320);
  }
  precallDone = true;
  startMatchTimer();
  const delay = 3000 + Math.random() * 2000;
  matchTimeout = setTimeout(showMatch, delay);
}

document.addEventListener('DOMContentLoaded', () => {
  const gender = STATE.listenerGender;
  const label = { any: 'a real human', male: 'a male listener', female: 'a female listener' };
  const el = document.getElementById('matchGenderLabel');
  if (el) el.textContent = label[gender] || 'a real human';
  // Popup shown on load — match only starts after user agrees
});

function startMatchTimer() {
  const el = document.getElementById('matchTimer');
  timerInterval = setInterval(() => {
    timerSec++;
    if (el) el.textContent = `${Math.floor(timerSec / 60)}:${(timerSec % 60).toString().padStart(2, '0')}`;
  }, 1000);
}

function showMatch() {
  clearInterval(timerInterval);

  // Pick listener matching gender preference
  const gender = STATE.listenerGender;
  const pool = gender === 'any' ? LISTENERS : LISTENERS.filter(l => l.gender === gender);
  const listener = pool[Math.floor(Math.random() * pool.length)] || LISTENERS[0];

  // Store matched listener for call page
  localStorage.setItem('pp_matched', JSON.stringify(listener));

  // Populate matched card
  document.getElementById('matchedAvatar').textContent = listener.avatar;
  document.getElementById('matchedName').textContent = listener.name;
  document.getElementById('matchedQuote').textContent = listener.quote;

  // Show matched stage
  document.getElementById('stageSearching').style.display = 'none';
  document.getElementById('stageMatched').style.display = 'flex';

  // Confetti burst
  spawnConfetti();
  showToast(`âœ… Matched with ${listener.name}!`, 'earn');
}

function rematch() {
  document.getElementById('stageSearching').style.display = 'flex';
  document.getElementById('stageMatched').style.display = 'none';
  timerSec = 0;
  startMatchTimer();
  const delay = 2000 + Math.random() * 2000;
  clearTimeout(matchTimeout);
  matchTimeout = setTimeout(showMatch, delay);
}

function spawnConfetti() {
  const wrap = document.getElementById('confettiWrap');
  if (!wrap) return;
  const colors = ['#ff2d55', '#06d6a0', '#ffd60a', '#7c3aed', '#ff6b35'];
  for (let i = 0; i < 40; i++) {
    const dot = document.createElement('div');
    dot.style.cssText = `
      position:fixed;
      width:${6 + Math.random() * 6}px;
      height:${6 + Math.random() * 6}px;
      background:${colors[Math.floor(Math.random() * colors.length)]};
      border-radius:${Math.random() > 0.5 ? '50%' : '2px'};
      left:${Math.random() * 100}%;
      top:${-10 + Math.random() * 20}px;
      opacity:1;
      pointer-events:none;
      z-index:999;
      animation: confetti-fall ${1.5 + Math.random() * 1.5}s linear ${Math.random() * 0.5}s forwards;
    `;
    document.body.appendChild(dot);
    setTimeout(() => dot.remove(), 3000);
  }

  // Inject keyframes if not present
  if (!document.getElementById('confettiKF')) {
    const s = document.createElement('style');
    s.id = 'confettiKF';
    s.textContent = `
      @keyframes confetti-fall {
        to { transform: translateY(100vh) rotate(${360 + Math.random() * 720}deg); opacity: 0; }
      }
    `;
    document.head.appendChild(s);
  }
}
