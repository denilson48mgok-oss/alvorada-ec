import type { Ata } from '../data/types';

function initSumulaModal(): void {
  const dataNode = document.querySelector<HTMLScriptElement>('script[data-sumulas-json]');
  const dialog = document.querySelector<HTMLDialogElement>('#modal-sumula');
  if (!dataNode?.textContent || !dialog) return;

  let atas: Ata[];
  try {
    atas = JSON.parse(dataNode.textContent) as Ata[];
  } catch {
    return;
  }

  const byId = new Map<string, Ata>(atas.map((ata) => [ata.id, ata]));
  const codigoEl = dialog.querySelector<HTMLElement>('[data-modal-codigo]');
  const eraEl = dialog.querySelector<HTMLElement>('[data-modal-era]');
  const tituloEl = dialog.querySelector<HTMLElement>('[data-modal-titulo]');
  const placarEl = dialog.querySelector<HTMLElement>('[data-modal-placar]');
  const localEl = dialog.querySelector<HTMLElement>('[data-modal-local]');
  const contextoEl = dialog.querySelector<HTMLElement>('[data-modal-contexto]');
  const textoEl = dialog.querySelector<HTMLElement>('[data-modal-texto]');
  const protagonistasEl = dialog.querySelector<HTMLElement>('[data-modal-protagonistas]');
  const protagonistasWrap = dialog.querySelector<HTMLElement>('[data-modal-protagonistas-wrap]');

  let lastTrigger: HTMLElement | null = null;

  const openAta = (id: string, trigger: HTMLElement): void => {
    const ata = byId.get(id);
    if (!ata) return;

    if (codigoEl) codigoEl.textContent = ata.codigo;
    if (eraEl) eraEl.textContent = `${ata.eraLabel} · ${ata.ano}`;
    if (tituloEl) tituloEl.textContent = ata.titulo;

    if (placarEl) {
      if (ata.placar) {
        placarEl.textContent = `Placar: ${ata.placar}`;
        placarEl.hidden = false;
      } else {
        placarEl.textContent = '';
        placarEl.hidden = true;
      }
    }

    if (localEl) localEl.textContent = ata.fichaCompleta.local;
    if (contextoEl) contextoEl.textContent = ata.fichaCompleta.contexto;
    if (textoEl) textoEl.textContent = ata.fichaCompleta.textoAta;

    if (protagonistasEl) {
      protagonistasEl.replaceChildren();
      const nomes = ata.fichaCompleta.protagonistas;
      if (protagonistasWrap) protagonistasWrap.hidden = nomes.length === 0;
      for (const nome of nomes) {
        const li = document.createElement('li');
        li.textContent = nome;
        protagonistasEl.append(li);
      }
    }

    lastTrigger = trigger;
    if (!dialog.open) dialog.showModal();
  };

  document.querySelectorAll<HTMLButtonElement>('[data-sumula-trigger]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.sumulaTrigger;
      if (id) openAta(id, btn);
    });
  });

  dialog.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    if (target === dialog || target?.closest('[data-modal-close]')) {
      dialog.close();
    }
  });

  dialog.addEventListener('close', () => {
    lastTrigger?.focus();
    lastTrigger = null;
  });
}

initSumulaModal();
