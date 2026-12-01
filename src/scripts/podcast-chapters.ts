function initPodcastChapters(): void {
  const facade = document.querySelector<HTMLElement>('[data-podcast-facade][data-youtube-id]');
  if (!facade) return;

  const youtubeId = facade.dataset.youtubeId?.trim();
  if (!youtubeId) return;

  const playBtn = facade.querySelector<HTMLButtonElement>('[data-podcast-play]');
  const chapterBtns = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-chapter-seconds]'),
  );

  const loadEmbed = (seconds: number, chapterTitle?: string): void => {
    const start = Math.max(0, Math.floor(seconds));
    const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?start=${start}&autoplay=1&rel=0`;
    const title = chapterTitle
      ? `PodCast Alvorada Esporte Clube — ${chapterTitle}`
      : 'PodCast Alvorada Esporte Clube';

    const existing = facade.querySelector<HTMLIFrameElement>('iframe');
    if (existing) {
      existing.src = src;
      existing.title = title;
      return;
    }

    const iframe = document.createElement('iframe');
    iframe.src = src;
    iframe.title = title;
    iframe.allow =
      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = '0';
    iframe.style.display = 'block';
    facade.replaceChildren(iframe);
  };

  const markActiveChapter = (activeBtn: HTMLButtonElement | null): void => {
    for (const btn of chapterBtns) {
      if (btn === activeBtn) {
        btn.setAttribute('aria-current', 'true');
      } else {
        btn.removeAttribute('aria-current');
      }
    }
  };

  playBtn?.addEventListener('click', () => {
    markActiveChapter(null);
    loadEmbed(0);
  });

  chapterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const seconds = Number(btn.dataset.chapterSeconds ?? '0');
      markActiveChapter(btn);
      loadEmbed(Number.isFinite(seconds) ? seconds : 0, btn.dataset.chapterTitle);

      const rect = facade.getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > window.innerHeight) {
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        facade.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      }
    });
  });
}

initPodcastChapters();

export {};
