# TASK: Painel Administrativo Local (`/_admin`) + Virada de Temporadas (2027+)

> **REGRA DE OURO (INVIOLÁVEL):** O site atual na branch `main` está aprovado e funcionando perfeitamente. **NÃO** faça commits diretos na `main` e **NÃO** altere o visual, o layout, os estilos globais ou a performance do site em produção. Esta e todas as implementações futuras devem ser feitas de forma isolada via **Git Branches**.

## 1. Protocolo Obrigatório de Git (Workflow por Branch)

Antes de criar ou editar qualquer arquivo, execute:

1. Garanta que está na `main` atualizada:
   ```bash
   git checkout main
   git pull origin main
   ```
2. Crie e mude para a branch isolada desta feature:
   ```bash
   git checkout -b feat/admin-local
   ```
3. **Escopo estrito de alteração:**
   * **Criar:**
     * `tools/admin-plugin.mjs` (plugin nativo do Vite que só ativa em `command === 'serve'`).
     * `tools/admin-ui.html` (interface local do painel `/_admin` em HTML + CSS + Vanilla JS puro, usando a paleta oficial do clube).
     * `src/data/temporada-atual.json` (estado dinâmico da temporada vigente: 2026, 2027, 2028...).
   * **Editar (mínimo cirúrgico):**
     * `astro.config.mjs`: registrar o `adminPlugin()` dentro de `vite.plugins` (ativo **somente** em `dev`, zero efeito em `build`).
     * `src/components/RetomadaSection.astro` (ou o componente da home que exibe os dados de 2026): ler os textos/números dinâmicos de `src/data/temporada-atual.json` mantendo 100% do layout e CSS já aprovados (com fallback seguro para os dados atuais de 2026).
   * **Proibido alterar:** `tokens.css`, `reset.css`, `layout.css`, `motion.css`, `Header.astro`, `HeroAlvorada.astro`, `Footer.astro` ou instalar qualquer framework/CMS (sem React, Vue, Tailwind, Express, Decap CMS, etc.).

## 2. Arquitetura do Plugin Local (`tools/admin-plugin.mjs`)

O painel **não** deve existir em `src/pages/`. Ele será servido exclusivamente pelo servidor de desenvolvimento do Vite (`npm run dev`) através de um plugin com `apply: 'serve'`.

### Endpoints Locais (Middleware do Vite em `/_admin/api/*`)

1. **`GET /_admin`**
   * Serve o arquivo `tools/admin-ui.html`.
2. **`GET /_admin/api/data`**
   * Lê e retorna em JSON os arquivos existentes em `src/data/`:
     * `temporada-atual.json`
     * `linha-do-tempo.json`
     * `apoiadores.json` (se existir)
     * `clube.json`
   * Retorna também a branch Git atual (`git branch --show-current`) e o status resumido (`git status --short`).
3. **`POST /_admin/api/save`**
   * Recebe `{ arquivo, conteudo }`, valida se `arquivo` pertence estritamente à lista permitida (`temporada-atual.json`, `linha-do-tempo.json`, `apoiadores.json`, `clube.json`) para evitar path traversal, valida JSON válido e salva formatado (`JSON.stringify(conteudo, null, 2) + '\n'`) em `src/data/`.
4. **`POST /_admin/api/archive-season`**
   * Recebe o resumo da temporada que está sendo encerrada + os dados iniciais da nova temporada (ex.: `2027`).
   * **Ação atômica:**
     1. Insere automaticamente uma nova entrada histórica no topo/final de `src/data/linha-do-tempo.json` preservando o balanço da temporada encerrada (ano, título da campanha, retrospecto, conquistas da base e resumo).
     2. Atualiza `src/data/temporada-atual.json` com o novo ano vigente e contadores zerados/iniciais para a nova temporada.
5. **`POST /_admin/api/upload`**
   * Recebe imagem em Base64 ou multipart (`{ pasta, nomeArquivo, base64 }`), sanitiza o nome do arquivo (`lowercase`, sem acentos, hífens), valida pasta permitida (`public/media/atas`, `public/media/apoiadores`, `public/media/temporada`) e grava o arquivo em disco retornando o caminho relativo pronto para uso com `withBase()` (ex.: `media/atas/ata-2026-01.webp`).
6. **`POST /_admin/api/publish`**
   * Recebe `{ mensagemCommit }` (ex.: `content: atualiza ata e placar da rodada`).
   * Executa `git add src/data public/media`, `git commit -m "<mensagemCommit>"` e `git push origin <branch-atual>`.
   * Retorna o output do comando para feedback visual no painel. **Nunca** força push (`--force`).

## 3. Esquema da Temporada Dinâmica (`src/data/temporada-atual.json`)

Crie `src/data/temporada-atual.json` já preenchido com os dados reais verificados de 2026 (para que a home continue idêntica hoje), mas pronto para virar para 2027, 2028+ com um clique:

```json
{
  "ano": 2026,
  "kicker": "TEMPORADA 2026 · A RETOMADA",
  "tituloSecao": "A Retomada Grená",
  "subtitulo": "O retorno oficial do Alvorada com atletas prata da casa, base inédita e novos projetos em Perdizes.",
  "adulto": {
    "statusBadge": "Invicto 2026",
    "vitorias": 5,
    "empates": 1,
    "derrotas": 0,
    "golsMarcados": 0,
    "ultimoJogo": "Amistosos preparatórios 2026 (5V, 1E vs Pedrinópolis)",
    "proximoCompromisso": "A definir pela diretoria — Estádio Municipal Jaime Afonso dos Reis"
  },
  "base": {
    "statusBadge": "Base Inédita",
    "destaque": "Vice-campeã invicta da Liga União (decisão nos pênaltis)",
    "revelacoes": "3 atletas encaminhados à base do Uberaba Sport Club"
  },
  "modalidades": [
    "Futebol Amador Adulto",
    "Categorias de Base (9 a 17 anos)",
    "Novos Projetos Multiesportivos (Convênio Municipal 9 a 59 anos)"
  ]
}
```

### Integração na Página Inicial
* O componente da seção da Retomada/Temporada na home deve consumir `temporada-atual.json` de modo que, ao alterar `"ano": 2027` e os campos de campanha no `/_admin`, a página inicial reflita imediatamente a nova temporada sem editar uma linha de `.astro`.

## 4. Interface do Painel (`tools/admin-ui.html`)

Construa uma interface limpa, rápida e ergonômica em **HTML + CSS + Vanilla JS** (zero dependências externas), seguindo a identidade visual do clube (`#F6F3EC` Papel de Súmula, `#6E1423` Grená, `#1C1517` Tinta Carvão, `#C89B3C` Ouro).

### Abas Obrigatórias no `/_admin`

1. **Aba 1 — Temporada Atual (Home):**
   * Formulário completo editando `temporada-atual.json` (ano vigente, kicker, título, vitórias/empates/derrotas, último jogo, próximo compromisso, destaques da base e lista de modalidades).
   * Botão **"Salvar Temporada"**.
   * Bloco destacado de fim de ano: **"Arquivar Temporada no Livro de Súmulas"** (abre um `<dialog>` nativo de confirmação pedindo o novo ano — ex.: `2027` — e o resumo histórico que será gravado em `linha-do-tempo.json`).
2. **Aba 2 — Livro de Súmulas & Atas (`linha-do-tempo.json`):**
   * Listagem das atas existentes com busca rápida.
   * Formulário de **Nova Ata / Editar Ata**: código (`ATA #...`), ano, era/década, título, placar, texto completo da súmula e campo de upload opcional de foto (`public/media/atas/`).
   * Botões de Salvar e Excluir (com confirmação).
3. **Aba 3 — Apoiadores Oficiais (`apoiadores.json`):**
   * Listagem e formulário rápido para cadastrar/editar apoiadores locais (nome, categoria, link Instagram/WhatsApp, flag `destaque` e `placeholder`, e upload da logo para `public/media/apoiadores/`).
   * Se `apoiadores.json` ainda não existir na branch, exibir aviso amigável sem quebrar o painel.
4. **Barra Superior Fixa (Status & Publicação):**
   * Mostra a **branch Git ativa** e um indicador de arquivos modificados (`git status`).
   * Botão **"Abrir Site Local"** (`/`).
   * Botão **"Publicar no GitHub"** (abre `<dialog>` pedindo a mensagem do commit e exibe o resultado do push em tempo real).

## 5. Critérios de Aceite (Checklist antes do Commit)

1. Confirmar branch ativa: `git branch --show-current` deve retornar `feat/admin-local`.
2. **Teste de Isolamento do Build (CRÍTICO):**
   ```bash
   BASE_PATH=/alvorada-ec npm run build
   ```
   * Confirmar que `dist/` **NÃO** contém nenhuma rota `_admin`, nenhum arquivo de `tools/` e zero KB extras de JavaScript no bundle de produção.
3. **Teste Funcional em Dev (`npm run dev`):**
   * Acessar `http://localhost:4321/_admin`.
   * Testar edição e salvamento em `temporada-atual.json` e confirmar recarregamento automático (HMR) na home.
   * Testar criação/remoção de uma ata de teste em `linha-do-tempo.json` (e reverter o dado de teste antes do commit).
   * Testar upload de imagem e validar que o arquivo foi salvo corretamente em `public/media/`.
4. Revisar `git diff main --stat` garantindo que nenhum CSS global ou componente não relacionado foi alterado.
5. Fazer commit limpo apenas na branch da feature:
   ```bash
   git add astro.config.mjs tools/ src/data/temporada-atual.json src/components/RetomadaSection.astro
   git commit -m "feat: adiciona painel administrativo local /_admin e gestao de temporadas"
   ```
6. **NÃO fazer merge automático na `main`.** Aguardar revisão visual e aprovação manual para merge.