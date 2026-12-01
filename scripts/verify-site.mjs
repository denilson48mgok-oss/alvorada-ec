import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const BASE_PATH = (process.env.BASE_PATH ?? '/alvorada-ec').replace(/\/+$/, '');

const failures = [];
const ok = (msg) => console.log(`PASS: ${msg}`);
const fail = (msg) => {
  failures.push(msg);
  console.error(`FAIL: ${msg}`);
};

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
}

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walkFiles(full) : [full];
  });
}

// 1. Dependências proibidas em package.json
const pkg = readJson('package.json');
const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
const forbidden = [
  'react', 'react-dom', 'vue', 'svelte', 'solid-js', 'preact', 'alpinejs', 'htmx.org',
  'tailwindcss', '@tailwindcss/vite', 'bootstrap', 'bulma', '@mui/material', 'gsap',
  'framer-motion', 'lottie-web', 'swiper', 'aos', 'jquery',
];
const foundForbidden = forbidden.filter((dep) => dep in allDeps);
if (foundForbidden.length === 0) {
  ok('Zero dependências proibidas no package.json');
} else {
  fail(`Dependências proibidas encontradas: ${foundForbidden.join(', ')}`);
}

// 2. Artefatos obrigatórios
for (const reqFile of ['public/.nojekyll', 'dist/.nojekyll', '.github/workflows/deploy.yml', 'dist/og-alvorada.png', 'dist/favicon.svg']) {
  if (fs.existsSync(path.join(ROOT, reqFile))) {
    ok(`Artefato presente: ${reqFile}`);
  } else {
    fail(`Artefato ausente: ${reqFile}`);
  }
}

// 3. Integridade dos dados verificados
const clube = readJson('src/data/clube.json');
const titulos = readJson('src/data/titulos.json');
const podcast = readJson('src/data/podcast.json');
const atas = readJson('src/data/linha-do-tempo.json');
const retomada = readJson('src/data/retomada-2026.json');
const memoria = readJson('src/data/memoria.json');

if (clube.cnpj === '07.136.133/0001-39') ok('CNPJ institucional conferido');
else fail(`CNPJ inesperado: ${clube.cnpj}`);

if (titulos.estrelasTubalVilela?.length === 7) ok('7 estrelas da Copa Tubal Vilela verificadas');
else fail(`Esperadas 7 estrelas, encontradas ${titulos.estrelasTubalVilela?.length}`);

if (podcast.youtubeId === '8ZZ_FB0OPzE' && podcast.capitulos?.length === 9) {
  ok('Podcast Aldir Blanc (8ZZ_FB0OPzE, 9 capítulos) verificado');
} else {
  fail('Dados do podcast inválidos');
}

const validEras = new Set(['pioneiros', 'anos-80-90', 'tetra', 'retomada']);
if (Array.isArray(atas) && atas.length >= 10 && atas.every((a) => validEras.has(a.era))) {
  ok(`${atas.length} atas do Livro de Súmulas com eras válidas`);
} else {
  fail('Atas inválidas em linha-do-tempo.json');
}

if (retomada.pilares?.length === 3 && memoria.causos?.length === 3) {
  ok('3 pilares da Retomada e 3 causos de Memória verificados');
} else {
  fail('Contagem de pilares ou causos divergente');
}

// 4. Orçamento de performance em dist/ (JS <= 15 KB gzip, CSS <= 25 KB gzip)
const distFiles = walkFiles(DIST);
if (distFiles.length === 0) {
  fail('Diretório dist/ vazio — execute npm.cmd run build antes de verificar');
} else {
  let jsGzipBytes = 0;
  let cssGzipBytes = 0;
  const htmlFiles = [];

  for (const file of distFiles) {
    const ext = path.extname(file);
    const buf = fs.readFileSync(file);
    if (ext === '.js') jsGzipBytes += zlib.gzipSync(buf).length;
    else if (ext === '.css') cssGzipBytes += zlib.gzipSync(buf).length;
    else if (ext === '.html') htmlFiles.push({ file, content: buf.toString('utf8') });
  }

  for (const { content } of htmlFiles) {
    const inlineStyles = [...content.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)];
    for (const m of inlineStyles) cssGzipBytes += zlib.gzipSync(Buffer.from(m[1], 'utf8')).length;

    const inlineScripts = [...content.matchAll(/<script\b(?![^>]*type=["']application\/(?:ld\+json|json)["'])[^>]*>([\s\S]*?)<\/script>/gi)];
    for (const m of inlineScripts) {
      if (m[1].trim()) jsGzipBytes += zlib.gzipSync(Buffer.from(m[1], 'utf8')).length;
    }
  }

  const jsKb = (jsGzipBytes / 1024).toFixed(2);
  const cssKb = (cssGzipBytes / 1024).toFixed(2);
  if (jsGzipBytes <= 15 * 1024) ok(`Orçamento JS gzip: ${jsKb} KB (teto 15.00 KB)`);
  else fail(`Orçamento JS gzip excedido: ${jsKb} KB > 15.00 KB`);

  if (cssGzipBytes <= 25 * 1024) ok(`Orçamento CSS gzip: ${cssKb} KB (teto 25.00 KB)`);
  else fail(`Orçamento CSS gzip excedido: ${cssKb} KB > 25.00 KB`);

  // 5. Checagem dos HTMLs gerados: zero iframe do YouTube no estático e zero links root-relative vazados fora do BASE_PATH
  for (const { file, content } of htmlFiles) {
    const rel = path.relative(DIST, file);
    if (/<iframe\b[^>]*youtube/i.test(content)) {
      fail(`Iframe do YouTube presente no HTML estático de ${rel} (viola padrão facade)`);
    }

    if (BASE_PATH) {
      const rootAttrMatches = [...content.matchAll(/\b(?:href|src)=["'](\/(?!\/)[^"']*)["']/gi)];
      const leaked = rootAttrMatches
        .map((m) => m[1])
        .filter((val) => !val.startsWith(`${BASE_PATH}/`) && val !== BASE_PATH);
      if (leaked.length > 0) {
        fail(`Caminhos absolutos fora de BASE_PATH (${BASE_PATH}) em ${rel}: ${[...new Set(leaked)].join(', ')}`);
      }
    }
  }
  ok(`HTMLs verificados (${htmlFiles.length} páginas): facade Podcast OK e subpath ${BASE_PATH || '/'} íntegro`);
}

if (failures.length > 0) {
  console.error(`\nVerificação falhou com ${failures.length} erro(s).`);
  process.exit(1);
}

console.log('\nTodos os checks de engenharia e orçamento passaram.');
