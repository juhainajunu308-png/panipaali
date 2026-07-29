/* Call page logic */

let callSec = 0;
let callInterval = null;
let isMuted = false;
let isSpeakerOff = false;
let currentMood = 'better';
let selectedRating = 0;
let earnedThisCall = 0;
let isListenerMode = false;
let videoState = 'off'; // off | pending | active

// Crisis keywords (simple client-side demo — server-side in production)
const CRISIS_KEYWORDS = ['kill myself', 'suicide', 'end my life', 'want to die', 'self harm'];

// ── Video Upgrade (mutual consent) ──
function requestVideoUpgrade() {
  const btn = document.getElementById('videoUpgradeBtn');
  if (videoState === 'off') {
    videoState = 'pending';
    btn.classList.add('pending');
    btn.innerHTML = '⏳ Waiting for listener to accept...';
    showToast('📹 Video request sent — waiting for listener', 'gold', 4000);

    // Simulate listener response (50% accept, 50% decline) after 3–5s
    setTimeout(() => {
      const accepted = Math.random() > 0.5;
      if (accepted) {
        acceptVideo();
      } else {
        declineVideo();
      }
    }, 3000 + Math.random() * 2000);

  } else if (videoState === 'active') {
    // Turn off video
    videoState = 'off';
    btn.classList.remove('active');
    btn.innerHTML = '📹 Upgrade to Video Call — Free';
    document.getElementById('videoWrap').classList.remove('active');
    showToast('Video turned off', 'default', 2000);
  }
}

function acceptVideo() {
  videoState = 'active';
  const btn = document.getElementById('videoUpgradeBtn');
  btn.classList.remove('pending');
  btn.classList.add('active');
  btn.innerHTML = '📹 Video Active — Tap to Stop';
  document.getElementById('videoWrap').classList.add('active');
  // Hide request toast
  const rt = document.getElementById('videoRequestToast');
  if (rt) rt.classList.add('hidden');
  showToast('🎉 Video call started!', 'earn', 3000);
}

function declineVideo() {
  videoState = 'off';
  const btn = document.getElementById('videoUpgradeBtn');
  btn.classList.remove('pending');
  btn.innerHTML = '📹 Upgrade to Video Call — Free';
  const rt = document.getElementById('videoRequestToast');
  if (rt) rt.classList.add('hidden');
  showToast('Video declined by listener', 'default', 2500);
}

// Listener receives video request — show notification
function showVideoRequest() {
  const rt = document.getElementById('videoRequestToast');
  if (rt) rt.classList.remove('hidden');
}



document.addEventListener('DOMContentLoaded', () => {
  const mode = getParam('mode') || 'caller';
  isListenerMode = mode === 'listener';

  // Load matched listener
  let listener = null;
  try { listener = JSON.parse(localStorage.getItem('pp_matched')); } catch(e) {}

  if (isListenerMode) {
    // Listener sees caller as anonymous nickname
    document.getElementById('remoteAvatar').textContent = '😤';
    document.getElementById('remoteName').textContent = 'AnonVenter';
    document.getElementById('remoteRole').innerHTML = '<div class="badge badge--fire">😤 Venting</div>';
    document.getElementById('localAvatar').style.background = 'var(--grad-earn)';
    document.getElementById('localAvatar').textContent = (STATE.user?.nickname || STATE.user?.name || 'Y')[0];
    document.getElementById('localRole').innerHTML = '<div class="badge badge--cyan">🎧 Listening</div>';
    document.getElementById('moodTrack').style.display = 'none';
    document.getElementById('earningsTicker').style.display = 'flex';
    document.getElementById('burnMode').textContent = '+5/min';
    document.getElementById('callCreditBurn').style.background = 'rgba(6,214,160,0.1)';
    document.getElementById('callCreditBurn').style.borderColor = 'rgba(6,214,160,0.25)';
    document.getElementById('callCreditBurn').style.color = 'var(--cyan)';
  } else {
    // Caller sees listener nickname
    if (listener) {
      document.getElementById('remoteAvatar').textContent = listener.avatar;
      document.getElementById('remoteName').textContent = listener.name;
    }
    document.getElementById('localAvatar').textContent = (STATE.user?.nickname || STATE.user?.name || 'A')[0];
  }

  // Ring animation on remote
  setTimeout(() => {
    document.querySelector('.call-participant__ring-inner')?.remove();
    showToast('🟢 Call connected!', 'earn');
    startCallTimer();
  }, 1500);
});

function startCallTimer() {
  callInterval = setInterval(() => {
    callSec++;
    document.getElementById('callTimer').textContent = fmtTime(callSec);

    // Deduct/earn every 60 seconds
    if (callSec % 60 === 0) {
      if (isListenerMode) {
        earnedThisCall += 5;
        STATE.wallet += 5;
        saveState();
        document.getElementById('earningsDisplay').textContent = fmtMoney(earnedThisCall);
        showToast('+₹5 earned!', 'earn', 1500);
      } else {
        STATE.credits -= 10;
        if (STATE.credits < 0) STATE.credits = 0;
        saveState();
        document.getElementById('creditDisplay') && (document.getElementById('creditDisplay').textContent = STATE.credits);
        if (STATE.credits <= 20) {
          showToast('⚡ Low credits! Buy more to keep venting.', 'gold', 4000);
        }
      }
    }

    // Simulate wave activity (random)
    randomizeWave();

    // Demo: end call after 3 minutes (180s) in demo mode
    if (callSec >= 180) endCall();
  }, 1000);

  // Animate local wave when "talking"
  simulateLocalTalking();
}

function randomizeWave() {
  const spans = document.querySelectorAll('#remoteWave span');
  spans.forEach(s => {
    s.style.height = (20 + Math.random() * 80) + '%';
  });
}

function simulateLocalTalking() {
  const localWave = document.getElementById('localWave');
  let talking = false;
  setInterval(() => {
    talking = !talking;
    if (localWave) {
      if (talking) localWave.classList.add('speaking');
      else localWave.classList.remove('speaking');
    }
  }, 2000 + Math.random() * 3000);
}

function toggleMute(btn) {
  isMuted = !isMuted;
  btn.className = 'call-ctrl-btn call-ctrl-btn--mute' + (isMuted ? ' muted' : '');
  document.getElementById('muteIcon').textContent = isMuted ? '🔇' : '🎤';
  const localWave = document.getElementById('localWave');
  if (localWave) localWave.style.opacity = isMuted ? '0.3' : '1';
  showToast(isMuted ? '🔇 Microphone muted' : '🎤 Microphone on', 'default', 1500);
}

function toggleSpeaker(btn) {
  isSpeakerOff = !isSpeakerOff;
  btn.className = 'call-ctrl-btn call-ctrl-btn--speaker' + (isSpeakerOff ? ' off' : '');
  document.getElementById('speakerIcon').textContent = isSpeakerOff ? '🔈' : '🔊';
}

function setMood(mood) {
  currentMood = mood;
  document.querySelectorAll('.mood-track__btn').forEach(b => b.className = 'mood-track__btn');
  const btn = document.getElementById('mood-' + mood);
  if (btn) btn.className = 'mood-track__btn mood-track__btn--active';
}

async function endCall() {
  clearInterval(callInterval);

  // Calculate stats
  const mins = Math.floor(callSec / 60);
  const secs = callSec % 60;
  const creditsUsed = mins * 10;
  const earnings = mins * 5;

  // Update post-call UI
  const durEl = document.getElementById('postCallDuration');
  if (durEl) durEl.textContent = `Duration: ${mins} min ${secs} sec`;
  const emojiEl = document.getElementById('postCallEmoji');
  if (emojiEl) emojiEl.textContent = isListenerMode ? '💰' : '😮‍💨';
  const titleEl = document.getElementById('postCallTitle');
  if (titleEl) titleEl.textContent = isListenerMode ? 'Great listening session!' : 'Hope you feel better!';

  if (isListenerMode) {
    const cr = document.getElementById('callerRating');
    if (cr) cr.style.display = 'none';
    const le = document.getElementById('listenerEarnings');
    if (le) le.style.display = 'block';
    const fev = document.getElementById('finalEarningsVal');
    if (fev) fev.textContent = `+${fmtMoney(earnedThisCall || earnings)}`;
    STATE.wallet += (earnedThisCall || earnings);

    if (CURRENT_USER && earnings > 0) {
      try {
        await addEarnings(CURRENT_USER.uid, earnings, 'call_' + Date.now());
      } catch (e) { console.log('Firestore addEarnings error:', e); }
    }
  } else {
    const cu = document.getElementById('creditsUsed');
    if (cu) cu.textContent = creditsUsed;
    // Save stats
    const prev = parseInt(localStorage.getItem('pp_calls') || '0');
    localStorage.setItem('pp_calls', prev + 1);
    const prevMins = parseInt(localStorage.getItem('pp_mins') || '0');
    localStorage.setItem('pp_mins', prevMins + mins);

    if (CURRENT_USER && creditsUsed > 0) {
      try {
        await deductCredits(CURRENT_USER.uid, creditsUsed, 'call_' + Date.now());
      } catch (e) { console.log('Firestore deductCredits error:', e); }
    }
  }

  STATE.credits = Math.max(0, STATE.credits - creditsUsed);
  saveState();

  const overlay = document.getElementById('postCallOverlay');
  if (overlay) overlay.style.display = 'flex';
}

function rateStar(n) {
  selectedRating = n;
  document.querySelectorAll('.star-btn').forEach((b, i) => {
    b.className = 'star-btn' + (i < n ? ' active' : '');
  });
}

function toggleTag(btn) {
  btn.className = btn.className.includes('selected') ? 'call-tag' : 'call-tag selected';
}

function reportCall() {
  showToast('Report submitted. Our team will review it.', 'gold');
}

function showCrisis() {
  document.getElementById('crisisOverlay').style.display = 'flex';
}

function dismissCrisis() {
  document.getElementById('crisisOverlay').style.display = 'none';
}

// Basic client-side crisis keyword detection (demo only)
function checkCrisisKeywords(text) {
  const lower = text.toLowerCase();
  if (CRISIS_KEYWORDS.some(kw => lower.includes(kw))) {
    showCrisis();
  }
}
