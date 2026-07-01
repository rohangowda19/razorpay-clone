/* ─── API Helper ─── */
const API = {
  base: '/api',
  getToken:  () => localStorage.getItem('rp_token'),
  setToken:  (t) => localStorage.setItem('rp_token', t),
  clearAuth: () => { localStorage.removeItem('rp_token'); localStorage.removeItem('rp_user'); },
  getUser:   () => { try { return JSON.parse(localStorage.getItem('rp_user')); } catch { return null; } },
  setUser:   (u) => localStorage.setItem('rp_user', JSON.stringify(u)),

  async request(path, opts = {}) {
    const token = this.getToken();
    const headers = { 'Content-Type': 'application/json', ...opts.headers };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res  = await fetch(`${this.base}${path}`, { ...opts, headers });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) { this.clearAuth(); location.href = '/login'; return; }
    return { ok: res.ok, status: res.status, data };
  },

  get:    (p)    => API.request(p),
  post:   (p, b) => API.request(p, { method: 'POST',   body: JSON.stringify(b) }),
  put:    (p, b) => API.request(p, { method: 'PUT',    body: JSON.stringify(b) }),
  delete: (p)    => API.request(p, { method: 'DELETE' }),
};

/* ─── Toast ─── */
function toast(msg, type = 'info', ms = 4000) {
  let wrap = document.getElementById('toast-wrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.id = 'toast-wrap'; document.body.appendChild(wrap); }
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `<span>${icons[type]}</span><span>${msg}</span>`;
  wrap.appendChild(el);
  setTimeout(() => { el.style.animation = 'toastIn .3s ease reverse'; setTimeout(() => el.remove(), 300); }, ms);
}

/* ─── Nav auth state ─── */
function syncNav() {
  const user = API.getUser();
  const show = (id, v) => { const el = document.getElementById(id); if (el) el.style.display = v; };
  if (user) {
    show('nav-login',    'none'); show('nav-register', 'none');
    show('nav-dashboard','inline-flex'); show('nav-logout', 'inline-flex');
    const un = document.getElementById('nav-user'); if (un) un.textContent = user.name;
  } else {
    show('nav-login',    'inline-flex'); show('nav-register', 'inline-flex');
    show('nav-dashboard','none'); show('nav-logout', 'none');
  }
}
function logout() {
  API.clearAuth();
  toast('Logged out', 'info');
  setTimeout(() => location.href = '/', 800);
}
function requireAuth() {
  if (!API.getToken()) { location.href = '/login'; return false; }
  return true;
}

/* ─── Formatters ─── */
const rupees  = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
const fmtDate = (d) => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function statusBadge(s) {
  const map = { paid:'badge-green', captured:'badge-green', failed:'badge-red', refunded:'badge-yellow', created:'badge-blue', attempted:'badge-yellow' };
  return `<span class="badge ${map[s]||'badge-gray'}">${s}</span>`;
}
function methodIcon(m) {
  return { upi:'📱', card:'💳', netbanking:'🏦', wallet:'👛', emi:'📅' }[m] || '💰';
}

document.addEventListener('DOMContentLoaded', syncNav);