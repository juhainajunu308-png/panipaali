/* Credits page logic — Razorpay & Firestore integration */

let selectedPack = null;

document.addEventListener('DOMContentLoaded', () => {
  const currentBalEl = document.getElementById('currentBalance');
  const balValEl = document.getElementById('balanceVal');
  if (currentBalEl) currentBalEl.textContent = STATE.credits;
  if (balValEl) balValEl.textContent = STATE.credits;

  // Auto-select popular pack on load
  const featured = document.querySelector('.pack-card--featured');
  if (featured) {
    const p = parseInt(featured.getAttribute('data-price') || '199');
    const c = parseInt(featured.getAttribute('data-credits') || '250');
    selectPack(featured, p, c);
  }
});

function selectPack(card, price, credits) {
  const nameEl = card.querySelector('.pack-card__name');
  const name = nameEl ? nameEl.textContent : 'Credit Pack';
  selectedPack = { price, credits, name };

  // Visual selection
  document.querySelectorAll('.pack-card').forEach(c => c.classList.remove('pack-card--selected'));
  card.classList.add('pack-card--selected');

  // Update summary
  const summaryName = document.getElementById('summaryName');
  const summaryCredits = document.getElementById('summaryCredits');
  const summaryPrice = document.getElementById('summaryPrice');
  const payBtn = document.getElementById('payBtn');

  if (summaryName) summaryName.textContent = name;
  if (summaryCredits) summaryCredits.textContent = `⚡ ${credits}`;
  if (summaryPrice) summaryPrice.textContent = `₹${price}`;
  if (payBtn) payBtn.textContent = `Pay ₹${price} →`;

  const summary = document.getElementById('packSummary');
  if (summary) {
    summary.style.display = 'flex';
    summary.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function selectPayment(btn, method) {
  document.querySelectorAll('.payment-method').forEach(b => b.className = 'payment-method');
  btn.className = 'payment-method payment-method--active';
}

async function proceedPayment() {
  if (!selectedPack) { showToast('Select a pack first', 'fire'); return; }

  const btn = document.getElementById('payBtn');
  btn.textContent = '⏳ Preparing Payment...';
  btn.disabled = true;

  const rzpKey = "rzp_test_PanipaaliDemo"; // Replace with your actual Key ID from dashboard.razorpay.com

  // Razorpay Options
  const options = {
    key: rzpKey,
    amount: selectedPack.price * 100, // amount in paisa
    currency: "INR",
    name: "Panipaali",
    description: `Purchase ${selectedPack.credits} Credits (${selectedPack.name})`,
    image: "https://panipaali.in/favicon.ico",
    handler: async function (response) {
      btn.textContent = '⚡ Adding Credits...';
      try {
        const paymentId = response.razorpay_payment_id || ('pay_' + Date.now());
        if (CURRENT_USER) {
          await addCredits(CURRENT_USER.uid, selectedPack.credits, paymentId, selectedPack.price);
        } else {
          STATE.credits += selectedPack.credits;
          saveState();
        }

        const currentBalEl = document.getElementById('currentBalance');
        const balValEl = document.getElementById('balanceVal');
        if (currentBalEl) currentBalEl.textContent = STATE.credits;
        if (balValEl) balValEl.textContent = STATE.credits;

        btn.textContent = '✅ Payment Successful!';
        btn.style.background = 'var(--grad-earn)';
        showToast(`🎉 +${selectedPack.credits} credits added! Let it out.`, 'earn', 4000);

        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 1500);
      } catch (err) {
        showToast('Error adding credits: ' + err.message, 'fire');
        btn.textContent = `Pay ₹${selectedPack.price} →`;
        btn.disabled = false;
      }
    },
    prefill: {
      name: CURRENT_USER ? (CURRENT_USER.displayName || STATE.user?.name || '') : '',
      email: CURRENT_USER ? (CURRENT_USER.email || '') : ''
    },
    theme: {
      color: "#ff2d55"
    },
    modal: {
      ondismiss: function() {
        btn.textContent = `Pay ₹${selectedPack.price} →`;
        btn.disabled = false;
        showToast('Payment cancelled', 'gold');
      }
    }
  };

  // If Razorpay SDK loaded and valid key, open checkout popup; else fallback to test transaction
  if (typeof Razorpay !== 'undefined' && rzpKey !== "rzp_test_PanipaaliDemo") {
    const rzp = new Razorpay(options);
    rzp.open();
  } else {
    // Demo Mode / Instant Test Payment
    showToast('Simulating Razorpay Test Payment...', 'earn', 1500);
    setTimeout(() => {
      options.handler({ razorpay_payment_id: 'rzp_test_' + Math.random().toString(36).substring(2, 10) });
    }, 1500);
  }
}
