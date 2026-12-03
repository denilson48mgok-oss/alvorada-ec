# TASK: Otimização do Caminho Crítico de Renderização (CSS Inline + Cadeia de Fontes)

> **REGRA DE OURO (INVIOLÁVEL):** O site atual na branch `main` (`alvoradaec.com.br`) está estável e visualmente aprovado. **NÃO** altere o design, o layout, as cores, a tipografia nem a ordem visual das seções. O objetivo desta task é exclusivamente eliminar os bloqueios de renderização apontados pelo Lighthouse/PageSpeed sem mudar um pixel na tela.

## 1. Diagnóstico Técnico (Baseado no Relatório Lighthouse)

O relatório identificou dois gargalos simples no carregamento inicial:

1. **Bloqueio de renderização por CSS externo (~400 ms de economia estimada):**
   * O build atual do Astro está gerando 3 folhas de estilo separadas (`/_astro/index.*.css`) somando apenas **14,7 KiB** transferidos, mas que bloqueiam o *First Contentful Paint (FCP)* e o *Largest Contentful Paint (LCP)* por exigir idas e voltas extras à rede antes da primeira pintura.
   * **Solução:** Como o CSS total é minúsculo (< 15 KiB comprimido), configurar `build.inlineStylesheets: 'always'` no `astro.config.mjs` injeta todo o CSS direto no `<head>` do HTML estático, eliminando **100%** das requisições CSS bloqueantes sem aumentar significativamente o payload inicial.
2. **Encadeamento crítico de fontes (`701 ms` de latência máxima):**
   * Atualmente, o navegador baixa o HTML → descobre o CSS externo → baixa o CSS → só então descobre os `@font-face` (`Barlow Condensed`, `DM Sans`, `Newsreader`, `JetBrains Mono`) e inicia o download dos `.woff2` (incluindo variantes não usadas na dobra inicial).
   * **Solução:**
     * Com o CSS inlined no `<head>`, o navegador descobre as fontes imediatamente no primeiro byte do HTML.
     * Auditar e importar **apenas os subsets (`latin`) e pesos estritamente necessários** no `BaseLayout.astro` (evitando baixar variantes `latin-ext` ou pesos não utilizados que aparecem duplicados na árvore de rede).
     * Fazer `<link rel="preload" as="font" type="font/woff2" crossorigin>` apenas para as **2 fontes críticas da dobra inicial (Hero)**: `Barlow Condensed` (peso 700/800) e `DM Sans` (peso 400). As demais (`Newsreader` e `JetBrains Mono`) carregam assincronamente com `font-display: swap` sem disputar banda com o LCP.

## 2. Protocolo Obrigatório de Git (Workflow por Branch)

Antes de editar qualquer arquivo, execute:

1. Garanta que está na `main` atualizada:
   ```bash
   git checkout main
   git pull origin main
   ```
2. Crie e mude para a branch isolada desta otimização:
   ```bash
   git checkout -b perf/caminho-critico-css-fontes
   ```
3. **Escopo estrito de alteração:**
   * **Editar:**
     * `astro.config.mjs` (forçar `inlineStylesheets: 'always'`).
     * `src/layouts/BaseLayout.astro` (limpar imports duplicados/não usados do `@fontsource/*` para manter apenas `latin` e os pesos reais do projeto + adicionar `preload` cirúrgico para `Barlow Condensed` e `DM Sans` regular).
   * **Proibido alterar:** Qualquer componente visual (`.astro`), arquivos JSON (`src/data/*`), scripts (`src/scripts/*`) ou tokens de cor/tipografia (`src/styles/tokens.css`).

## 3. Alterações Técnicas Detalhadas

### 3.1. `astro.config.mjs` — Eliminar CSS Bloqueante

Altere `inlineStylesheets` de `'auto'` para `'always'` dentro de `build`:

```js
import { defineConfig } from 'astro/config';

const site = process.env.SITE_URL || 'https://alvoradaec.com.br';
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  build: {
    assets: '_astro',
    inlineStylesheets: 'always',
  },
});
```

### 3.2. `src/layouts/BaseLayout.astro` — Enxugar Subsets de Fontes e Preload do Hero

1. **Auditar imports de `@fontsource/*`:**
   * No relatório atual, aparecem múltiplos arquivos `.woff2` para a mesma família (`dm-sans` 3x, `barlow-condensed` 2x, `jetbrains-mono` 2x) por conta de imports genéricos que puxam `latin-ext` junto com `latin`.
   * Substitua imports genéricos pelos arquivos específicos do subset `latin` e apenas dos pesos definidos na especificação:
     * `@fontsource/barlow-condensed/latin-700.css` e `@fontsource/barlow-condensed/latin-800.css`
     * `@fontsource/dm-sans/latin-400.css`, `@fontsource/dm-sans/latin-500.css` e `@fontsource/dm-sans/latin-700.css`
     * `@fontsource/newsreader/latin-400.css` e `@fontsource/newsreader/latin-400-italic.css` (e `latin-500.css` apenas se realmente usado)
     * `@fontsource/jetbrains-mono/latin-400.css` e `@fontsource/jetbrains-mono/latin-500.css`
2. **Preload cirúrgico (máximo 2 fontes para não congestionar a rede):**
   * Importar as URLs otimizadas do Vite/Astro no frontmatter do `BaseLayout.astro`:
     ```ts
     import barlowBoldUrl from '@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2?url';
     import dmSansRegularUrl from '@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff2?url';
     ```
   * Inserir no `<head>` antes dos estilos:
     ```html
     <link rel="preload" href={barlowBoldUrl} as="font" type="font/woff2" crossorigin />
     <link rel="preload" href={dmSansRegularUrl} as="font" type="font/woff2" crossorigin />
     ```
   * *(Nota: confirme o nome exato do arquivo dentro de `node_modules/@fontsource/.../files/` antes de importar para evitar erro de resolução no build).*

## 4. Critérios de Aceite (Checklist antes do Commit)

1. Confirmar branch ativa: `git branch --show-current` deve retornar `perf/caminho-critico-css-fontes`.
2. **Inspeção do Build (`npm run build`):**
   * Verificar a pasta `dist/`: confirmar que **não** existem mais arquivos `dist/_astro/index.*.css` externos bloqueando a página inicial e que os estilos estão inlined dentro do `<style>` de `dist/index.html`.
   * Confirmar redução no número de arquivos `.woff2` emitidos em `dist/_astro/` (apenas subset `latin`).
   * Confirmar que o HTML final da home (`dist/index.html`) permanece leve (< 35 KB comprimido).
3. **Conferência Visual (`npm run preview`):**
   * Abrir em `360px` e `1440px` e confirmar que 100% das fontes (`Barlow Condensed`, `Newsreader`, `DM Sans`, `JetBrains Mono`) carregam sem FOUT brusco e sem nenhuma alteração visual em relação à `main`.
4. Commit limpo apenas na branch da feature:
   ```bash
   git add astro.config.mjs src/layouts/BaseLayout.astro
   git commit -m "perf: elimina css bloqueante e otimiza cadeia critica de fontes"
   ```
5. **NÃO fazer merge automático na `main`.** Aguardar revisão e aprovação manual.