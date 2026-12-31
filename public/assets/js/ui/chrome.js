/**
 * Shared site chrome behaviors: mobile menu drawer, currency switcher sync,
 * and accessible toast feedback.
 */

import { CURRENCY_CODES, CURRENCIES } from '../engine/currency.js';
import { loadCurrency, saveCurrency, loadTheme, saveTheme } from './storage.js';

let toastTimer = null;

export function showToast(message) {
  let toast = document.getElementById('site-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'site-toast';
    toast.className = 'site-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3200);
}

export function initSiteChrome({ onCurrencyChange } = {}) {
  // Theme Switcher (Light-First Editorial + Dark Executive Mode)
  const applyTheme = (mode) => {
    document.documentElement.setAttribute('data-theme', mode);
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      const isDark = mode === 'dark';
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('title', isDark ? 'Switch to Light Editorial Mode' : 'Switch to Dark Executive Mode');
      btn.innerHTML = isDark
        ? '<span aria-hidden="true">&#9728;</span><span class="theme-label">Light</span>'
        : '<span aria-hidden="true">&#9790;</span><span class="theme-label">Dark</span>';
    }
  };

  let activeTheme = loadTheme();
  // Auto-inject theme toggle button into .header-controls on every page so all 9 pages stay in sync
  const controls = document.querySelector('.header-controls');
  if (controls && !document.getElementById('theme-toggle')) {
    const themeBtn = document.createElement('button');
    themeBtn.id = 'theme-toggle';
    themeBtn.className = 'theme-toggle';
    themeBtn.type = 'button';
    themeBtn.setAttribute('aria-label', 'Toggle dark mode');
    const menuToggle = document.getElementById('mobile-menu-toggle');
    if (menuToggle && menuToggle.parentNode === controls) {
      controls.insertBefore(themeBtn, menuToggle);
    } else {
      controls.appendChild(themeBtn);
    }
  }
  applyTheme(activeTheme);
  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    activeTheme = saveTheme(activeTheme === 'dark' ? 'light' : 'dark');
    applyTheme(activeTheme);
  });

  // Mobile navigation toggle
  const menuBtn = document.getElementById('mobile-menu-toggle');
  const nav = document.getElementById('primary-nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', () => {
      const expanded = menuBtn.getAttribute('aria-expanded') === 'true';
      menuBtn.setAttribute('aria-expanded', String(!expanded));
      nav.classList.toggle('open', !expanded);
    });
  }

  // Reporting currency selector (suite-wide)
  const currencySelect = document.getElementById('global-currency-select');
  let activeCurrency = loadCurrency();
  if (currencySelect) {
    currencySelect.innerHTML = CURRENCY_CODES.map(
      (code) => `<option value="${code}">${CURRENCIES[code].label}</option>`
    ).join('');
    currencySelect.value = activeCurrency;
    currencySelect.addEventListener('change', () => {
      activeCurrency = saveCurrency(currencySelect.value);
      updateCurrencyBadges(activeCurrency);
      if (typeof onCurrencyChange === 'function') {
        onCurrencyChange(activeCurrency);
      }
    });
  }

  updateCurrencyBadges(activeCurrency);
  return {
    getCurrency: () => activeCurrency,
    setCurrency: (code) => {
      activeCurrency = saveCurrency(code);
      if (currencySelect) currencySelect.value = activeCurrency;
      updateCurrencyBadges(activeCurrency);
    },
  };
}

export function updateCurrencyBadges(code) {
  const sym = CURRENCIES[code]?.symbol || '$';
  document.querySelectorAll('[data-currency-symbol]').forEach((el) => {
    el.textContent = sym;
  });
  document.querySelectorAll('[data-currency-code]').forEach((el) => {
    el.textContent = code;
  });
}

export function parseNumericInput(el) {
  if (!el) return NaN;
  const raw = String(el.value).trim();
  if (raw === '') return NaN;
  const num = Number(raw);
  return Number.isFinite(num) ? num : NaN;
}

export function renderWarnings(container, warnings) {
  if (!container) return;
  if (!warnings || warnings.length === 0) {
    container.innerHTML = '';
    container.setAttribute('hidden', '');
    return;
  }
  container.removeAttribute('hidden');
  container.innerHTML = warnings
    .map(
      (w) => `
    <div class="alert alert-${w.severity}" role="${w.severity === 'error' ? 'alert' : 'status'}">
      <strong>${w.severity === 'error' ? 'Input Check:' : w.severity === 'info' ? 'Insight:' : 'Risk Alert:'}</strong>
      <span>${w.message}</span>
    </div>`
    )
    .join('');
}

export function highlightFieldErrors(form, warnings) {
  if (!form) return;
  form.querySelectorAll('.input-invalid').forEach((el) => el.classList.remove('input-invalid'));
  if (!warnings) return;
  for (const w of warnings) {
    if (w.severity === 'error' && w.field) {
      const target = form.querySelector(`[name="${w.field}"]`);
      if (target) target.classList.add('input-invalid');
    }
  }
}
