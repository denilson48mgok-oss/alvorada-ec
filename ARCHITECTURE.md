# ARCHITECTURE.md — Guia Técnico e Modular para Agentes e Mantenedores

Este documento orienta agentes de código e desenvolvedores que forem adicionar funcionalidades, atualizar dados ou migrar o site do **Alvorada Esporte Clube (Perdizes/MG)** sem quebrar a identidade visual, os contratos de interatividade ou a compatibilidade estática.

---

## 1. Visão Geral e Stack

- **SSG:** Astro 5.x com `output: 'static'` e `trailingSlash: 'always'` (`astro.config.mjs`).
- **Estilização:** CSS nativo em camadas (`@layer reset, base, layout, components, utilities, motion`) mais `<style>` scoped por componente Astro.
- **Reatividade:** TypeScript compilado para ES Modules nativos em `src/scripts/*.ts`, somado a APIs nativas do navegador (`<dialog>`, `<details>`, Popover API, Constraint Validation API, Clipboard API, Web Animations API).
- **Fontes:** Pacotes locais `@fontsource/*` (apenas os pesos especificados, importados em `src/layouts/BaseLayout.astro`).
- **Proibições absolutas (ver `AGENTS.md`):** Nunca instalar React/Vue/Svelte/Tailwind/GSAP/jQuery/Swiper, nem adicionar rotas `/api/*` ou backend.
- **Orçamento de build:** Total JS client-side **<= 15 KB (gzip)** e CSS total **<= 25 KB (gzip)**. O script `npm.cmd run verify` mede isso automaticamente em `dist/`.

---

## 2. Mapa de Diretórios

```text
├── .github/workflows/deploy.yml   # Build & deploy automático para GitHub Pages (Node 22)
├── astro.config.mjs               # Parametriza SITE_URL e BASE_PATH (default /alvorada-ec)
├── public/
│   ├── .nojekyll                  # Obrigatório para servir _astro/ no GitHub Pages
│   ├── favicon.svg                # Ícone em grená e ouro
│   ├── og-alvorada.png            # Imagem Open Graph 1200x630
│   ├── robots.txt
│   └── media/                     # Fotos reais (.webp/.avif) enviadas pela diretoria
├── scripts/
│   └── verify-site.mjs            # Checagem automatizada pós-build (orçamento, links, JSONs)
└── src/
    ├── utils/url.ts               # Helper obrigatório withBase() para subpath/domínio
    ├── data/                      # Fonte única dos dados (JSONs tipados por types.ts)
    ├── styles/                    # tokens.css, reset.css, layout.css, motion.css
    ├── layouts/BaseLayout.astro   # Head SEO, JSON-LD, fontes locais, Header/Footer
    ├── scripts/                   # 5 módulos client-side independentes
    ├── components/                # Seções desacopladas e SVG autorais
    └── pages/                     # index.astro, memoria.astro, 404.astro
```

---

## 3. Como Atualizar Dados de Forma Modular (Sem Quebrar Layout)

Toda alteração de conteúdo institucional, jogos, títulos, atas, ídolos, podcast ou contatos deve ser feita exclusivamente em `src/data/*.json`, respeitando as interfaces em [`src/data/types.ts`](src/data/types.ts):

| Necessidade | Arquivo | Regras |
| --- | --- | --- |
| Contatos oficiais (`whatsappNumero`, `instagramUrl`, `email`) | `src/data/clube.json` | Deixar `""` enquanto pendente. Ao preencher `whatsappNumero` (somente dígitos com DDI `55...`), o `Footer` exibe o canal e o `ParticipeSection` ativa o botão `wa.me` automaticamente. |
| Novo título ou revisão das 7 estrelas | `src/data/titulos.json` | Manter `estrelasTubalVilela` com os 7 itens oficiais. `adversario`, `placar` e `local` aceitam `null` (componentes omitem o campo sem quebrar layout). |
| Nova ata no Livro de Súmulas | `src/data/linha-do-tempo.json` | Usar `era` válida: `'pioneiros' \| 'anos-80-90' \| 'tetra' \| 'retomada'`. `placar` e `foto` aceitam `null`. |
| Novo placar, modalidade ou pergunta no FAQ | `src/data/retomada-2026.json` | `pilares` aceita `adulto`, `base` e `horizontes` (com `metricas` numéricas para os contadores). |
| Fotos reais em `public/media/` | `public/media/` + JSONs | Colocar `.webp` otimizado em `public/media/` e definir `"foto": "media/arquivo.webp"` (caminho relativo **sem** barra inicial duplicada, pois os componentes aplicam `withBase(foto)`). Os slots já reservam `aspect-ratio: 4/3` para zero CLS. |
| Escudo oficial vetorizado | `src/components/EscudoAlvorada.astro` | Substituir o SVG geométrico provisório mantendo props (`size`, `className`, `decorative`). |

---

## 4. Contratos `data-*` entre Componentes Astro e Scripts (`src/scripts/*.ts`)

Se editar HTML em qualquer componente, **preserve estes seletores exatos** (ou atualize ambos os lados em conjunto e rode `npm.cmd run verify`):

| Script | Componente(s) | Contratos `data-*` / IDs |
| --- | --- | --- |
| `motion-fallback.ts` | `BaseLayout`, `Header`, `FaixaEstrelas`, `RetomadaSection`, `Footer` | `.reveal`, `.arch-draw` (recebem `.is-visible`); `[data-header-sentinel]`, `[data-header]`; `[data-menu-open]`, `[data-menu-dialog]`, `[data-menu-close]`, `[data-menu-link]`; `[data-stars-tabs]`, `[data-star-tab]`, `[data-star-panel]`; `[data-retomada-tabs]`, `[data-retomada-tab]`, `[data-retomada-panel]`, `[data-counter-target]` (`data-counter-prefix`, `data-counter-suffix`); `[data-copy-cnpj]` (`data-cnpj`), `[data-cnpj-feedback]`. |
| `filtros-acervo.ts` | `LivroSumulas.astro` | `[data-era-filter]`, `[data-sumula-card]` (`data-era`), `[data-sumula-count]`. Sincroniza `?era=<slug>` via `URLSearchParams`. |
| `sumula-modal.ts` | `LivroSumulas.astro` | `script[data-sumulas-json]`, `[data-sumula-trigger]`, `#modal-sumula`, `[data-modal-codigo]`, `[data-modal-era]`, `[data-modal-titulo]`, `[data-modal-placar]`, `[data-modal-local]`, `[data-modal-contexto]`, `[data-modal-texto]`, `[data-modal-protagonistas]`, `[data-modal-protagonistas-wrap]`, `[data-modal-close]`. |
| `podcast-chapters.ts` | `PodcastArchive.astro` | `[data-podcast-facade][data-youtube-id]`, `[data-podcast-play]`, `[data-chapter-seconds]`, `[data-chapter-title]`. **Regra:** nunca embutir `<iframe>` do YouTube no HTML estático; injetar somente após clique. |
| `inscricao-form.ts` | `ParticipeSection.astro` | `[data-participe-form]`, `[data-perfil-btn]` (`data-extra-label`, `data-extra-placeholder`, `data-extra-required`, `data-perfil-desc`), `[data-campo-extra-label]`, `[data-campo-extra-input]`, `[data-field-error="<campo>"]`, `[data-msg-box]`, `[data-msg-preview]`, `[data-copy-msg]`, `[data-whatsapp-link][data-whatsapp-numero]`, `[data-form-feedback]`. |

---

## 5. Regras de Ouro para Novas Funcionalidades

1. **Sempre usar `withBase(path)` (`src/utils/url.ts`):** Nunca escrever `href="/memoria/"` ou `src="/media/foto.webp"` hardcoded. Em subpaths (`/alvorada-ec/`), caminhos absolutos sem `withBase()` quebram.
2. **Ordem da cascata CSS:** `src/styles/reset.css` declara `@layer reset, base, layout, components, utilities, motion;`. Estilos `<style>` de componentes `.astro` ficam fora de `@layer` e vencem as camadas base naturalmente, sem `!important`.
3. **Tokens únicos (`src/styles/tokens.css`):** Não criar cores fora da paleta oficial (`--color-grena`, `--color-grena-deep`, `--color-paper`, `--color-linen`, `--color-gold`, `--color-ink`, `--color-pitch`) nem trocar fontes.
4. **Acessibilidade e Movimento:** Manter apenas um `<h1>` por página, alvos tocáveis `>= 44px`, `aria-live="polite"` para feedbacks dinâmicos, e respeitar `@media (prefers-reduced-motion: reduce)`.
5. **Reutilização de seções:** `LivroSumulas` aceita `showAllByDefault` e `MemorialHall` aceita `expanded`; evite duplicar marcação entre páginas.

---

## 6. Portabilidade e Migração de Hospedagem

O site é 100% estático (`dist/`) e não depende do GitHub Pages:

- **GitHub Pages em subpath** (padrão): `BASE_PATH=/alvorada-ec` e `SITE_URL=https://<usuario>.github.io`.
- **Domínio próprio, Cloudflare Pages, Netlify ou Vercel** (raiz `/`): definir `BASE_PATH=/` e `SITE_URL=https://alvoradaec.com.br` nas variáveis de build, mantendo `npm run build` como comando e `dist` como diretório publicado.

---

## 7. Checklist de Validação Obrigatória

Execute sempre após alterações (no PowerShell do Windows, usar `npm.cmd`):

```powershell
npm.cmd run check
$env:BASE_PATH = "/alvorada-ec"; npm.cmd run build
npm.cmd run verify
$env:BASE_PATH = "/"; npm.cmd run build
```
