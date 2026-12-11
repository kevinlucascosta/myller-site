import { CONFIG } from './config.js';
import { FILTERS, PRODUCTS } from './data/products.js';
import { store } from './modules/storage.js';
import { waLink } from './modules/whatsapp.js';

/* =========================================================
   MYLLER — script
   1. Dados  2. Config  3. Utilitários  4. Overlays
   5. Header/scrollspy  6. Produtos  7. Filtros  8. Modal
   9. Sacola  10. Newsletter  11. Reveal  12. Extras  13. Init
   ========================================================= */
(function () {
  'use strict';

  /* ---------- 3. UTILITÁRIOS ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const BRL = (n) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n);
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const byId = (id) => PRODUCTS.find((p) => p.id === id);
  const isReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const discountPct = (p) =>
    p.priceNormal && p.priceNormal > p.pricePix
      ? Math.round((1 - p.pricePix / p.priceNormal) * 100)
      : 0;

  /* Toast */
  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 2600);
  }

  /* ---------- 4. OVERLAYS (menu, sacola, modal) ---------- */
  const FOCUSABLE =
    'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';
  const layerStack = [];
  let lockCount = 0;
  let pendingFocusTimer = null;
  const backgroundNodes = $$('body > *:not(.layer):not(script)');

  function syncBackgroundInert() {
    const active = layerStack[layerStack.length - 1] || null;
    backgroundNodes.forEach((node) => node.toggleAttribute('inert', Boolean(active)));
    $$('.layer').forEach((layer) => layer.toggleAttribute('inert', layer !== active));
  }

  syncBackgroundInert();

  function lockScroll() {
    if (lockCount++ === 0) {
      const sbw = window.innerWidth - document.documentElement.clientWidth;
      document.documentElement.style.setProperty('--sbw', sbw + 'px');
      document.documentElement.classList.add('is-locked');
    }
  }
  function unlockScroll() {
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0) document.documentElement.classList.remove('is-locked');
  }
  function syncExpanded() {
    $('#burger').setAttribute(
      'aria-expanded',
      String($('#menuLayer').classList.contains('is-open')),
    );
  }
  function openLayer(layer, focusSel) {
    if (layer.classList.contains('is-open')) return;
    layer._returnFocus = document.activeElement;
    layer.classList.add('is-open');
    layer.setAttribute('aria-hidden', 'false');
    layerStack.push(layer);
    syncBackgroundInert();
    lockScroll();
    syncExpanded();
    const target =
      (focusSel && $(focusSel, layer)) ||
      $('[data-close]:not(.layer__scrim)', layer) ||
      $(FOCUSABLE, layer);
    clearTimeout(pendingFocusTimer);
    pendingFocusTimer = setTimeout(() => {
      pendingFocusTimer = null;
      if (layer.classList.contains('is-open') && target) target.focus({ preventScroll: true });
    }, 50);
  }
  function closeLayer(layer) {
    if (!layer.classList.contains('is-open')) return;
    clearTimeout(pendingFocusTimer);
    pendingFocusTimer = null;
    layer.classList.remove('is-open');
    layer.setAttribute('aria-hidden', 'true');
    const i = layerStack.indexOf(layer);
    if (i > -1) layerStack.splice(i, 1);
    syncBackgroundInert();
    unlockScroll();
    syncExpanded();
    const r = layer._returnFocus;
    if (r && document.contains(r) && r.focus) r.focus({ preventScroll: true });
  }
  function closeAllLayers() {
    layerStack.slice().forEach(closeLayer);
  }

  function focusables(root) {
    return $$(FOCUSABLE, root).filter((el) => el.getClientRects().length > 0);
  }
  document.addEventListener('keydown', (e) => {
    const top = layerStack[layerStack.length - 1];
    if (!top) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeLayer(top);
      return;
    }
    if (e.key === 'Tab') {
      // foco preso dentro do overlay
      const f = focusables(top);
      if (!f.length) {
        e.preventDefault();
        return;
      }
      const first = f[0],
        last = f[f.length - 1];
      if (!top.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-close]');
    if (c) {
      const layer = c.closest('.layer');
      if (layer) closeLayer(layer);
    }
  });

  /* ---------- 5. HEADER, SCROLLSPY, ÂNCORAS ---------- */
  const header = $('#header');
  const navLinks = $$('[data-nav]');
  let spyCurrent = 'home',
    atBottom = false;

  function setActive(id) {
    navLinks.forEach((a) => {
      const on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  function initScrollspy() {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            spyCurrent = en.target.id;
            if (!atBottom) setActive(spyCurrent);
          }
        });
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    ['home', 'novidades', 'colecoes', 'categorias', 'sobre', 'contato'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    setActive('home');
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = window.scrollY || window.pageYOffset;
      header.classList.toggle('is-scrolled', y > 20);
      $('#toTop').classList.toggle('is-visible', y > 400);
      const bottom = window.innerHeight + y >= document.documentElement.scrollHeight - 3 && y > 200;
      if (bottom !== atBottom) {
        atBottom = bottom;
        setActive(bottom ? 'contato' : spyCurrent);
      }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Âncoras com rolagem suave (e menu/overlays fechando antes) */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (href === '#' || a.hasAttribute('data-placeholder')) {
      e.preventDefault();
      if (a.hasAttribute('data-placeholder')) toast('Política de trocas e devoluções em breve.');
      return;
    }
    const target = document.getElementById(href.slice(1));
    if (!target) return;
    e.preventDefault();
    if (a.dataset.filter) setFilter(a.dataset.filter);
    closeAllLayers();
    const behavior = isReduced() ? 'auto' : 'smooth';
    requestAnimationFrame(() => {
      if (href === '#home') window.scrollTo({ top: 0, behavior });
      else target.scrollIntoView({ behavior, block: 'start' });
    });
    try {
      history.replaceState(null, '', href);
    } catch {
      // History replacement is optional in restricted browsing contexts.
    }
  });

  $('#burger').addEventListener('click', () => openLayer($('#menuLayer')));
  $('#toTop').addEventListener('click', () =>
    window.scrollTo({ top: 0, behavior: isReduced() ? 'auto' : 'smooth' }),
  );

  /* ---------- 6. PRODUTOS ---------- */
  function priceHTML(p) {
    const off = discountPct(p);
    if (off) {
      return (
        `<div class="price"><del class="price__old"><span class="sr-only">Preço normal </span>${BRL(p.priceNormal)}</del>` +
        `<span class="price__pix"><span class="sr-only">Preço no Pix </span>${BRL(p.pricePix)}</span>` +
        `<span class="badge-off">${off}% OFF no Pix</span></div>`
      );
    }
    return `<div class="price"><span class="price__pix">${BRL(p.pricePix)}</span><span class="price__tag">no Pix</span></div>`;
  }
  function mediaHTML(p, i = 0, big = false) {
    if (p.image)
      return `<img class="zoom" src="${esc(p.localImage || p.image)}"${p.srcset ? ` srcset="${esc(p.srcset)}" sizes="(min-width: 1024px) 25vw, (min-width: 700px) 33vw, 72vw"` : ''} alt="${esc(p.name)}" width="600" height="800" loading="lazy" decoding="async">`;
    return (
      `<div class="zoom ph ph--${(i % 3) + 1}${big ? ' ph--lg' : ''}" role="img" aria-label="${esc(p.name)}">` +
      `<svg class="ico" aria-hidden="true"><use href="#i-hanger"/></svg><span class="ph__name">${esc(p.name)}</span></div>`
    );
  }
  function cardHTML(p, i, variant) {
    const cls = variant ? ` card--${variant}` : '';
    let badge = '';
    if (variant === 'feature' || variant === 'row')
      badge = '<span class="badge-launch">Lançamento</span>';
    else if (variant === 'drop')
      badge = '<span class="badge-launch badge-launch--soft">New drop</span>';
    return `<div class="card-wrap reveal" style="--d:${Math.min(i, 6) * 100}ms">
    <article class="card${cls}">
      <div class="card__media">${mediaHTML(p, i)}${badge}</div>
      <div class="card__body">
        <p class="card__cat">${esc(p.category)}</p>
        <h3 class="card__name"><button type="button" class="card__open" data-open="${esc(p.id)}">${esc(p.name)}</button></h3>
        <p class="card__desc">${esc(p.description || '')}</p>
        ${priceHTML(p)}
        <button type="button" class="btn btn--primary btn--sm card__add" data-quick="${esc(p.id)}">Escolher tamanho</button>
      </div>
    </article></div>`;
  }
  function renderDrop() {
    const list = PRODUCTS.filter((p) => p.section === 'drop');
    $('#dropTrack').innerHTML = list.map((p, i) => cardHTML(p, i, 'drop')).join('');
  }
  function renderCollection() {
    const list = PRODUCTS.filter((p) => p.section === 'colecao');
    $('#colGrid').innerHTML = list
      .map((p, i) => cardHTML(p, i, i === 0 ? 'feature' : 'row'))
      .join('');
  }

  /* delegação: abrir modal pelo card / botão "Adicionar à sacola" */
  document.addEventListener('click', (e) => {
    const open = e.target.closest('[data-open]');
    if (open) {
      openModal(open.dataset.open);
      return;
    }
    const quick = e.target.closest('[data-quick]');
    if (quick) openModal(quick.dataset.quick, { hint: true }); // tamanho é obrigatório → abre o modal
  });

  /* Carrossel: setas */
  function initCarousel() {
    const track = $('#dropTrack');
    const step = (dir) =>
      track.scrollBy({
        left: dir * track.clientWidth * 0.8,
        behavior: isReduced() ? 'auto' : 'smooth',
      });
    $('#dropPrev').addEventListener('click', () => step(-1));
    $('#dropNext').addEventListener('click', () => step(1));
  }

  /* ---------- 7. FILTROS ---------- */
  let currentFilter = 'Todos';
  let swapTimer;
  function buildFilters() {
    $('#filters').innerHTML = FILTERS.map(
      (f) =>
        `<button type="button" class="pill" data-filter-btn="${esc(f)}" aria-pressed="${f === currentFilter}">${esc(f)}</button>`,
    ).join('');
    $('#footerCats').innerHTML = FILTERS.slice(1)
      .map((f) => `<li><a href="#categorias" data-filter="${esc(f)}">${esc(f)}</a></li>`)
      .join('');
  }
  function renderGrid() {
    const grid = $('#productGrid');
    const list =
      currentFilter === 'Todos' ? PRODUCTS : PRODUCTS.filter((p) => p.category === currentFilter);
    if (!list.length) {
      const msg = `Olá! Gostaria de ser avisada quando chegarem novidades em ${currentFilter} na MYLLER.`;
      grid.innerHTML = `<div class="empty reveal"><svg class="ico" aria-hidden="true"><use href="#i-hanger"/></svg>
      <h3>Novidades chegando em breve ✨</h3>
      <p>Ainda não temos peças em ${esc(currentFilter)}, mas logo teremos novidades.</p>
      <a class="btn btn--primary" href="${waLink(msg)}" target="_blank" rel="noopener noreferrer"><svg class="ico ico--fill" aria-hidden="true"><use href="#i-wa"/></svg>Avise-me pelo WhatsApp</a></div>`;
      $('#resultsInfo').textContent = 'Nenhuma peça nesta categoria por enquanto.';
    } else {
      grid.innerHTML = list.map((p, i) => cardHTML(p, i, '')).join('');
      $('#resultsInfo').textContent =
        `${list.length} ${list.length === 1 ? 'peça' : 'peças'} em ${currentFilter === 'Todos' ? 'todas as categorias' : currentFilter}`;
    }
    observeReveals(grid);
  }
  function setFilter(cat) {
    if (!FILTERS.includes(cat)) return;
    const changed = cat !== currentFilter;
    currentFilter = cat;
    const bar = $('#filters');
    $$('.pill', bar).forEach((b) => {
      const on = b.dataset.filterBtn === cat;
      b.setAttribute('aria-pressed', String(on));
      if (on)
        bar.scrollTo({
          left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2,
          behavior: isReduced() ? 'auto' : 'smooth',
        });
    });
    if (!changed) return;
    const grid = $('#productGrid');
    grid.classList.add('is-swapping'); // fade out → troca → fade in
    clearTimeout(swapTimer);
    swapTimer = setTimeout(() => {
      renderGrid();
      grid.classList.remove('is-swapping');
    }, 300);
  }
  $('#filters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-filter-btn]');
    if (b) setFilter(b.dataset.filterBtn);
  });

  /* ---------- 8. MODAL DE VISUALIZAÇÃO RÁPIDA ---------- */
  const modalLayer = $('#modalLayer');
  const qvContent = $('#qvContent');
  const modal = { product: null, size: null, qty: 1 };

  function modalWaText() {
    const p = modal.product;
    return (
      'Olá! Tenho interesse nesta peça da MYLLER:\n\n' +
      '• Peça: ' +
      p.name +
      '\n' +
      '• Tamanho: ' +
      (modal.size || '(a definir)') +
      '\n' +
      '• Quantidade: ' +
      modal.qty +
      '\n' +
      '• Valor no Pix: ' +
      BRL(p.pricePix) +
      (modal.qty > 1 ? ' cada (total ' + BRL(p.pricePix * modal.qty) + ')' : '')
    );
  }
  function updateModalLinks() {
    const a = $('#qvWa');
    if (a) a.href = waLink(modalWaText());
    const out = $('#qvQty');
    if (out) out.textContent = modal.qty;
    const minus = $('[data-qv="minus"]');
    if (minus) minus.disabled = modal.qty <= 1;
  }
  function qvMessage(msg, isError) {
    const w = $('#qvWarn');
    w.textContent = msg;
    w.hidden = false;
    w.setAttribute('role', isError ? 'alert' : 'status');
    w.classList.toggle('is-error', !!isError);
    if (isError) {
      [w, $('.sizes', qvContent)].forEach((el) => {
        el.classList.remove('shake');
        void el.offsetWidth;
        el.classList.add('shake');
      });
      const first = $('.sizes input', qvContent);
      if (first) first.focus({ preventScroll: true });
    }
  }
  function openModal(id, opts) {
    const p = byId(id);
    if (!p) return;
    modal.product = p;
    modal.size = null;
    modal.qty = 1;
    qvContent.innerHTML = `
    <div class="qv__media">${mediaHTML(p, PRODUCTS.indexOf(p), true)}</div>
    <div class="qv__info">
      <p class="card__cat">${esc(p.category)}</p>
      <h2 class="qv__title" id="qvTitle">${esc(p.name)}</h2>
      ${priceHTML(p)}
      <p class="qv__desc">${esc(p.description || '')}</p>
      <fieldset>
        <legend>Tamanho</legend>
        <div class="sizes">
          ${p.sizes.map((s) => `<label class="size"><input type="radio" name="size" value="${esc(s)}"><span>${esc(s)}</span></label>`).join('')}
        </div>
      </fieldset>
      <p class="qv__warn" id="qvWarn" role="status" hidden></p>
      <div class="qv__row"><span id="qvQtyLabel">Quantidade</span>
        <div class="qty" role="group" aria-labelledby="qvQtyLabel">
          <button type="button" data-qv="minus" aria-label="Diminuir quantidade">−</button>
          <output id="qvQty" aria-live="polite">1</output>
          <button type="button" data-qv="plus" aria-label="Aumentar quantidade">+</button>
        </div>
      </div>
      <div class="qv__actions">
        <button type="button" class="btn btn--primary" data-qv="add">Adicionar à sacola</button>
        <a class="btn btn--ghost" id="qvWa" href="#contato" target="_blank" rel="noopener noreferrer"><svg class="ico ico--fill" aria-hidden="true"><use href="#i-wa"/></svg>Comprar pelo WhatsApp</a>
      </div>
    </div>`;
    updateModalLinks();
    if (opts && opts.hint) qvMessage('Escolha o tamanho para adicionar à sacola.', false);
    openLayer(modalLayer, '.sizes input');
  }
  qvContent.addEventListener('change', (e) => {
    if (e.target.name === 'size') {
      modal.size = e.target.value;
      const w = $('#qvWarn');
      w.hidden = true;
      w.textContent = '';
      updateModalLinks();
    }
  });
  qvContent.addEventListener('click', (e) => {
    const wa = e.target.closest('#qvWa');
    if (wa) {
      if (!modal.size) {
        e.preventDefault();
        qvMessage('Selecione um tamanho para continuar.', true);
      }
      return;
    }
    const btn = e.target.closest('[data-qv]');
    if (!btn) return;
    const act = btn.dataset.qv;
    if (act === 'minus') {
      modal.qty = Math.max(1, modal.qty - 1);
      updateModalLinks();
    }
    if (act === 'plus') {
      modal.qty = Math.min(10, modal.qty + 1);
      updateModalLinks();
    }
    if (act === 'add') {
      if (!modal.size) {
        qvMessage('Selecione um tamanho para continuar.', true);
        return;
      }
      addToCart(modal.product.id, modal.size, modal.qty);
      closeLayer(modalLayer);
    }
  });

  /* ---------- 9. SACOLA ---------- */
  function loadCart() {
    const raw = store.get(CONFIG.cartKey, []);
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(
        (i) =>
          i &&
          byId(i.id) &&
          byId(i.id).sizes.includes(i.size) &&
          Number.isInteger(i.qty) &&
          i.qty > 0,
      )
      .map((i) => ({ id: i.id, size: i.size, qty: Math.min(i.qty, 99) }));
  }
  let cart = loadCart();
  const saveCart = () => store.set(CONFIG.cartKey, cart);
  const cartCount = () => cart.reduce((n, i) => n + i.qty, 0);
  const cartTotal = () =>
    cart.reduce((sum, i) => sum + Math.round(byId(i.id).pricePix * 100) * i.qty, 0) / 100;

  function addToCart(id, size, qty) {
    const found = cart.find((i) => i.id === id && i.size === size); // mesmo produto + mesmo tamanho soma
    if (found) found.qty = Math.min(99, found.qty + qty);
    else cart.push({ id, size, qty });
    saveCart();
    renderCart();
    const badge = $('#cartCount');
    badge.classList.remove('bump');
    void badge.offsetWidth;
    badge.classList.add('bump');
    toast('Peça adicionada à sacola');
  }
  function thumbHTML(p) {
    if (p.image)
      return `<img class="zoom" src="${esc(p.image)}" alt="${esc(p.name)}" width="600" height="800" loading="lazy" decoding="async">`;
    return `<div class="ph ph--mini" role="img" aria-label="${esc(p.name)}"><svg class="ico" aria-hidden="true"><use href="#i-hanger"/></svg></div>`;
  }
  function renderCart() {
    const count = cartCount();
    const btn = $('#cartBtn');
    $('#cartCount').textContent = count > 99 ? '99+' : count;
    btn.classList.toggle('has-items', count > 0);
    btn.setAttribute(
      'aria-label',
      count ? `Abrir sacola, ${count} ${count === 1 ? 'item' : 'itens'}` : 'Abrir sacola, vazia',
    );
    $('#cartSub').textContent = count ? `(${count} ${count === 1 ? 'item' : 'itens'})` : '';

    const body = $('#cartBody'),
      foot = $('#cartFoot');
    if (!cart.length) {
      foot.hidden = true;
      body.innerHTML = `<div class="cart-empty"><svg class="ico" aria-hidden="true"><use href="#i-bag"/></svg>
      <h3>Sua sacola está vazia</h3><p>Que tal dar uma olhadinha nas nossas peças? Tem muita novidade linda por aqui.</p>
      <a class="btn btn--primary" href="#categorias">Ver peças</a></div>`;
      return;
    }
    foot.hidden = false;
    body.innerHTML =
      '<ul class="cart-list">' +
      cart
        .map((i) => {
          const p = byId(i.id);
          return `<li class="cart-item" data-id="${esc(i.id)}" data-size="${esc(i.size)}">
      <div class="cart-item__thumb">${thumbHTML(p)}</div>
      <div>
        <p class="cart-item__name">${esc(p.name)}</p>
        <p class="cart-item__meta">Tamanho: ${esc(i.size)}</p>
        <p class="cart-item__price">${BRL(p.pricePix * i.qty)} <span class="cart-item__price-note">no Pix</span></p>
        <div class="qty" role="group" aria-label="Quantidade de ${esc(p.name)}, tamanho ${esc(i.size)}">
          <button type="button" data-cart="minus" aria-label="Diminuir quantidade" ${i.qty <= 1 ? 'disabled' : ''}>−</button>
          <output>${i.qty}</output>
          <button type="button" data-cart="plus" aria-label="Aumentar quantidade">+</button>
        </div>
      </div>
      <button type="button" class="remove" data-cart="remove" aria-label="Remover ${esc(p.name)} tamanho ${esc(i.size)} da sacola"><svg class="ico" aria-hidden="true"><use href="#i-trash"/></svg></button>
    </li>`;
        })
        .join('') +
      '</ul>';
    $('#cartTotal').textContent = BRL(cartTotal());

    const lines = cart.map((i, n) => {
      const p = byId(i.id);
      return `${n + 1}. ${p.name} — Tam. ${i.size} — ${i.qty}x — ${BRL(p.pricePix * i.qty)}`;
    });
    const msg =
      'Olá! Gostaria de finalizar meu pedido na MYLLER:\n\n' +
      lines.join('\n') +
      '\n\nTotal no Pix: ' +
      BRL(cartTotal()) +
      '\n\nPode me passar o valor do frete? Obrigada!';
    $('#checkoutBtn').href = waLink(msg);
  }
  $('#cartBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cart]');
    if (!b) return;
    const li = b.closest('.cart-item');
    const item = cart.find((i) => i.id === li.dataset.id && i.size === li.dataset.size);
    if (!item) return;
    const act = b.dataset.cart;
    if (act === 'plus') item.qty = Math.min(99, item.qty + 1);
    if (act === 'minus') item.qty = Math.max(1, item.qty - 1);
    if (act === 'remove') cart = cart.filter((i) => i !== item);
    saveCart();
    renderCart();
    if (act === 'remove') {
      const next = $('.remove', $('#cartBody')) || $('#cartBody a.btn');
      if (next) next.focus({ preventScroll: true });
    }
  });
  $('#cartBtn').addEventListener('click', () => openLayer($('#cartLayer')));

  /* ---------- 10. NEWSLETTER ---------- */
  (async function newsletter() {
    const form = $('#nlForm'),
      input = $('#nlEmail'),
      msg = $('#nlMsg');
    const valid = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    const show = (text, type) => {
      msg.className = 'nl__msg ' + (type ? 'is-' + type : '');
      msg.innerHTML =
        type === 'success'
          ? '<svg class="ico" aria-hidden="true"><use href="#i-check"/></svg><span></span>'
          : '<span></span>';
      $('span', msg).textContent = text;
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = input.value.trim().toLowerCase();
      input.removeAttribute('aria-invalid');
      if (!valid(email)) {
        input.setAttribute('aria-invalid', 'true');
        show('Digite um e-mail válido, como nome@email.com.', 'error');
        input.focus();
        return;
      }
      try {
        if (CONFIG.newsletterEndpoint) {
          const response = await fetch(CONFIG.newsletterEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
          });
          if (!response.ok) throw new Error('newsletter request failed');
          show(
            'Cadastro confirmado! Você vai receber nossas novidades em primeira mão.',
            'success',
          );
        } else {
          const message = `Olá! Quero receber novidades da MYLLER. Meu e-mail é ${email}.`;
          const popup = window.open(waLink(message), '_blank', 'noopener,noreferrer');
          if (!popup) throw new Error('newsletter WhatsApp window blocked');
          show('Abrimos o WhatsApp para confirmar seu cadastro.', 'success');
        }
        form.reset();
      } catch {
        show(
          'Não foi possível concluir agora. Tente novamente ou fale conosco pelo WhatsApp.',
          'error',
        );
      }
    });
    input.addEventListener('input', () => input.removeAttribute('aria-invalid'));
  })();

  /* ---------- 11. REVEAL ON SCROLL ---------- */
  let revealIO = null;
  function observeReveals(root) {
    const els = $$('.reveal:not(.is-visible)', root || document);
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    if (!revealIO) {
      revealIO = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (en.isIntersecting) {
              en.target.classList.add('is-visible');
              revealIO.unobserve(en.target);
            } // anima só uma vez
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
      );
    }
    els.forEach((el) => revealIO.observe(el));
  }

  /* ---------- 12. EXTRAS ---------- */
  /* Top bar: no mobile, se o texto não couber, alterna as duas frases com fade a cada 4s */
  (function topbar() {
    const bar = $('#topbar'),
      inner = $('#topbarMsg'),
      toggle = $('#topbarToggle');
    const spans = $$('span:not(.topbar__sep)', inner);
    let timer = null,
      idx = 0,
      paused = false;
    function stop() {
      clearInterval(timer);
      timer = null;
    }
    function start() {
      stop();
      if (paused) return;
      timer = setInterval(() => {
        spans[idx].classList.remove('is-on');
        idx = (idx + 1) % spans.length;
        spans[idx].classList.add('is-on');
      }, 4000);
    }
    function layout() {
      stop();
      inner.classList.remove('is-rotating', 'is-wrap');
      spans.forEach((s, i) => s.classList.toggle('is-on', i === 0));
      idx = 0;
      const avail = bar.clientWidth - (toggle ? toggle.offsetWidth : 0) - 48;
      if (inner.scrollWidth <= avail) return; // cabe: mostra tudo
      if (isReduced()) {
        inner.classList.add('is-wrap');
        return;
      }
      inner.classList.add('is-rotating');
      start();
    }
    layout();
    const pause = () => stop();
    const resume = () => {
      if (!paused && inner.classList.contains('is-rotating') && !isReduced()) start();
    };
    toggle?.addEventListener('click', () => {
      paused = !paused;
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.textContent = paused ? 'Retomar' : 'Pausar';
      if (paused) stop();
      else resume();
    });
    bar.addEventListener('mouseenter', pause);
    bar.addEventListener('mouseleave', resume);
    bar.addEventListener('focusin', pause);
    bar.addEventListener('focusout', resume);
    let rt;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(layout, 200);
    });
  })();

  /* Links de WhatsApp com a mensagem padrão (codificada) */
  $$('a[data-wa]').forEach((a) => {
    a.href = waLink(a.dataset.waMessage || CONFIG.defaultMsg);
  });
  $$('a[data-wa-policy]').forEach((a) => {
    a.href = waLink(CONFIG.policyMsg);
  });

  /* Inclinação 3D sutil (máx. 2,5°) nos cards — só com mouse */
  if (window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    let raf = 0;
    document.addEventListener(
      'pointermove',
      (e) => {
        if (isReduced() || raf) return;
        const card = e.target.closest && e.target.closest('.card');
        if (!card) return;
        const x = e.clientX,
          y = e.clientY;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const r = card.getBoundingClientRect();
          const px = ((x - r.left) / r.width - 0.5) * 2,
            py = ((y - r.top) / r.height - 0.5) * 2;
          card.style.setProperty('--ry', (px * 2.5).toFixed(2) + 'deg');
          card.style.setProperty('--rx', (-py * 2.5).toFixed(2) + 'deg');
        });
      },
      { passive: true },
    );
    document.addEventListener('pointerout', (e) => {
      const card = e.target.closest && e.target.closest('.card');
      if (card && !card.contains(e.relatedTarget)) {
        card.style.removeProperty('--rx');
        card.style.removeProperty('--ry');
      }
    });
  }

  /* ---------- 13. INIT ---------- */
  buildFilters();
  renderDrop();
  renderCollection();
  renderGrid();
  renderCart();
  initCarousel();
  initScrollspy();
  observeReveals(document);
  onScroll();
  window.__myllerReady = true;
})();
