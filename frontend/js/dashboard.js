/**
 * frontend/js/dashboard.js
 * Admin dashboard — fetches and renders analytics, logs, and user records
 */

const API_BASE = window.location.hostname === 'localhost'
  ? 'http://localhost:5000/api'
  : '/api';

// ─── On Load ───────────────────────────────────────────────────────────────────
window.addEventListener('load', () => {
  const loader = document.getElementById('pageLoader');
  if (loader) {
    loader.style.opacity = '0';
    setTimeout(() => loader.remove(), 500);
  }
  loadDashboard();
});

// ─── Main Dashboard Loader ────────────────────────────────────────────────────
async function loadDashboard() {
  await Promise.all([loadAnalytics(), loadDuplicateLogs(), loadAllUsers()]);
}

// ─── Load Analytics ───────────────────────────────────────────────────────────
async function loadAnalytics() {
  try {
    const res = await fetch(`${API_BASE}/users/analytics`);
    const data = await res.json();

    if (!data.success) return;
    const a = data.analytics;

    // Stats cards
    animateCount('statTotal', a.totalUsers);
    animateCount('statDuplicates', a.totalDuplicates);

    const rateEl = document.getElementById('statRate');
    if (rateEl) rateEl.textContent = `${a.duplicateRate}%`;

    const rateBar = document.getElementById('rateBar');
    if (rateBar) rateBar.style.width = `${Math.min(a.duplicateRate, 100)}%`;

    const cleanEl = document.getElementById('statClean');
    const integrity = a.totalUsers > 0 ? (100 - parseFloat(a.duplicateRate)).toFixed(1) : 100;
    if (cleanEl) cleanEl.textContent = `${integrity}%`;

    // Trends
    const totalTrend = document.getElementById('statTotalTrend');
    if (totalTrend) totalTrend.innerHTML = `<span style="color:var(--accent-success)">+${a.last7Days.users} this week</span>`;

    const dupTrend = document.getElementById('statDupTrend');
    if (dupTrend) dupTrend.innerHTML = `<span style="color:var(--accent-warning)">+${a.last7Days.duplicates} this week</span>`;

    // Recent users
    renderRecentUsers(a.recentUsers);

    // Reason breakdown
    renderReasonBreakdown(a.reasonBreakdown, a.totalDuplicates);

  } catch (err) {
    console.error('Analytics load failed:', err);
    showErrorIn('statsGrid', 'Could not load analytics. Is the server running?');
  }
}

// ─── Render Recent Users ──────────────────────────────────────────────────────
function renderRecentUsers(users) {
  const container = document.getElementById('recentUsersContainer');
  if (!container) return;

  if (!users || users.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">👤</div>
        <div class="empty-text">No records stored yet. Submit your first user!</div>
      </div>`;
    return;
  }

  const rows = users.map(u => `
    <tr>
      <td style="color:var(--text-primary);font-weight:500">${escapeHtml(u.name)}</td>
      <td><span class="mono" style="font-size:12px">${escapeHtml(u.email)}</span></td>
      <td><span class="badge badge-info">${escapeHtml(u.department || 'General')}</span></td>
      <td style="font-size:11px;color:var(--text-muted)">${formatDate(u.createdAt)}</td>
    </tr>
  `).join('');

  container.innerHTML = `
    <div class="table-container">
      <table>
        <thead><tr>
          <th>Name</th><th>Email</th><th>Department</th><th>Added</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

// ─── Render Reason Breakdown ──────────────────────────────────────────────────
function renderReasonBreakdown(breakdown, total) {
  const container = document.getElementById('reasonBreakdownContainer');
  if (!container) return;

  if (!breakdown || breakdown.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🎉</div>
        <div class="empty-text">No duplicates detected yet!</div>
      </div>`;
    return;
  }

  const reasonLabels = {
    DUPLICATE_EMAIL: 'Duplicate Email',
    DUPLICATE_HASH: 'Duplicate Hash',
    DUPLICATE_EMAIL_AND_HASH: 'Email + Hash Match',
    INVALID_INPUT: 'Invalid Input',
  };

  const items = breakdown.map(item => {
    const pct = total > 0 ? ((item.count / total) * 100).toFixed(1) : 0;
    return `
      <div style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
          <span style="font-size:13px;color:var(--text-primary)">${reasonLabels[item._id] || item._id}</span>
          <span class="badge badge-danger">${item.count}</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${pct}%;background:linear-gradient(90deg,#ef4444,#f59e0b)"></div>
        </div>
        <div style="font-size:11px;color:var(--text-muted);margin-top:3px">${pct}% of total duplicates</div>
      </div>`;
  }).join('');

  container.innerHTML = `<div style="padding:4px 0">${items}</div>`;
}

// ─── Load Duplicate Logs ──────────────────────────────────────────────────────
async function loadDuplicateLogs() {
  const container = document.getElementById('logsTableContainer');
  if (!container) return;

  try {
    const res = await fetch(`${API_BASE}/users/logs?limit=15`);
    const data = await res.json();

    if (!data.success || data.data.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🎉</div>
          <div class="empty-text">No duplicate attempts logged yet.</div>
        </div>`;
      return;
    }

    const reasonColors = {
      DUPLICATE_EMAIL: 'badge-danger',
      DUPLICATE_HASH: 'badge-warning',
      DUPLICATE_EMAIL_AND_HASH: 'badge-danger',
      INVALID_INPUT: 'badge-warning',
    };

    const rows = data.data.map(log => `
      <tr>
        <td><span class="mono" style="font-size:12px">${escapeHtml(log.email)}</span></td>
        <td>${escapeHtml(log.name || '—')}</td>
        <td><span class="badge ${reasonColors[log.reason] || 'badge-info'}">${log.reason?.replace(/_/g, ' ')}</span></td>
        <td style="font-size:12px;color:var(--text-secondary)">${escapeHtml(log.reasonDetail || '—')}</td>
        <td style="font-size:11px;color:var(--text-muted)">${formatDateTime(log.createdAt)}</td>
      </tr>
    `).join('');

    const pagination = data.pagination;

    container.innerHTML = `
      <div class="table-container">
        <table>
          <thead><tr>
            <th>Email</th><th>Name</th><th>Reason</th><th>Detail</th><th>Timestamp</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div style="padding:12px 0;font-size:12px;color:var(--text-muted);font-family:var(--font-mono)">
        Showing ${data.data.length} of ${pagination.total} logged attempts
      </div>`;

  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-text" style="color:var(--accent-danger)">Failed to load logs.</div></div>`;
  }
}

// ─── Load All Users ───────────────────────────────────────────────────────────
async function loadAllUsers() {
  const container = document.getElementById('usersTableContainer');
  if (!container) return;

  try {
    const res = await fetch(`${API_BASE}/users?limit=20`);
    const data = await res.json();

    if (!data.success || data.data.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🗄️</div>
          <div class="empty-text">No users stored yet.</div>
        </div>`;
      return;
    }

    const rows = data.data.map(u => `
      <tr>
        <td style="font-size:11px;color:var(--text-muted);font-family:var(--font-mono)">${u._id?.substring(0,8)}...</td>
        <td style="color:var(--text-primary);font-weight:500">${escapeHtml(u.name)}</td>
        <td><span class="mono" style="font-size:12px">${escapeHtml(u.email)}</span></td>
        <td>${escapeHtml(u.phone || '—')}</td>
        <td><span class="badge badge-info">${escapeHtml(u.department || 'General')}</span></td>
        <td><span class="badge ${u.status === 'active' ? 'badge-success' : 'badge-warning'}">${u.status || 'active'}</span></td>
        <td style="font-size:11px;color:var(--text-muted)">${formatDate(u.createdAt)}</td>
      </tr>
    `).join('');

    const pagination = data.pagination;

    container.innerHTML = `
      <div class="table-container">
        <table>
          <thead><tr>
            <th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Department</th><th>Status</th><th>Created</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div style="padding:12px 0;font-size:12px;color:var(--text-muted);font-family:var(--font-mono)">
        Showing ${data.data.length} of ${pagination.total} total records
      </div>`;

  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-text" style="color:var(--accent-danger)">Failed to load users.</div></div>`;
  }
}

// ─── Utilities ────────────────────────────────────────────────────────────────
function animateCount(id, target) {
  const el = document.getElementById(id);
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

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-ZA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function showErrorIn(id, msg) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = `<div style="color:var(--accent-danger);font-size:13px;padding:1rem">${msg}</div>`;
}
