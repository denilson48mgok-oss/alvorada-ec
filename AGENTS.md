# AGENTS.md — Alvorada Esporte Clube (Perdizes/MG)

> **FONTE ABSOLUTA DA VERDADE:** O documento `Especificacao_Site_Alvorada_EC_Perdizes.docx` é a especificação soberana deste projeto. Em caso de dúvida sobre identidade, história, cores, tipografia, estrutura ou comportamento, siga estritamente o que está definido lá. **Não improvise, não invente fatos históricos e não adicione dependências fora do escopo.**

---

## 1. Contexto do Projeto

- **Beneficiário:** Alvorada Esporte Clube (AEC) — Perdizes, Minas Gerais.
- **CNPJ:** `07.136.133/0001-39`
- **Sede:** R. Antônio Simões Borges, 153 — Perdizes/MG — CEP 38170-000.
- **Estádio Mandante:** Estádio Municipal Jaime Afonso dos Reis.
- **Objetivo:** Site institucional, memorial vivo e portal multiesportivo, 100% estático, rápido, interativo com recursos nativos do navegador e pronto para deploy no **GitHub Pages**.

---

## 2. Stack Autorizada vs. Proibições Absolutas

### Permitido
- **Framework SSG:** Astro 5.x (`output: 'static'`).
- **Estilização:** CSS Nativo Moderno (`@layer`, Custom Properties, Grid, Subgrid, Nesting, `:has()`, Container Queries).
- **Reatividade:** Vanilla JavaScript / TypeScript (ES Modules), Web Components nativos (`HTMLElement`) e APIs nativas (`<dialog>`, `<details>`, Popover API, Constraint Validation API, Clipboard API).
- **Animações:** CSS Scroll-Driven Animations (`animation-timeline: view()`) com fallback via `IntersectionObserver`, Web Animations API e `@starting-style`.
- **Fontes:** Pacotes `@fontsource/*` (preferencial) ou Google Fonts otimizado com `preconnect` e `display=swap`.
- **Dados:** Arquivos JSON tipados em `src/data/` (zero CMS, zero backend, zero banco de dados).

### Estritamente Proibido
- **NÃO instalar:** React, Vue, Svelte, Solid, Preact, Alpine.js, HTMX.
- **NÃO instalar:** Tailwind CSS, Bootstrap, Bulma, MUI, Shadcn ou qualquer framework CSS.
- **NÃO instalar:** GSAP, Framer Motion, Lottie, Swiper, AOS.js, jQuery ou bibliotecas de animação/carrossel.
- **NÃO criar:** Rotas de API (`/api/*`), SSR ou qualquer dependência de servidor em runtime.

---

## 3. Orçamento de Performance (Performance Budget)

- **JavaScript client-side total:** máximo **15 KB (gzip)** somando todos os scripts.
- **CSS total:** máximo **25 KB (gzip)**.
- **Lighthouse (Mobile e Desktop):** Performance `>= 98`, Acessibilidade `>= 98`, Boas Práticas `= 100`, SEO `= 100`.
- **Zero erros no console** e **zero CLS** (reservar `aspect-ratio` em todos os blocos de mídia).

---

## 4. Direção de Arte: Editorial Esportivo Modernista Mineiro

O site deve parecer uma edição especial de almanaque esportivo impresso com microinterações táteis — combinando o modernismo arquitetônico do escudo (inspirado no **Palácio da Alvorada**, em Brasília) com a estética dos cadernos de súmulas datilografadas de Wagner Gaioso.

### Regras Anti-IA Genérica (Bloqueio Obrigatório)
1. **ZERO** gradientes roxo/ciano/azul futurista, blobs difusos, glassmorphism gratuito ou sombras difusas pesadas.
2. **ZERO** grids preguiçosos de "3 cards idênticos com ícone redondo, título e 2 linhas". Cada seção deve ter ritmo editorial próprio (assimetria 7/5, fichário de súmulas, faixa horizontal interativa, placar tipográfico).
3. **ZERO** copy genérica de IA (ex.: *"Elevando o esporte a outro nível"*, *"Onde a paixão encontra a excelência"*). Use voz mineira, concreta e orgulhosa (ex.: *"Grená e branco desde os anos 60"*, *"Sete estrelas no peito, raízes em Perdizes"*).
4. **ZERO** imagens stock genéricas de estádios europeus. Na ausência de fotos reais do clube, use composições tipográficas, gráficos SVG arquitetônicos e slots limpos preparados para substituição.
5. **Assinatura Gráfica Exclusiva:** Usar o componente `<ArchDivider />` e marca d'água em SVG inline inspirados nas colunas do **Palácio da Alvorada** (traço `1.5px` em `--color-gold` ou `--color-border`, animado via `stroke-dashoffset`).

### Tokens de Cor Oficiais (`src/styles/tokens.css`)
- `--color-grena`: `#6E1423` (Primária)
- `--color-grena-deep`: `#2B080F` (Fundo escuro — nunca usar `#000000` puro)
- `--color-grena-vivid`: `#961C31` (Hover/Focus)
- `--color-paper`: `#F6F3EC` (Fundo principal claro — substitui `#FFFFFF`)
- `--color-linen`: `#EBE5D9` (Superfícies alternadas, fichas e tabelas)
- `--color-white`: `#FFFFFF` (Texto sobre fundos escuros)
- `--color-gold`: `#C89B3C` (Uso cirúrgico `< 5%`: 7 estrelas, anos de título, linhas de 1px)
- `--color-ink`: `#1C1517` (Texto principal)
- `--color-ink-muted`: `#574B4E` (Metadados e legendas)
- `--color-pitch`: `#2E5A36` (Badges discretos de status esportivo)
- `--color-border`: `#D8CFC2` (Divisórias editoriais de 1px)

### Tipografia Oficial (Evitar Inter, Roboto, Poppins, Montserrat)
- **Display / Hero / Placares:** `Barlow Condensed` (700, 800) — `uppercase`, `font-variant-numeric: tabular-nums`.
- **Memória / Citações / Hino:** `Newsreader` (400, 500, normal e itálico).
- **Corpo / Interface:** `DM Sans` (400, 500, 700) — `max-width: 65ch`.
- **Metadados / Súmulas / Datas:** `JetBrains Mono` (400, 500) — `uppercase`.

---

## 5. Compatibilidade Obrigatória com GitHub Pages

1. **`public/.nojekyll`:** Deve existir na raiz de `public/` para evitar que o Jekyll bloqueie `_astro/`.
2. **`astro.config.mjs`:** Configurar `output: 'static'`, `trailingSlash: 'always'`, `compressHTML: true`, e parametrizar `site` e `base` via `process.env.SITE_URL` e `process.env.BASE_PATH` (fallback `/alvorada-ec`).
3. **Helper `src/utils/url.ts` (`withBase`):** **TODOS** os `href` internos, `src` de arquivos em `public/`, favicons e imagens Open Graph devem passar por `withBase(path)`. **Nunca** usar caminhos absolutos hardcoded como `href="/historia"` ou `src="/media/foto.webp"`.
4. **Deploy Automático:** Incluir `.github/workflows/deploy.yml` usando `withastro/action@v3` (Node 22) e `actions/deploy-pages@v4`.
5. **Página 404:** Criar `src/pages/404.astro` editorial com retorno à home via `withBase('')`.

---

## 6. Estrutura de Diretórios Esperada

```text
alvorada-ec/
├── .github/workflows/deploy.yml
├── public/
│   ├── .nojekyll
│   ├── favicon.svg
│   ├── robots.txt
│   └── media/
├── src/
│   ├── data/
│   │   ├── clube.json
│   │   ├── titulos.json
│   │   ├── linha-do-tempo.json
│   │   ├── memoria.json
│   │   ├── retomada-2026.json
│   │   └── podcast.json
│   ├── styles/
│   │   ├── tokens.css
│   │   ├── reset.css
│   │   ├── layout.css
│   │   └── motion.css
│   ├── scripts/
│   │   ├── motion-fallback.ts
│   │   ├── filtros-acervo.ts
│   │   ├── sumula-modal.ts
│   │   ├── podcast-chapters.ts
│   │   └── inscricao-form.ts
│   ├── utils/url.ts
│   ├── layouts/BaseLayout.astro
│   ├── components/
│   │   ├── Header.astro
│   │   ├── HeroAlvorada.astro
│   │   ├── FaixaEstrelas.astro
│   │   ├── RetomadaSection.astro
│   │   ├── LivroSumulas.astro
│   │   ├── MemorialHall.astro
│   │   ├── PodcastArchive.astro
│   │   ├── ParticipeSection.astro
│   │   ├── ArchDivider.astro
│   │   └── Footer.astro
│   └── pages/
│       ├── index.astro
│       ├── memoria.astro
│       └── 404.astro
└── astro.config.mjs
```

---

## 7. Regras de Dados Verificados e Pendências da Diretoria

- **Mantenha 100% dos dados desacoplados em `src/data/*.json`.**
- **Fatos obrigatórios verificados:**
  - 7 estrelas = Heptacampeão da Copa Regional Tubal Vilela (Tri anos 1970 + 2001, 2002, 2004, 2006).
  - Presidente atual (2025–2026): Samir (autor do último gol da história do Tubal Vilela em 2006).
  - Retomada 2026: 6 primeiros amistosos adultos invictos (5V, 1E vs Pedrinópolis); 1ª categoria de base da história (vice-campeã invicta da Liga União, 3 atletas encaminhados ao Uberaba Sport); convênio municipal para faixa etária de **9 a 59 anos**; expansão anunciada para novas modalidades esportivas.
  - Podcast oficial (Lei Aldir Blanc, Canal STV, jul/2026): YouTube ID `8ZZ_FB0OPzE` com os 9 capítulos cronológicos definidos na especificação.
- **Tratamento de Pendências (`[PENDENTE DIRETORIA]`):**
  - **Escudo oficial:** Criar componente SVG geométrico provisório digno (arco do Palácio da Alvorada + monograma AEC + 7 estrelas) com comentário claro para substituição.
  - **Contatos (`whatsappNumero`, `instagramUrl`, `email`):** Deixar vazios em `src/data/clube.json`. Se estiverem vazios, ocultar ícones quebrados e fazer o formulário de pré-triagem gerar a mensagem pronta com botão **"Copiar mensagem"** + feedback acessível (`aria-live="polite"`).

---

## 8. Checklist de Interatividade Nativa Obrigatória

- [ ] **Header & Menu Mobile:** Mudança de estado via scroll/sentinela + menu mobile em `<dialog>` nativo com `@starting-style`.
- [ ] **Faixa das 7 Estrelas:** Alternador interativo dos 7 títulos do Tubal Vilela (`aria-selected` + Web Animations API).
- [ ] **A Retomada (2025–2026):** Abas acessíveis com navegação por teclado (Adulto 2026, Base Inédita, Novos Horizontes) + contadores animados via `IntersectionObserver` e `requestAnimationFrame`.
- [ ] **Livro de Súmulas (1963–2026):** Filtros por era sincronizados com `URLSearchParams` (`?era=...`) + botão "Ler Súmula" abrindo `<dialog>` estilizado como ata datilografada.
- [ ] **Memória Viva:** Popovers nativos (`popovertarget`) para os causos ("A Escalação do Zoológico", "Milionário & José Rico às 16h", "A Resenha na Loja do Dut").
- [ ] **Podcast Aldir Blanc:** Padrão *facade* (thumbnail + botão Play; **não** carregar iframe do YouTube no load inicial). Clicar em um capítulo injeta o embed com `?start=<segundos>&autoplay=1`.
- [ ] **Participe / Pré-Triagem:** Validação nativa (Constraint Validation API) + acordeão FAQ em `<details>` + geração de mensagem pronta para WhatsApp ou cópia.
- [ ] **Rodapé:** Botão "Copiar CNPJ" com `navigator.clipboard` e toast acessível (`aria-live="polite"`).
- [ ] **Acessibilidade:** Respeito estrito a `@media (prefers-reduced-motion: reduce)`, skip-link, foco visível e JSON-LD `SportsOrganization` no `<head>`.

---

## 9. Definition of Done (Verificação Obrigatória Antes de Concluir)

Antes de encerrar qualquer entrega, execute e valide:

1. **Build limpo:** `npm run build` sem erros ou warnings de TypeScript.
2. **Teste de Subpath (GitHub Pages):**
   ```bash
   BASE_PATH=/alvorada-ec npm run build && npm run preview
   ```
   Confirmar que CSS, fontes, SVGs, rotas, `404` e scripts carregam 100% sob `/alvorada-ec/`.
3. **Auditoria de `package.json`:** Confirmar ausência total de frameworks pesados.
4. **Auditoria de Artefatos:** Confirmar existência de `public/.nojekyll` e `.github/workflows/deploy.yml`.
5. **Revisão Visual:** Validar responsividade em `360px` (mobile) e `1440px` (desktop), garantindo contraste WCAG AA e zero clichês visuais de IA.