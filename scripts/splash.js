/* ═══════════════════════════════════════════
   Panipaali — Splash Screen Logic
═══════════════════════════════════════════ */

(function () {
  // Don't re-show splash if user has already seen it this session
  // (only show on first page load, not on back-navigation)
  const SPLASH_KEY = 'pp_splashed';
  const alreadySeen = sessionStorage.getItem(SPLASH_KEY);

  // Build and inject splash DOM immediately (before DOMContentLoaded)
  const splash = document.createElement('div');
  splash.id = 'appSplash';
  splash.className = 'splash';
  splash.innerHTML = `
    <div class="splash__orb splash__orb--1"></div>
    <div class="splash__orb splash__orb--2"></div>
    <div class="splash__orb splash__orb--3"></div>
    <div class="splash__grid"></div>
    <div class="splash__particles" id="splashParticles"></div>

    <div class="splash__center">
      <div class="splash__rings">
        <div class="splash__ring splash__ring--1"></div>
        <div class="splash__ring splash__ring--2"></div>
        <div class="splash__ring splash__ring--3"></div>
        <div class="splash__icon">😤</div>
      </div>

      <div class="splash__logo">
        <span class="pp-fire">Pani</span><span class="pp-cyan">paali</span>
      </div>
      <div class="splash__tag">Vent · Earn · Chill</div>

      <div class="splash__bar-wrap">
        <div class="splash__bar"></div>
      </div>
    </div>
  `;

  // Skip splash if already seen this session
  if (alreadySeen) {
    splash.style.display = 'none';
  }

  // Insert before body content
  if (document.body) {
    document.body.insertBefore(splash, document.body.firstChild);
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      document.body.insertBefore(splash, document.body.firstChild);
    });
  }

  // Spawn floating particles
  function spawnParticles() {
    const container = document.getElementById('splashParticles');
    if (!container) return;

    const colors = ['#ff2d55', '#7c3aed', '#06d6a0', '#ffd60a', '#ff6b35', '#a855f7'];
    const count = 18;

    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'splash__particle';
      const size = 3 + Math.random() * 6;
      const left = Math.random() * 100;
      const dur = 3 + Math.random() * 4;
      const delay = Math.random() * 3;
      const color = colors[Math.floor(Math.random() * colors.length)];

      p.style.cssText = `
        width: ${size}px;
        height: ${size}px;
        left: ${left}%;
        bottom: -20px;
        background: ${color};
        box-shadow: 0 0 ${size * 2}px ${color};
        animation-duration: ${dur}s;
        animation-delay: ${delay}s;
      `;
      container.appendChild(p);
    }
  }

  // Dismiss splash
  function dismissSplash() {
    if (!splash || splash.style.display === 'none') return;
    splash.classList.add('splash--exit');
    sessionStorage.setItem(SPLASH_KEY, '1');

    setTimeout(() => {
      splash.style.display = 'none';
      // Reveal content
      document.querySelectorAll('.splash-content').forEach(el => {
        el.style.opacity = '1';
      });
    }, 600);
  }

  // Auto dismiss after bar completes (≈ 2.9s from load)
  if (!alreadySeen) {
    spawnParticles();

    // Tap / click to skip
    splash.addEventListener('click', dismissSplash);
    splash.addEventListener('touchstart', dismissSplash, { passive: true });

    // Auto dismiss
    setTimeout(dismissSplash, 2900);
  }

  // Icon emoji cycling for fun
  const EMOJIS = ['😤', '😭', '😡', '😞', '🎧', '💰', '✨', '🔥'];
  let ei = 0;
  const iconEl = splash.querySelector('.splash__icon');
  const emojiInterval = setInterval(() => {
    if (!iconEl || splash.classList.contains('splash--exit')) {
      clearInterval(emojiInterval);
      return;
    }
    ei = (ei + 1) % EMOJIS.length;
    iconEl.style.transform = 'scale(0.8) rotate(-5deg)';
    iconEl.style.transition = 'transform 0.15s ease';
    setTimeout(() => {
      if (iconEl) {
        iconEl.textContent = EMOJIS[ei];
        iconEl.style.transform = 'scale(1) rotate(0deg)';
      }
    }, 150);
  }, 380);

})();
