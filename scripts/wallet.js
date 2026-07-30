/* Wallet page logic — Integrated with Firestore */

document.addEventListener('DOMContentLoaded', () => {
  // Populate from state
  const balEl = document.getElementById('walletBalance');
  const credEl = document.getElementById('walletCredits');
  if (balEl) balEl.textContent = fmtMoney(STATE.wallet);
  if (credEl) credEl.textContent = Math.round(STATE.wallet * 10);

  // Animate balance counter
  if (balEl) animateCounter(balEl, 0, STATE.wallet, v => fmtMoney(v));

  // Fetch live transactions from Firestore if user logged in
  loadFirestoreTxns();
});

async function loadFirestoreTxns() {
  if (!CURRENT_USER) return;
  try {
    const snap = await txnsRef()
      .where('uid', '==', CURRENT_USER.uid)
      .orderBy('createdAt', 'desc')
      .limit(20)
      .get();

    const txnList = document.getElementById('txnList');
    if (!txnList || snap.empty) return;

    // Clear existing static items if Firestore has records
    txnList.innerHTML = '';

    snap.forEach(doc => {
      const data = doc.data();
      const item = document.createElement('div');
      item.className = 'txn-item card';
      
      let type = 'earned';
      let icon = '💰';
      let title = 'Call Earnings';
      let amountStr = `+₹${data.amount || 0}`;
      let color = 'var(--cyan)';

      if (data.type === 'withdrawal') {
        type = 'withdrawn';
        icon = '💸';
        title = `Withdrawn to UPI (${escapeHTML(data.upi || '')})`;
        amountStr = `−₹${escapeHTML(String(data.amount || 0))}`;
        color = 'var(--gold)';
      } else if (data.type === 'credit_purchase') {
        type = 'credits';
        icon = '⚡';
        title = `Bought ${escapeHTML(String(data.credits))} Credits`;
        amountStr = `−₹${escapeHTML(String(data.price || 0))}`;
        color = 'var(--neon)';
      }

      item.setAttribute('data-type', type);
      const timeStr = data.createdAt ? new Date(data.createdAt.toDate()).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Just now';

      item.innerHTML = `
        <div class="txn-item__icon" style="background:rgba(255,255,255,0.06);color:${color}">${icon}</div>
        <div class="txn-item__info">
          <div class="txn-item__title">${escapeHTML(title)}</div>
          <div class="txn-item__sub text-faint">${escapeHTML(timeStr)}</div>
        </div>
        <div class="txn-item__amount" style="color:${color}">${escapeHTML(amountStr)}</div>
      `;
      txnList.appendChild(item);
    });
  } catch (e) {
    console.log('Error loading txns:', e);
  }
}

function animateCounter(el, from, to, fmt) {
  if (!el) return;
  const dur = 1000;
  const start = performance.now();
  const step = t => {
    const p = Math.min((t - start) / dur, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(from + (to - from) * ease);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function openWithdraw() {
  const modal = document.getElementById('withdrawModal');
  if (!modal) return;
  const amountInput = document.getElementById('withdrawAmount');
  if (amountInput) amountInput.value = Math.floor(STATE.wallet);
  modal.style.display = 'flex';
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.style.display = 'none';
}

function openHistory() {
  showToast('Full history — scroll down 📜', 'default');
}

async function processWithdraw() {
  const amount = parseFloat(document.getElementById('withdrawAmount')?.value || '0');
  const upi = document.getElementById('withdrawUpi')?.value.trim();

  if (!upi || !upi.includes('@')) { showToast('Enter a valid UPI ID (e.g. name@upi)', 'fire'); return; }
  if (amount < 50) { showToast('Minimum withdrawal is ₹50', 'fire'); return; }
  if (amount > STATE.wallet) { showToast('Insufficient wallet balance', 'fire'); return; }

  const btn = document.querySelector('#withdrawModal .btn--earn');
  if (btn) {
    btn.textContent = '⏳ Processing...';
    btn.disabled = true;
  }

  try {
    if (CURRENT_USER) {
      // Record withdrawal transaction in Firestore
      await DB.runTransaction(async tx => {
        const uRef = usersRef().doc(CURRENT_USER.uid);
        const uDoc = await tx.get(uRef);
        const curWallet = uDoc.data().wallet || 0;
        if (curWallet < amount) throw new Error('Insufficient wallet balance');

        tx.update(uRef, { wallet: firebase.firestore.FieldValue.increment(-amount) });
        tx.set(txnsRef().doc(), {
          uid: CURRENT_USER.uid,
          type: 'withdrawal',
          amount: amount,
          upi: upi,
          status: 'pending',
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      });
      STATE.wallet -= amount;
    } else {
      STATE.wallet -= amount;
      saveState();
    }

    closeModal('withdrawModal');
    const balEl = document.getElementById('walletBalance');
    if (balEl) balEl.textContent = fmtMoney(STATE.wallet);
    showToast(`✅ ₹${amount} request submitted to ${upi}!`, 'earn', 4000);

    loadFirestoreTxns();
  } catch (err) {
    showToast(err.message || 'Withdrawal failed', 'fire');
  } finally {
    if (btn) {
      btn.textContent = 'Confirm Withdrawal';
      btn.disabled = false;
    }
  }
}

function filterTxn(type, btn) {
  document.querySelectorAll('.txn-filter-btn').forEach(b => b.className = 'txn-filter-btn');
  btn.className = 'txn-filter-btn txn-filter-btn--active';

  document.querySelectorAll('.txn-item').forEach(item => {
    const t = item.getAttribute('data-type');
    item.classList.toggle('hidden', type !== 'all' && t !== type);
  });
}
