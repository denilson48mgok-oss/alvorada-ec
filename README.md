# Alvorada Esporte Clube — Site Institucional & Memorial Vivo (Perdizes/MG)

Portal estático em **Astro 5.x + CSS Nativo Moderno + Vanilla TypeScript** construído conforme `AGENTS.md` e `Especificacao_Site_Alvorada_EC_Perdizes.docx`.

## Documentação para Agentes e Manutenção
- **Regras e Especificação:** [`AGENTS.md`](AGENTS.md)
- **Arquitetura Modular e Contratos:** [`ARCHITECTURE.md`](ARCHITECTURE.md)

## Comandos Locais (Windows PowerShell)

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run check
```

### Build & Verificação para GitHub Pages (Subpath `/alvorada-ec`)

```powershell
$env:BASE_PATH = "/alvorada-ec"
npm.cmd run build
npm.cmd run verify
npm.cmd run preview -- --port 4321
```

### Build para Domínio Próprio / Outras Hospedagens (Raiz `/`)

```powershell
$env:BASE_PATH = "/"
$env:SITE_URL = "https://alvoradaec.com.br"
npm.cmd run build
```

## Deploy Automático
O workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) publica `dist/` automaticamente no GitHub Pages a cada push na branch `main`.
