const STORAGE_KEY = 'myller_theme_v1';
const media = window.matchMedia('(prefers-color-scheme: dark)');
const metaTheme = document.querySelector('meta[name="theme-color"]');

function readChoice() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function writeChoice(value) {
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Theme still works for this visit when storage is unavailable.
  }
}

function systemTheme() {
  return media.matches ? 'dark' : 'light';
}

function applyTheme(theme, explicit = false) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  if (metaTheme) metaTheme.content = theme === 'dark' ? '#0B1017' : '#285C80';
  const toggle = document.querySelector('#themeToggle');
  if (!toggle) return;
  const next = theme === 'dark' ? 'claro' : 'escuro';
  toggle.setAttribute('aria-label', `Ativar tema ${next}`);
  toggle.setAttribute('title', `Ativar tema ${next}`);
  toggle.setAttribute('aria-pressed', String(theme === 'dark'));
  toggle.querySelector('[data-theme-icon]').textContent = theme === 'dark' ? '☀' : '☾';
  if (explicit) writeChoice(theme);
}

function createToggle() {
  const actions = document.querySelector('.header__actions');
  const cart = document.querySelector('#cartBtn');
  if (!actions || !cart || document.querySelector('#themeToggle')) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-btn theme-toggle';
  button.id = 'themeToggle';
  button.innerHTML = '<span data-theme-icon aria-hidden="true">☾</span>';
  button.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
  });
  actions.insertBefore(button, cart);
}

createToggle();
applyTheme(readChoice() ?? systemTheme());
media.addEventListener?.('change', () => {
  if (!readChoice()) applyTheme(systemTheme());
});
