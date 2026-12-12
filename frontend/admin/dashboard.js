const nameEl = document.getElementById('admin-name');
const roleEl = document.getElementById('admin-role');
const emailEl = document.getElementById('admin-email');
const noticeEl = document.getElementById('global-notice');
const logoutBtn = document.getElementById('logout-btn');
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const sidebar = document.getElementById('sidebar');

function showNotice(message, kind = '') {
  noticeEl.textContent = message;
  noticeEl.className = `notice ${kind}`.trim();
  noticeEl.style.display = message ? 'block' : 'none';
}

function formatMoney(cents, currency = 'BRL') {
  if (cents === null || cents === undefined || Number.isNaN(Number(cents))) return '—';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(Number(cents) / 100);
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR');
}

function statusClass(value) {
  return String(value || '').toLowerCase();
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: { 'X-Requested-With': 'fetch', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => null);
  return { res, data };
}

async function requireSession() {
  const { res, data } = await api('/api/v1/admin/auth/me');
  if (!res.ok || !data?.success) {
    window.location.replace('/admin/login/');
    return null;
  }
  return data.data.admin;
}

function renderAdmin(admin) {
  nameEl.textContent = admin.name || 'Administrador';
  roleEl.textContent = admin.role || '';
  emailEl.textContent = admin.email || '';
}

async function loadSummary() {
  const { res, data } = await api('/api/v1/admin/dashboard/summary');
  if (!res.ok || !data?.success) {
    const msg = data?.error?.message || 'Não foi possível carregar os indicadores.';
    showNotice(msg, 'warn');
    return;
  }
  const s = data.data;
  document.getElementById('metric-total-products').textContent = s.totalProducts ?? '—';
  document.getElementById('metric-active-products').textContent = s.activeProducts ?? '—';
  document.getElementById('metric-total-orders').textContent = s.totalOrders ?? '—';
  document.getElementById('metric-pending-payment').textContent = s.pendingPaymentOrders ?? '—';
  document.getElementById('metric-paid-revenue').textContent = formatMoney(s.paidRevenueCents ?? 0, 'BRL');
  document.getElementById('metric-recent-count').textContent = s.recentOrdersCount ?? '—';
}

async function loadRecentOrders() {
  const loading = document.getElementById('orders-loading');
  const empty = document.getElementById('orders-empty');
  const wrap = document.getElementById('orders-table-wrap');
  const tbody = document.getElementById('orders-tbody');
  const meta = document.getElementById('orders-meta');
  loading.style.display = 'block';
  empty.style.display = 'none';
  wrap.style.display = 'none';
  tbody.innerHTML = '';

  const { res, data } = await api('/api/v1/admin/dashboard/recent-orders?page=1&pageSize=10');
  loading.style.display = 'none';
  if (!res.ok || !data?.success) {
    const msg = data?.error?.message || 'Não foi possível carregar os pedidos.';
    showNotice(msg, 'warn');
    empty.style.display = 'block';
    empty.textContent = 'Não foi possível carregar os pedidos no momento.';
    return;
  }

  const items = data.data.items || [];
  const p = data.data.pagination;
  meta.textContent = p ? `${p.total} pedido(s)` : '';
  if (items.length === 0) {
    empty.style.display = 'block';
    return;
  }

  for (const o of items) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${escapeHtml(o.code)}</td>
      <td>${escapeHtml(formatDate(o.createdAt))}</td>
      <td>${escapeHtml(o.channel || '—')}</td>
      <td><span class="status ${statusClass(o.status)}">${escapeHtml(o.status || '—')}</span></td>
      <td><span class="status ${statusClass(o.paymentStatus)}">${escapeHtml(o.paymentStatus || '—')}</span></td>
      <td>${o.itemsCount ?? 0}</td>
      <td>${escapeHtml(formatMoney(o.totalCents, o.currency || 'BRL'))}</td>
    `;
    tbody.appendChild(tr);
  }
  wrap.style.display = 'block';
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function setupNav() {
  const buttons = Array.from(document.querySelectorAll('.nav-item[data-view]'));
  const overview = document.getElementById('view-overview');
  const future = document.getElementById('view-future');
  const futureTitle = document.getElementById('future-title');
  const pageTitle = document.getElementById('page-title');
  const labels = { overview: 'Visão geral', products: 'Produtos', orders: 'Pedidos', inventory: 'Estoque' };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      buttons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const view = btn.getAttribute('data-view');
      if (view === 'overview') {
        overview.style.display = 'block';
        future.style.display = 'none';
        pageTitle.textContent = labels.overview;
      } else {
        overview.style.display = 'none';
        future.style.display = 'block';
        futureTitle.textContent = labels[view] || 'Módulo';
        pageTitle.textContent = labels[view] || 'Módulo';
      }
      sidebar.classList.remove('open');
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
    });
  });
}

async function logout() {
  try {
    await api('/api/v1/admin/auth/logout', { method: 'POST' });
  } finally {
    window.location.replace('/admin/login/');
  }
}

mobileMenuBtn.addEventListener('click', () => {
  const open = sidebar.classList.toggle('open');
  mobileMenuBtn.setAttribute('aria-expanded', String(open));
});

logoutBtn.addEventListener('click', logout);
setupNav();

(async function init() {
  const admin = await requireSession();
  if (!admin) return;
  renderAdmin(admin);
  await Promise.all([loadSummary(), loadRecentOrders()]);
})();
