/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   Panipaali â€” Shared App Logic v2
   Mobile-first, touch-optimized
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */

// â”€â”€ State â”€â”€
const STATE = {
  user:           JSON.parse(localStorage.getItem('pp_user') || 'null'),
  credits:        parseInt(localStorage.getItem('pp_credits') || '250'),
  wallet:         parseFloat(localStorage.getItem('pp_wallet') || '84'),
  role:           localStorage.getItem('pp_role') || 'caller',
  listenerGender: localStorage.getItem('pp_gender') || 'any',
};

function saveState() {
  localStorage.setItem('pp_credits', STATE.credits);
  localStorage.setItem('pp_wallet', STATE.wallet);
  localStorage.setItem('pp_role', STATE.role);
  localStorage.setItem('pp_gender', STATE.listenerGender);
}

// â”€â”€ Toast â€” slide up from bottom â”€â”€
function showToast(msg, type = 'default', dur = 3000) {
  const c = document.getElementById('toastContainer');
  if (!c) return;
  const t = document.createElement('div');
  t.className = 'toast';
  const borders = { fire: 'rgba(255,45,85,0.4)', earn: 'rgba(6,214,160,0.4)', gold: 'rgba(255,214,10,0.4)' };
  if (borders[type]) t.style.borderColor = borders[type];
  t.textContent = msg;
  c.appendChild(t);
  // Auto dismiss with fade out
  setTimeout(() => {
    t.style.opacity = '0';
    t.style.transform = 'translateY(8px)';
    t.style.transition = 'all 0.25s ease';
    setTimeout(() => t.remove(), 280);
  }, dur - 280);
}

// â”€â”€ Ripple effect â”€â”€
function addRipple(e) {
  const btn = e.currentTarget;
  if (!btn.classList.contains('ripple-host')) return;
  const rect = btn.getBoundingClientRect();
  const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
  const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
  const size = Math.max(rect.width, rect.height) * 2;
  const ripple = document.createElement('span');
  ripple.className = 'ripple-wave';
  ripple.style.cssText = `width:${size}px;height:${size}px;left:${x - size/2}px;top:${y - size/2}px`;
  btn.appendChild(ripple);
  setTimeout(() => ripple.remove(), 700);
}
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.ripple-host').forEach(el => {
    el.addEventListener('touchstart', addRipple, { passive: true });
    el.addEventListener('mousedown', addRipple);
  });
});

// â”€â”€ URL params â”€â”€
function getParam(k) {
  return new URLSearchParams(window.location.search).get(k);
}

// â”€â”€ Greeting â”€â”€
function getGreeting() {
  const h = new Date().getHours();
  if (h < 5)  return 'Up late? ðŸŒ™';
  if (h < 12) return 'Good morning ðŸŒ…';
  if (h < 17) return 'Good afternoon â˜€ï¸';
  if (h < 21) return 'Good evening ðŸŒ†';
  return 'Good night ðŸŒ™';
}

// â”€â”€ Format â”€â”€
function fmtTime(s) {
  const m = Math.floor(s / 60).toString().padStart(2, '0');
  return `${m}:${(s % 60).toString().padStart(2, '0')}`;
}
function fmtMoney(v) { return `â‚¹${v.toFixed(2)}`; }

// â”€â”€ Prevent iOS double-tap zoom on buttons â”€â”€
document.addEventListener('touchend', e => {
  if (e.target.closest('button, a, .btn')) e.preventDefault();
}, { passive: false });

// â”€â”€ Init â”€â”€
document.addEventListener('DOMContentLoaded', () => {
  const roleParam = getParam('role');
  if (roleParam === 'caller' || roleParam === 'listener') {
    STATE.role = roleParam; saveState();
  }

  const creditDisplay = document.getElementById('creditDisplay');
  if (creditDisplay) creditDisplay.textContent = STATE.credits;

  const navAvatar = document.getElementById('navAvatar');
  if (navAvatar && STATE.user) {
    navAvatar.textContent = (STATE.user.name || 'A')[0].toUpperCase();
  }

  // Mark active bottom nav item
  const path = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.bottom-nav__item').forEach(el => {
    const href = el.getAttribute('href') || '';
    if (href && path.includes(href.replace('.html', ''))) {
      el.classList.add('bottom-nav__item--active');
    }
  });

  // Add haptic class to all btns
  document.querySelectorAll('.btn').forEach(b => {
    if (!b.classList.contains('ripple-host')) b.classList.add('btn--haptic');
  });
});

// â”€â”€ Smooth anchor scroll â”€â”€
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const target = document.querySelector(a.getAttribute('href'));
  if (target) {
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
});
