function initFiltrosAcervo(): void {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-era-filter]'));
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-sumula-card]'));
  const countEl = document.querySelector<HTMLElement>('[data-sumula-count]');
  if (!buttons.length || !cards.length) return;

  const validEras = new Set(buttons.map((b) => b.dataset.eraFilter ?? ''));

  const readEraFromUrl = (): string => {
    const param = new URLSearchParams(location.search).get('era') ?? 'todas';
    return validEras.has(param) ? param : 'todas';
  };

  const applyEra = (era: string, syncUrl: boolean): void => {
    const active = validEras.has(era) ? era : 'todas';

    for (const btn of buttons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.eraFilter === active));
    }

    let visible = 0;
    for (const card of cards) {
      const show = active === 'todas' || card.dataset.era === active;
      card.hidden = !show;
      if (show) visible += 1;
    }

    if (countEl) {
      countEl.textContent =
        visible === 1 ? '1 ata registrada' : `${visible} atas registradas`;
    }

    if (syncUrl) {
      const url = new URL(location.href);
      if (active === 'todas') {
        url.searchParams.delete('era');
      } else {
        url.searchParams.set('era', active);
      }
      history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyEra(btn.dataset.eraFilter ?? 'todas', true);
    });
  });

  window.addEventListener('popstate', () => applyEra(readEraFromUrl(), false));
  applyEra(readEraFromUrl(), false);
}

initFiltrosAcervo();

export {};
