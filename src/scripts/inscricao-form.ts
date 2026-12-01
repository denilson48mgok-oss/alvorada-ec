function copyMessage(text: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText) return Promise.resolve(false);
  return navigator.clipboard.writeText(text).then(
    () => true,
    () => false,
  );
}

function initInscricaoForm(): void {
  const form = document.querySelector<HTMLFormElement>('[data-participe-form]');
  if (!form) return;

  const section = form.closest('section') ?? document;
  const perfilBtns = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-perfil-btn]'));
  const descEl = section.querySelector<HTMLElement>('[data-perfil-desc]:not([data-perfil-btn])');
  const extraLabelEl = form.querySelector<HTMLLabelElement>('[data-campo-extra-label]');
  const extraInput = form.querySelector<HTMLInputElement>('[data-campo-extra-input]');
  const msgBox = section.querySelector<HTMLElement>('[data-msg-box]');
  const msgPreview = section.querySelector<HTMLTextAreaElement>('[data-msg-preview]');
  const copyBtn = section.querySelector<HTMLButtonElement>('[data-copy-msg]');
  const whatsappLink = section.querySelector<HTMLAnchorElement>('[data-whatsapp-link]');
  const feedbackEl = section.querySelector<HTMLElement>('[data-form-feedback]');

  let activePerfil = perfilBtns.find((b) => b.getAttribute('aria-pressed') === 'true') ?? perfilBtns[0];

  const setFieldError = (name: string, message: string): void => {
    const errEl = form.querySelector<HTMLElement>(`[data-field-error="${name}"]`);
    const field = form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null;
    if (errEl) errEl.textContent = message;
    if (field) {
      if (message) field.setAttribute('aria-invalid', 'true');
      else field.removeAttribute('aria-invalid');
    }
  };

  const applyPerfil = (btn: HTMLButtonElement): void => {
    activePerfil = btn;
    for (const item of perfilBtns) {
      item.setAttribute('aria-pressed', String(item === btn));
    }

    const label = btn.dataset.extraLabel ?? 'Informação adicional';
    const placeholder = btn.dataset.extraPlaceholder ?? '';
    const isRequired = btn.dataset.extraRequired === 'true';

    if (descEl && btn.dataset.perfilDesc) {
      descEl.textContent = btn.dataset.perfilDesc;
    }
    if (extraLabelEl) {
      extraLabelEl.textContent = isRequired ? `${label} *` : `${label} (opcional)`;
    }
    if (extraInput) {
      extraInput.placeholder = placeholder;
      extraInput.required = isRequired;
    }
    setFieldError('extra', '');
  };

  perfilBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyPerfil(btn));
  });

  if (activePerfil) applyPerfil(activePerfil);

  const validateField = (field: HTMLInputElement, trimValue = false): string => {
    if (trimValue && field.type !== 'checkbox') field.value = field.value.trim();
    if (field.checkValidity() && (field.type === 'checkbox' || !field.required || field.value.trim().length > 0)) {
      return '';
    }
    if (field.name === 'nome') {
      return field.validity.tooShort
        ? 'Informe pelo menos 2 letras do seu nome.'
        : 'Informe seu nome completo.';
    }
    if (field.name === 'bairro') {
      return 'Informe seu bairro ou cidade (ex.: Centro, Perdizes/MG).';
    }
    if (field.name === 'extra') {
      const label = activePerfil?.dataset.extraLabel ?? 'este campo';
      return `Preencha "${label}".`;
    }
    if (field.name === 'lgpd') {
      return 'Marque a confirmação para gerar a mensagem local.';
    }
    return field.validationMessage || 'Verifique este campo.';
  };

  const fieldNames = ['nome', 'bairro', 'extra', 'lgpd'] as const;

  for (const name of fieldNames) {
    const field = form.elements.namedItem(name) as HTMLInputElement | null;
    if (!field) continue;
    const evt = field.type === 'checkbox' ? 'change' : 'input';
    field.addEventListener(evt, () => {
      if (field.getAttribute('aria-invalid') === 'true') {
        setFieldError(name, validateField(field, false));
      }
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    let firstInvalid: HTMLInputElement | null = null;

    for (const name of fieldNames) {
      const field = form.elements.namedItem(name) as HTMLInputElement | null;
      if (!field) continue;
      const err = validateField(field, true);
      setFieldError(name, err);
      if (err && !firstInvalid) firstInvalid = field;
    }

    if (firstInvalid) {
      firstInvalid.focus();
      if (feedbackEl) feedbackEl.textContent = 'Revise os campos destacados antes de gerar a mensagem.';
      return;
    }

    const nome = (form.elements.namedItem('nome') as HTMLInputElement).value.trim();
    const bairro = (form.elements.namedItem('bairro') as HTMLInputElement).value.trim();
    const extra = extraInput?.value.trim() ?? '';
    const obs = (form.elements.namedItem('obs') as HTMLTextAreaElement | null)?.value.trim() ?? '';
    const perfilLabel = activePerfil?.textContent?.trim() ?? 'Participação';
    const extraLabel = activePerfil?.dataset.extraLabel ?? 'Detalhe';

    const lines = [
      'Alvorada Esporte Clube — Pré-triagem',
      `Perfil: ${perfilLabel}`,
      `Nome: ${nome}`,
      `Bairro/Cidade: ${bairro}`,
    ];
    if (extra) lines.push(`${extraLabel}: ${extra}`);
    if (obs) lines.push(`Observações: ${obs}`);

    const text = lines.join('\n');

    if (msgPreview) msgPreview.value = text;
    if (msgBox) msgBox.hidden = false;

    if (whatsappLink) {
      const digits = (whatsappLink.dataset.whatsappNumero ?? '').replace(/\D/g, '');
      if (digits) {
        whatsappLink.href = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
      }
    }

    if (feedbackEl) {
      feedbackEl.textContent = 'Mensagem pronta. Copie o texto abaixo para entregar ou enviar à diretoria.';
    }
    msgPreview?.focus();
  });

  copyBtn?.addEventListener('click', async () => {
    const text = msgPreview?.value.trim();
    if (!text) return;
    const copied = await copyMessage(text);
    if (feedbackEl) {
      feedbackEl.textContent = copied
        ? 'Mensagem copiada para a área de transferência.'
        : 'Não foi possível copiar automaticamente. Selecione o texto acima e copie.';
    }
  });
}

initInscricaoForm();

export {};
