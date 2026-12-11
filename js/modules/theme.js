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
  toggle.checked = theme === 'dark';
  if (explicit) writeChoice(theme);
}

function createToggle() {
  const actions = document.querySelector('.header__actions');
  const cart = document.querySelector('#cartBtn');
  if (!actions || !cart || document.querySelector('#themeToggle')) return;
  const wrapper = document.createElement('div');
  wrapper.className = 'toggleWrapper';
  wrapper.innerHTML = `
    <input class="input" id="themeToggle" type="checkbox" role="switch" aria-label="Ativar tema escuro">
    <label class="toggle" for="themeToggle">
      <span class="toggle__handler">
        <span class="crater crater--1"></span>
        <span class="crater crater--2"></span>
        <span class="crater crater--3"></span>
      </span>
      <span class="star star--1"></span>
      <span class="star star--2"></span>
      <span class="star star--3"></span>
      <span class="star star--4"></span>
      <span class="star star--5"></span>
      <span class="star star--6"></span>
    </label>`;
  const toggle = wrapper.querySelector('#themeToggle');
  toggle.addEventListener('change', () => {
    applyTheme(toggle.checked ? 'dark' : 'light', true);
  });
  actions.insertBefore(wrapper, cart);
}

createToggle();
applyTheme(readChoice() ?? systemTheme());
media.addEventListener?.('change', () => {
  if (!readChoice()) applyTheme(systemTheme());
});
