const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function copyText(text: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText) return Promise.resolve(false);
  return navigator.clipboard.writeText(text).then(
    () => true,
    () => false,
  );
}

function initReveals(): void {
  const targets = document.querySelectorAll<HTMLElement>('.reveal, .arch-draw');
  if (!targets.length) return;

  if (reducedMotion() || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    },
    { threshold: 0.12 },
  );

  targets.forEach((el) => io.observe(el));
}

function initHeaderScroll(): void {
  const sentinel = document.querySelector<HTMLElement>('[data-header-sentinel]');
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!sentinel || !header || !('IntersectionObserver' in window)) return;

  new IntersectionObserver((entries) => {
    const entry = entries[0];
    if (entry) header.classList.toggle('is-scrolled', !entry.isIntersecting);
  }).observe(sentinel);
}

function initMobileMenu(): void {
  const dialog = document.querySelector<HTMLDialogElement>('[data-menu-dialog]');
  const openBtn = document.querySelector<HTMLButtonElement>('[data-menu-open]');
  if (!dialog || !openBtn) return;

  let closedByLink = false;

  openBtn.addEventListener('click', () => {
    if (dialog.open) return;
    closedByLink = false;
    dialog.showModal();
    openBtn.setAttribute('aria-expanded', 'true');
  });

  dialog.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (target === dialog || target.closest('[data-menu-close]')) {
      dialog.close();
      return;
    }
    if (target.closest('[data-menu-link]')) {
      closedByLink = true;
      dialog.close();
    }
  });

  dialog.addEventListener('close', () => {
    openBtn.setAttribute('aria-expanded', 'false');
    if (!closedByLink) openBtn.focus();
    closedByLink = false;
  });
}

function runCounter(el: HTMLElement): void {
  if (el.dataset.counted === '1') return;
  el.dataset.counted = '1';

  const target = Number(el.dataset.counterTarget);
  const prefix = el.dataset.counterPrefix ?? '';
  const suffix = el.dataset.counterSuffix ?? '';
  if (!Number.isFinite(target)) return;

  if (reducedMotion() || target <= 0) {
    el.textContent = `${prefix}${target}${suffix}`;
    return;
  }

  const duration = 650;
  const start = performance.now();

  const tick = (now: number) => {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - (1 - progress) ** 3;
    el.textContent = `${prefix}${Math.round(target * eased)}${suffix}`;
    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      el.textContent = `${prefix}${target}${suffix}`;
    }
  };

  requestAnimationFrame(tick);
}

function initCounters(): void {
  const counters = document.querySelectorAll<HTMLElement>('[data-counter-target]');
  if (!counters.length) return;

  if (reducedMotion() || !('IntersectionObserver' in window)) {
    counters.forEach(runCounter);
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        runCounter(entry.target as HTMLElement);
        io.unobserve(entry.target);
      }
    },
    { threshold: 0.25 },
  );

  counters.forEach((el) => io.observe(el));
}

function initTabs(
  listSelector: string,
  tabAttr: string,
  panelAttr: string,
  onActivate?: (panel: HTMLElement) => void,
): void {
  const tablists = document.querySelectorAll<HTMLElement>(listSelector);

  tablists.forEach((tablist) => {
    const scope = tablist.closest('section') ?? document;
    const tabs = Array.from(tablist.querySelectorAll<HTMLButtonElement>(`[${tabAttr}]`));
    const panels = Array.from(scope.querySelectorAll<HTMLElement>(`[${panelAttr}]`));
    if (!tabs.length || !panels.length) return;

    const activate = (nextTab: HTMLButtonElement, moveFocus: boolean) => {
      const key = nextTab.getAttribute(tabAttr);
      if (key === null) return;

      for (const tab of tabs) {
        const selected = tab === nextTab;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
      }

      for (const panel of panels) {
        const match = panel.getAttribute(panelAttr) === key;
        const wasHidden = panel.hidden;
        panel.hidden = !match;
        if (match && wasHidden && onActivate) onActivate(panel);
      }

      if (moveFocus) nextTab.focus();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab, false));
      tab.addEventListener('keydown', (event) => {
        let nextIndex = -1;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        else return;

        event.preventDefault();
        const targetTab = tabs[nextIndex];
        if (targetTab) activate(targetTab, true);
      });
    });
  });
}

function initCnpjCopy(): void {
  const btn = document.querySelector<HTMLButtonElement>('[data-copy-cnpj]');
  const feedback = document.querySelector<HTMLElement>('[data-cnpj-feedback]');
  if (!btn || !feedback) return;

  let timer = 0;

  btn.addEventListener('click', async () => {
    const cnpj = btn.dataset.cnpj?.trim();
    if (!cnpj) return;
    const copied = await copyText(cnpj);
    feedback.textContent = copied
      ? `CNPJ copiado: ${cnpj}`
      : `Não foi possível copiar automaticamente. CNPJ: ${cnpj}`;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      feedback.textContent = '';
    }, 5000);
  });
}

initReveals();
initHeaderScroll();
initMobileMenu();
initCounters();

initTabs('[data-stars-tabs]', 'data-star-tab', 'data-star-panel', (panel) => {
  if (!reducedMotion() && typeof panel.animate === 'function') {
    panel.animate(
      [
        { opacity: 0, transform: 'translateY(6px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }
});

initTabs('[data-retomada-tabs]', 'data-retomada-tab', 'data-retomada-panel', (panel) => {
  panel.querySelectorAll<HTMLElement>('[data-counter-target]').forEach(runCounter);
});

initCnpjCopy();

export {};
