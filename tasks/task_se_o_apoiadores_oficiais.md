# TASK: Implementação da Seção "Apoiadores Oficiais" (Comércio Local)

> **REGRA DE OURO (INVIOLÁVEL):** O site atual na branch `main` está aprovado e funcionando perfeitamente. **NÃO** faça commits diretos na `main` e **NÃO** altere a estrutura, estilos globais, layout ou componentes existentes. Esta e todas as implementações futuras devem ser feitas de forma isolada via **Git Branches**.

---

## 1. Protocolo Obrigatório de Git (Workflow por Branch)

Antes de criar ou editar qualquer arquivo, execute:

1. Garanta que está na `main` atualizada:
   ```bash
   git checkout main
   git pull origin main
   ```
2. Crie e mude para a branch isolada desta feature:
   ```bash
   git checkout -b feat/apoiadores-oficiais
   ```
3. **Escopo estrito de alteração:**
   * **Criar:** `src/data/apoiadores.json` e `src/components/ApoiadoresSection.astro`.
   * **Criar (opcional, se houver logos):** pasta `public/media/apoiadores/`.
   * **Editar (mínimo cirúrgico):** apenas `src/pages/index.astro` (para importar e posicionar `<ApoiadoresSection />` acima do `Footer` ou logo após `ParticipeSection`) e, se necessário, adicionar um link discreto de âncora (`#apoiadores`) no `Header.astro`.
   * **Proibido alterar:** `tokens.css`, `reset.css`, `layout.css`, `motion.css`, `astro.config.mjs` ou qualquer outro componente já validado.

---

## 2. Objetivo da Feature

Criar uma seção editorial e elegante de **Apoiadores Oficiais** para exibir empresas e comércios de Perdizes (MG) que apoiam o Alvorada Esporte Clube, servindo tanto como vitrine de demonstração para a diretoria quanto como módulo definitivo de fácil manutenção via JSON.

---

## 3. Estrutura de Dados (`src/data/apoiadores.json`)

Crie o arquivo `src/data/apoiadores.json` com o esquema abaixo. O campo `modoDemonstracao` permite exibir cotas de exemplo limpas para apresentação à diretoria sem inventar empresas reais.

```json
{
  "titulo": "Apoiadores Oficiais",
  "kicker": "COMÉRCIO LOCAL · PERDIZES/MG",
  "subtitulo": "Empresas da nossa cidade que acreditam no esporte comunitário, na base e na camisa grená.",
  "ctaTexto": "Quero apoiar o Alvorada",
  "ctaHref": "#participe",
  "ocultarSeVazio": false,
  "apoiadores": [
    {
      "id": "cota-01",
      "nome": "Espaço Disponível — Apoiador Master",
      "categoria": "Cota Oficial 2026",
      "logo": "",
      "url": "",
      "destaque": true,
      "placeholder": true
    },
    {
      "id": "cota-02",
      "nome": "Espaço Disponível — Comércio Local",
      "categoria": "Apoiador Grená",
      "logo": "",
      "url": "",
      "destaque": false,
      "placeholder": true
    },
    {
      "id": "cota-03",
      "nome": "Espaço Disponível — Comércio Local",
      "categoria": "Apoiador Grená",
      "logo": "",
      "url": "",
      "destaque": false,
      "placeholder": true
    },
    {
      "id": "cota-04",
      "nome": "Espaço Disponível — Comércio Local",
      "categoria": "Apoiador Grená",
      "logo": "",
      "url": "",
      "destaque": false,
      "placeholder": true
    }
  ]
}
```

### Regras de Comportamento dos Dados
* Se `ocultarSeVazio: true` e o array `apoiadores` estiver vazio (`[]`), o componente não renderiza nada.
* Quando um apoiador real for adicionado (`placeholder: false`):
  * Se `logo` estiver preenchido (ex.: `media/apoiadores/nome-empresa.webp`), renderizar `<img src={withBase(item.logo)} alt={item.nome} loading="lazy" decoding="async" />`.
  * Se `logo` estiver vazio, renderizar o nome em tipografia editorial (`Barlow Condensed`) + `categoria` em `JetBrains Mono`.
  * Se `url` estiver preenchido (Instagram, site ou WhatsApp), envolver o card em `<a>` com `target="_blank" rel="noopener noreferrer"`. Se vazio, renderizar como `<div>` ou `<article>` estático (sem link quebrado).

---

## 4. Direção Visual e CSS Escopado (`src/components/ApoiadoresSection.astro`)

Todo o CSS deve ficar **escopado dentro de `<style>` no próprio componente** (zero impacto global) e usar exclusivamente os tokens já definidos em `src/styles/tokens.css`.

### Estética Editorial (Anti-Outdoor Poluído)
* **Fundo da seção:** `--color-linen` (`#EBE5D9`) separado por fio editorial `1px solid var(--color-border)`.
* **Cabeçalho assimétrico:** kicker em `--font-mono`, título H2 em `--font-display` (`uppercase`) à esquerda e botão/link discreto *"Quero apoiar o Alvorada"* à direita (alinhado na base).
* **Grade de apoiadores:** CSS Grid responsivo (`grid-template-columns: repeat(auto-fit, minmax(220px, 1fr))`), espaçamento limpo (`gap: 1px` com fundo `--color-border` estilo grade de almanaque impresso, ou cards com `border: 1px solid var(--color-border)` e fundo `--color-paper`).
* **Tratamento de logos reais:**
  * Centralizadas em `aspect-ratio: 16 / 9`, `max-height: 64px`, `object-fit: contain`.
  * Aplicar `filter: grayscale(100%) contrast(1.05); opacity: 0.78;` em repouso e transição suave (`var(--dur-fast) var(--ease-out-expo)`) para cor original (`filter: none; opacity: 1;`) no `:hover` / `:focus-visible`. Isso impede que logos coloridas de terceiros destruam a paleta Grená/Papel do site.
* **Estilo dos placeholders (`placeholder: true`):**
  * Borda tracejada sutil (`1px dashed var(--color-border)`), etiqueta mono pequena (`COTA DISPONÍVEL`), nome e link suave para `#participe` (pré-selecionando a opção *"Patrocinador / Comércio Local"* se possível, ou apenas rolando até `#participe`).
* **Animação:** Usar apenas a classe `.reveal` já existente em `motion.css`, respeitando `prefers-reduced-motion`. **Zero JS extra obrigatório.**

---

## 5. Compatibilidade GitHub Pages & Qualidade

* **Subpath:** Toda imagem de logo deve obrigatoriamente usar `withBase(item.logo)` importado de `../utils/url`.
* **Zero dependências novas:** Não instalar nenhum pacote no `package.json`.
* **Acessibilidade:** `id="apoiadores"`, `aria-labelledby="titulo-apoiadores"`, contraste WCAG AA em todos os textos e foco visível (`:focus-visible`) em `--color-grena-vivid`.

---

## 6. Critérios de Aceite (Checklist antes do Commit)

1. Confirmar branch ativa: `git branch --show-current` deve retornar `feat/apoiadores-oficiais`.
2. Rodar `git diff main --stat` e verificar que **nenhum** componente antigo ou CSS global foi modificado indevidamente.
3. Executar build e teste de subpath do GitHub Pages:
   ```bash
   BASE_PATH=/alvorada-ec npm run build && npm run preview
   ```
4. Validar visualmente em **360px (mobile)** e **1440px (desktop)**:
   * Grade alinhada sem overflow horizontal.
   * Placeholders elegantes e prontos para demonstração na reunião com a diretoria.
   * Zero erros no console.
5. Fazer commit limpo apenas na branch da feature:
   ```bash
   git add src/data/apoiadores.json src/components/ApoiadoresSection.astro src/pages/index.astro
   git commit -m "feat: adiciona secao editorial de apoiadores oficiais"
   ```
6. **NÃO fazer merge automático na `main`.** Aguardar revisão visual e aprovação manual para merge.