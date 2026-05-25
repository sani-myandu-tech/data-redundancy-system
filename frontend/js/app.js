/**
 * frontend/js/app.js
 * Data Redundancy Removal System — Frontend Logic
 * Handles: form validation, API calls, real-time feedback, SHA-256 preview
 */

// ─── Configuration ─────────────────────────────────────────────────────────────
const API_BASE = window.location.hostname === 'localhost'
  ? 'http://localhost:5000/api'
  : '/api';

// ─── DOM References ────────────────────────────────────────────────────────────
const form        = document.getElementById('submissionForm');
const submitBtn   = document.getElementById('submitBtn');
const alertArea   = document.getElementById('alertArea');
const nameInput   = document.getElementById('name');
const emailInput  = document.getElementById('email');
const hashPreview = document.getElementById('hashPreview');
const hashValue   = document.getElementById('hashValue');

// ─── Page Load ─────────────────────────────────────────────────────────────────
window.addEventListener('load', () => {
  // Hide loader
  const loader = document.getElementById('pageLoader');
  if (loader) {
    loader.style.opacity = '0';
    setTimeout(() => loader.remove(), 500);
  }

  // Load mini stats
  loadMiniStats();
});

// ─── Mini Stats (for index page) ───────────────────────────────────────────────
async function loadMiniStats() {
  const totalEl   = document.getElementById('miniTotal');
  const dupsEl    = document.getElementById('miniDups');
  const rateEl    = document.getElementById('dupRate');
  const barEl     = document.getElementById('dupProgressBar');

  if (!totalEl) return;

  try {
    const res = await fetch(`${API_BASE}/users/analytics`);
    const data = await res.json();

    if (data.success) {
      const { totalUsers, totalDuplicates, duplicateRate } = data.analytics;
      animateCount(totalEl, totalUsers);
      animateCount(dupsEl, totalDuplicates);
      if (rateEl) rateEl.textContent = `${duplicateRate}%`;
      if (barEl) barEl.style.width = `${Math.min(duplicateRate, 100)}%`;
    }
  } catch {
    if (totalEl) totalEl.textContent = 'N/A';
    if (dupsEl) dupsEl.textContent = 'N/A';
  }
}

// ─── Count Animation ───────────────────────────────────────────────────────────
function animateCount(el, target) {
  if (!el) return;
  const duration = 800;
  const steps = 30;
  const stepVal = target / steps;
  let current = 0;
  const timer = setInterval(() => {
    current += stepVal;
    if (current >= target) { current = target; clearInterval(timer); }
    el.textContent = Math.floor(current);
  }, duration / steps);
}

// ─── SHA-256 Preview (browser-side HMAC simulation) ────────────────────────────
async function generatePreviewHash(name, email) {
  const data = `${email.toLowerCase().trim()}|${name.toLowerCase().trim()}`;
  const encoder = new TextEncoder();
  const buffer = await crypto.subtle.digest('SHA-256', encoder.encode(data));
  return Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// Update hash preview on input changes
async function updateHashPreview() {
  const name  = nameInput?.value?.trim() || '';
  const email = emailInput?.value?.trim() || '';

  if (name.length >= 2 && email.includes('@')) {
    const hash = await generatePreviewHash(name, email);
    if (hashPreview) hashPreview.style.display = 'block';
    if (hashValue) hashValue.textContent = hash;
  } else {
    if (hashPreview) hashPreview.style.display = 'none';
  }
}

if (nameInput)  nameInput.addEventListener('input', updateHashPreview);
if (emailInput) emailInput.addEventListener('input', updateHashPreview);

// ─── Real-Time Email Duplicate Check ───────────────────────────────────────────
let emailCheckTimer;
if (emailInput) {
  emailInput.addEventListener('blur', () => {
    const email = emailInput.value.trim();
    if (!email || !email.includes('@')) return;

    clearTimeout(emailCheckTimer);
    emailCheckTimer = setTimeout(async () => {
      const feedback = document.getElementById('emailFeedback');
      try {
        const res = await fetch(`${API_BASE}/users/check-duplicate?email=${encodeURIComponent(email)}`);
        const data = await res.json();

        if (data.isDuplicate) {
          emailInput.classList.add('is-invalid');
          emailInput.classList.remove('is-valid');
          if (feedback) {
            feedback.className = 'form-feedback warning';
            feedback.innerHTML = `⚠️ ${data.message}`;
          }
        } else {
          emailInput.classList.add('is-valid');
          emailInput.classList.remove('is-invalid');
          if (feedback) {
            feedback.className = 'form-feedback valid';
            feedback.innerHTML = `✅ ${data.message}`;
          }
        }
      } catch {
        // Silently fail — server may not be running in demo mode
      }
    }, 400);
  });
}

// ─── Name Validation ───────────────────────────────────────────────────────────
if (nameInput) {
  nameInput.addEventListener('blur', () => {
    const val = nameInput.value.trim();
    const feedback = document.getElementById('nameFeedback');
    if (val.length < 2) {
      nameInput.classList.add('is-invalid');
      if (feedback) { feedback.className = 'form-feedback invalid'; feedback.textContent = '❌ Name must be at least 2 characters'; }
    } else {
      nameInput.classList.remove('is-invalid');
      nameInput.classList.add('is-valid');
      if (feedback) { feedback.className = 'form-feedback valid'; feedback.textContent = '✅ Looks good'; }
    }
  });
}

// ─── Form Submission ───────────────────────────────────────────────────────────
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name       = document.getElementById('name')?.value.trim();
    const email      = document.getElementById('email')?.value.trim();
    const phone      = document.getElementById('phone')?.value.trim();
    const department = document.getElementById('department')?.value.trim();

    // --- Client-Side Validation ---
    if (!name || !email) {
      showAlert('warning', '⚠️ Missing Fields', 'Please fill in all required fields.');
      return;
    }

    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,6})+$/;
    if (!emailRegex.test(email)) {
      showAlert('danger', '❌ Invalid Email', 'Please enter a valid email address.');
      return;
    }

    // --- Submit to API ---
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/users/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, department }),
      });

      const data = await response.json();

      if (data.success) {
        showAlert('success', '✅ Record Stored Successfully',
          `${data.data.name} (${data.data.email}) has been added to the database.`);
        form.reset();
        if (hashPreview) hashPreview.style.display = 'none';
        // Remove validation classes
        document.querySelectorAll('.is-valid, .is-invalid').forEach(el => {
          el.classList.remove('is-valid', 'is-invalid');
        });
        loadMiniStats();
      } else if (data.duplicate) {
        showAlert('danger', '⚠️ Duplicate Detected & Blocked',
          `This record already exists. Reason: ${data.code?.replace(/_/g, ' ') || 'DUPLICATE_ENTRY'}. Attempt has been logged.`);
        loadMiniStats();
      } else {
        showAlert('danger', '❌ Submission Failed', data.message || 'Unknown error occurred.');
      }

    } catch (err) {
      showAlert('danger', '🔌 Connection Error',
        'Could not reach the server. Please ensure the backend is running.');
      console.error('API error:', err);
    } finally {
      setLoading(false);
    }
  });
}

// ─── Utility: Show Alert ───────────────────────────────────────────────────────
function showAlert(type, title, detail) {
  if (!alertArea) return;

  const icons = { success: '✅', danger: '❌', warning: '⚠️' };
  alertArea.innerHTML = `
    <div class="alert alert-${type}">
      <div class="alert-icon">${icons[type] || 'ℹ️'}</div>
      <div class="alert-message">
        <div class="alert-title">${title}</div>
        <div class="alert-detail">${detail}</div>
      </div>
    </div>
  `;

  // Auto-dismiss success alerts after 5 seconds
  if (type === 'success') {
    setTimeout(() => { if (alertArea) alertArea.innerHTML = ''; }, 5000);
  }
}

// ─── Utility: Set Loading State ────────────────────────────────────────────────
function setLoading(loading) {
  if (!submitBtn) return;
  if (loading) {
    submitBtn.classList.add('loading');
    submitBtn.disabled = true;
    submitBtn.querySelector('.btn-text').textContent = 'Validating...';
  } else {
    submitBtn.classList.remove('loading');
    submitBtn.disabled = false;
    submitBtn.querySelector('.btn-text').textContent = '🚀 Submit & Validate Record';
  }
}
