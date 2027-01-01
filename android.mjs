// Android / phone optimisation (2027-01-01): offline cache, honest install
// prompt, data-saver mode, and Android back closing the menu sheet first.
export function isSlowConnection(nav = navigator) {
  const c = nav.connection || {};
  return Boolean(c.saveData) || ['slow-2g', '2g', '3g'].includes(c.effectiveType || '');
}

export function initAndroid() {
  if (typeof window === 'undefined') return;
  const root = document.documentElement;
  if (isSlowConnection()) root.classList.add('data-saver');

  // Service worker: repeat visits fast, offline fallback. Never caches API/auth.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }

  // Honest install button: only when Chrome itself offers installation.
  let deferred = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    try {
      const dismissed = Number(localStorage.getItem('siwes-install-dismissed') || 0);
      if (Date.now() - dismissed < 30 * 24 * 3600 * 1000) return;
    } catch {}
    if (document.querySelector('.install-bar')) return;
    const bar = document.createElement('div');
    bar.className = 'install-bar';
    bar.innerHTML = '<span>Add SIWESPath to your home screen. It opens faster and works with poor network.</span>' +
      '<button type="button" class="btn coral install-yes">Install</button>' +
      '<button type="button" class="btn light install-no" aria-label="Not now">Not now</button>';
    document.body.appendChild(bar);
    bar.querySelector('.install-no').addEventListener('click', () => {
      try { localStorage.setItem('siwes-install-dismissed', String(Date.now())); } catch {}
      bar.remove();
    });
    bar.querySelector('.install-yes').addEventListener('click', async () => {
      bar.remove();
      if (!deferred) return;
      deferred.prompt();
      try { await deferred.userChoice; } catch {}
      deferred = null;
    });
  });

  // Android back closes the open menu sheet instead of leaving the page.
  const sheet = document.querySelector('.mobile-nav');
  if (!sheet || !window.history || !window.MutationObserver) return;
  let pushed = false;
  let closingFromPop = false;
  const observer = new MutationObserver(() => {
    const open = sheet.classList.contains('open');
    if (open && !pushed) {
      pushed = true;
      try { history.pushState({ siwesOverlay: true }, ''); } catch {}
    } else if (!open && pushed) {
      pushed = false;
      if (!closingFromPop && history.state && history.state.siwesOverlay) {
        try { history.back(); } catch {}
      }
      closingFromPop = false;
    }
  });
  observer.observe(sheet, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('popstate', () => {
    if (sheet.classList.contains('open')) {
      closingFromPop = true;
      sheet.classList.remove('open');
      document.querySelectorAll('.menu-toggle,.tab-more').forEach((t) => t.setAttribute('aria-expanded', 'false'));
      const toggle = document.querySelector('.menu-toggle');
      if (toggle) toggle.focus();
    }
  });
}
