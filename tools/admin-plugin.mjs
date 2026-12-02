import fs from 'node:fs';
import path from 'node:path';
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';

const ALLOWED_DATA_FILES = new Set([
  'temporada-atual.json',
  'linha-do-tempo.json',
  'apoiadores.json',
  'clube.json',
]);

const ALLOWED_UPLOAD_DIRS = new Set([
  'public/media/atas',
  'public/media/apoiadores',
  'public/media/temporada',
]);

const ALLOWED_EXTS = new Set(['.webp', '.avif', '.png', '.jpg', '.jpeg', '.svg']);
const MAX_JSON_BYTES = 2 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

function isLoopbackAddress(addr) {
  if (!addr) return false;
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
}

function isLocalOrigin(req) {
  const fetchSite = req.headers['sec-fetch-site'];
  if (fetchSite && fetchSite === 'cross-site') return false;

  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    return (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '[::1]'
    );
  } catch {
    return false;
  }
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(body);
}

function readRawBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload excede o limite permitido.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function readJsonBody(req, maxBytes = MAX_JSON_BYTES) {
  const raw = await readRawBody(req, maxBytes);
  if (!raw.trim()) return {};
  return JSON.parse(raw);
}

function runGit(rootDir, args) {
  return execFileSync('git', args, {
    cwd: rootDir,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function sanitizeFileName(rawName) {
  const baseName = path.basename(String(rawName || 'arquivo'));
  const ext = path.extname(baseName).toLowerCase();
  const stem = path.basename(baseName, path.extname(baseName));

  const cleanStem = stem
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  const finalStem = cleanStem || `arquivo-${Date.now()}`;
  return { fileName: `${finalStem}${ext}`, ext };
}

function resolveSafeChild(baseDir, childName) {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, childName);
  if (
    resolvedTarget !== resolvedBase &&
    !resolvedTarget.startsWith(resolvedBase + path.sep)
  ) {
    throw new Error('Caminho inválido fora do diretório permitido.');
  }
  return resolvedTarget;
}

function formatAtaEntrada(atas, temporadaAtual, payload) {
  const ano = Number(temporadaAtual.ano) || new Date().getFullYear();
  const v = Number(temporadaAtual.adulto?.vitorias ?? 0);
  const e = Number(temporadaAtual.adulto?.empates ?? 0);
  const d = Number(temporadaAtual.adulto?.derrotas ?? 0);
  const jogos = v + e + d;

  const existingIds = new Set(atas.map((a) => String(a.id)));
  let id = String(ano);
  let suffix = 2;
  while (existingIds.has(id)) {
    id = `${ano}-${suffix}`;
    suffix += 1;
  }

  const existingCodes = new Set(atas.map((a) => String(a.codigo)));
  let codigo = `ATA #${ano}`;
  let codeSuffix = 2;
  while (existingCodes.has(codigo)) {
    codigo = `ATA #${ano}-${codeSuffix}`;
    codeSuffix += 1;
  }

  const placarPadrao = jogos > 0 ? `${v}V · ${e}E · ${d}D` : null;
  const protagonistas = Array.isArray(payload.protagonistas)
    ? payload.protagonistas.map((p) => String(p).trim()).filter(Boolean)
    : typeof payload.protagonistas === 'string'
      ? payload.protagonistas
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean)
      : [];

  const resumoBase = String(
    payload.resumoHistorico ||
      temporadaAtual.adulto?.ultimoJogo ||
      `Campanha de ${ano}: ${v}V, ${e}E, ${d}D.`,
  ).trim();

  const textoAta = String(
    payload.textoAta ||
      [
        resumoBase,
        temporadaAtual.base?.destaque ? `Base: ${temporadaAtual.base.destaque}.` : '',
        temporadaAtual.base?.revelacoes ? `Destaques: ${temporadaAtual.base.revelacoes}.` : '',
      ]
        .filter(Boolean)
        .join(' '),
  ).trim();

  return {
    id,
    codigo,
    era: 'retomada',
    eraLabel: 'Retomada 2025+',
    ano,
    titulo: String(payload.tituloCampanha || `Temporada ${ano} do Alvorada`).trim(),
    placar: payload.placar !== undefined ? payload.placar : placarPadrao,
    resumo: resumoBase,
    fichaCompleta: {
      local: String(
        payload.local ||
          temporadaAtual.adulto?.proximoCompromisso ||
          'Estádio Municipal Jaime Afonso dos Reis, Perdizes/MG',
      ).trim(),
      contexto: String(
        payload.contexto || `Encerramento oficial da temporada ${ano}.`,
      ).trim(),
      protagonistas,
      textoAta,
    },
    foto: null,
  };
}

function insertAtaInOrder(atas, novaAta) {
  const next = [...atas];
  if (next.length >= 2 && Number(next[0].ano) > Number(next[next.length - 1].ano)) {
    // Ordem descendente
    const idx = next.findIndex((item) => Number(item.ano) < novaAta.ano);
    if (idx === -1) next.push(novaAta);
    else next.splice(idx, 0, novaAta);
    return next;
  }

  // Ordem ascendente (padrão atual de linha-do-tempo.json)
  let insertAt = next.length;
  for (let i = 0; i < next.length; i += 1) {
    if (Number(next[i].ano) > novaAta.ano) {
      insertAt = i;
      break;
    }
  }
  next.splice(insertAt, 0, novaAta);
  return next;
}

/** Plugin Vite ativo apenas em `astro dev` para servir `/_admin` e persistir JSONs/mídias locais. */
export function adminPlugin(options = {}) {
  const configuredBase = String(options.base || process.env.BASE_PATH || '/');
  const normalizedSiteBase = configuredBase.endsWith('/') ? configuredBase : `${configuredBase}/`;

  return {
    name: 'alvorada-admin-local',
    apply: 'serve',
    configureServer(server) {
      const rootDir = server.config.root || process.cwd();
      const dataDir = path.join(rootDir, 'src', 'data');
      const uiPath = path.join(rootDir, 'tools', 'admin-ui.html');
      const basePath = normalizedSiteBase.replace(/\/+$/, '');

      const adminMiddleware = async (req, res, next) => {
        const rawUrl = req.originalUrl || req.url || '/';
        const urlObj = new URL(rawUrl, 'http://localhost');
        const pathname = urlObj.pathname;

        // Redireciona <base>/_admin para /_admin quando servido com subpath
        if (basePath && (pathname === `${basePath}/_admin` || pathname === `${basePath}/_admin/`)) {
          res.statusCode = 302;
          res.setHeader('Location', '/_admin');
          res.end();
          return;
        }

        const isAdminRoute =
          pathname === '/_admin' ||
          pathname === '/_admin/' ||
          pathname.startsWith('/_admin/api/');

        if (!isAdminRoute) {
          next();
          return;
        }

        if (!isLoopbackAddress(req.socket?.remoteAddress)) {
          sendJson(res, 403, { ok: false, error: 'Acesso permitido apenas via localhost.' });
          return;
        }

        if (req.method === 'POST' && !isLocalOrigin(req)) {
          sendJson(res, 403, { ok: false, error: 'Origem externa bloqueada no painel local.' });
          return;
        }

        // GET /_admin — interface HTML
        if (req.method === 'GET' && (pathname === '/_admin' || pathname === '/_admin/')) {
          try {
            const html = fs.readFileSync(uiPath, 'utf8');
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(html);
          } catch (err) {
            sendJson(res, 500, { ok: false, error: `Falha ao ler admin-ui.html: ${err.message}` });
          }
          return;
        }

        // GET /_admin/api/data — leitura de JSONs e status Git
        if (req.method === 'GET' && pathname === '/_admin/api/data') {
          try {
            const files = {};
            let apoiadoresExists = false;

            for (const fileName of ALLOWED_DATA_FILES) {
              const target = resolveSafeChild(dataDir, fileName);
              if (fs.existsSync(target)) {
                if (fileName === 'apoiadores.json') apoiadoresExists = true;
                files[fileName] = JSON.parse(fs.readFileSync(target, 'utf8'));
              } else {
                files[fileName] = null;
              }
            }

            let branch = 'desconhecida';
            let status = '';
            try {
              branch = runGit(rootDir, ['branch', '--show-current']) || 'HEAD';
              status = runGit(rootDir, ['status', '--short']);
            } catch {
              // Mantém resposta funcional mesmo se git falhar pontualmente
            }

            sendJson(res, 200, {
              ok: true,
              siteBase: normalizedSiteBase,
              git: { branch, status },
              apoiadoresExists,
              files,
            });
          } catch (err) {
            sendJson(res, 500, { ok: false, error: err.message });
          }
          return;
        }

        // POST /_admin/api/save — grava JSON validado na whitelist
        if (req.method === 'POST' && pathname === '/_admin/api/save') {
          try {
            const body = await readJsonBody(req);
            const arquivo = String(body?.arquivo || '');
            if (!ALLOWED_DATA_FILES.has(arquivo)) {
              sendJson(res, 400, { ok: false, error: 'Arquivo não permitido.' });
              return;
            }
            if (body.conteudo === null || typeof body.conteudo !== 'object') {
              sendJson(res, 400, { ok: false, error: 'Conteúdo JSON inválido.' });
              return;
            }

            const target = resolveSafeChild(dataDir, arquivo);
            fs.writeFileSync(target, JSON.stringify(body.conteudo, null, 2) + '\n', 'utf8');
            sendJson(res, 200, { ok: true, arquivo });
          } catch (err) {
            sendJson(res, 400, { ok: false, error: err.message });
          }
          return;
        }

        // POST /_admin/api/archive-season — vira temporada e registra ata atômica
        if (req.method === 'POST' && pathname === '/_admin/api/archive-season') {
          try {
            const body = await readJsonBody(req);
            const novoAno = Number(body?.novoAno);
            if (!Number.isInteger(novoAno) || novoAno < 2000 || novoAno > 2100) {
              sendJson(res, 400, { ok: false, error: 'Informe um novo ano válido (ex.: 2027).' });
              return;
            }

            const temporadaPath = resolveSafeChild(dataDir, 'temporada-atual.json');
            const timelinePath = resolveSafeChild(dataDir, 'linha-do-tempo.json');

            const temporadaAtual = JSON.parse(fs.readFileSync(temporadaPath, 'utf8'));
            const timelineOriginalRaw = fs.readFileSync(timelinePath, 'utf8');
            const atas = JSON.parse(timelineOriginalRaw);
            if (!Array.isArray(atas)) {
              sendJson(res, 500, { ok: false, error: 'linha-do-tempo.json deve ser um array.' });
              return;
            }

            const novaAta = formatAtaEntrada(atas, temporadaAtual, body);
            const atasAtualizadas = insertAtaInOrder(atas, novaAta);

            const modalidadesPreservadas = Array.isArray(temporadaAtual.modalidades)
              ? temporadaAtual.modalidades
              : [];

            const novaTemporada = {
              ano: novoAno,
              kicker: String(body.kickerNovoAno || `Temporada ${novoAno}`).trim(),
              tituloSecao: String(body.tituloSecaoNovoAno || `Temporada ${novoAno} em Perdizes`).trim(),
              subtitulo: String(
                body.subtituloNovoAno ||
                  `Planejamento esportivo, elenco prata da casa, base e novos projetos do Alvorada em ${novoAno}.`,
              ).trim(),
              adulto: {
                statusBadge: `Temporada ${novoAno}`,
                vitorias: 0,
                empates: 0,
                derrotas: 0,
                golsMarcados: 0,
                ultimoJogo: `Aguardando estreia oficial da temporada ${novoAno}`,
                proximoCompromisso:
                  temporadaAtual.adulto?.proximoCompromisso ||
                  'Estádio Municipal Jaime Afonso dos Reis',
              },
              base: {
                statusBadge: 'Categorias de Base',
                destaque: `Preparação das categorias de base para ${novoAno}`,
                revelacoes: 'Inscrições abertas para jovens de 9 a 17 anos',
              },
              modalidades: modalidadesPreservadas,
            };

            fs.writeFileSync(
              timelinePath,
              JSON.stringify(atasAtualizadas, null, 2) + '\n',
              'utf8',
            );

            try {
              fs.writeFileSync(
                temporadaPath,
                JSON.stringify(novaTemporada, null, 2) + '\n',
                'utf8',
              );
            } catch (writeErr) {
              // Rollback da ata se a gravação da nova temporada falhar
              fs.writeFileSync(timelinePath, timelineOriginalRaw, 'utf8');
              throw writeErr;
            }

            sendJson(res, 200, {
              ok: true,
              ataCriada: novaAta,
              temporadaAtual: novaTemporada,
            });
          } catch (err) {
            sendJson(res, 400, { ok: false, error: err.message });
          }
          return;
        }

        // POST /_admin/api/upload — salva mídia sanitizada em public/media/*
        if (req.method === 'POST' && pathname === '/_admin/api/upload') {
          try {
            const body = await readJsonBody(req, MAX_UPLOAD_BYTES + 1024 * 1024);
            const pasta = String(body?.pasta || '').replace(/\\/g, '/').replace(/\/+$/, '');
            if (!ALLOWED_UPLOAD_DIRS.has(pasta)) {
              sendJson(res, 400, { ok: false, error: 'Pasta de destino não permitida.' });
              return;
            }

            const { fileName, ext } = sanitizeFileName(body?.nomeArquivo);
            if (!ALLOWED_EXTS.has(ext)) {
              sendJson(res, 400, { ok: false, error: 'Formato de imagem não suportado.' });
              return;
            }

            const rawBase64 = String(body?.base64 || '');
            const cleanBase64 = rawBase64.replace(/^data:[^;]+;base64,/, '').trim();
            if (!cleanBase64) {
              sendJson(res, 400, { ok: false, error: 'Arquivo Base64 vazio.' });
              return;
            }

            const buffer = Buffer.from(cleanBase64, 'base64');
            if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
              sendJson(res, 400, { ok: false, error: 'Tamanho de arquivo inválido.' });
              return;
            }

            if (ext === '.svg') {
              const svgText = buffer.toString('utf8');
              if (/<script\b|javascript:|on[a-z]+\s*=/i.test(svgText)) {
                sendJson(res, 400, { ok: false, error: 'SVG contém marcação não permitida.' });
                return;
              }
            }

            const destDir = path.resolve(rootDir, pasta);
            fs.mkdirSync(destDir, { recursive: true });
            const destFile = resolveSafeChild(destDir, fileName);
            fs.writeFileSync(destFile, buffer);

            const subFolder = pasta.replace(/^public\//, '');
            sendJson(res, 200, { ok: true, path: `${subFolder}/${fileName}` });
          } catch (err) {
            sendJson(res, 400, { ok: false, error: err.message });
          }
          return;
        }

        // POST /_admin/api/publish — commit e push seguros (sem --force)
        if (req.method === 'POST' && pathname === '/_admin/api/publish') {
          try {
            const body = await readJsonBody(req);
            const mensagemCommit = String(body?.mensagemCommit || '').trim();
            const novaBranch = body?.novaBranch ? String(body.novaBranch).trim() : '';

            if (!mensagemCommit || /[\r\n\0]/.test(mensagemCommit)) {
              sendJson(res, 400, { ok: false, error: 'Informe uma mensagem de commit válida.' });
              return;
            }

            const outputs = [];
            if (novaBranch) {
              if (!/^content\/[a-z0-9._-]+$/i.test(novaBranch)) {
                sendJson(res, 400, {
                  ok: false,
                  error: 'Nome da nova branch deve seguir content/<nome-seguro>.',
                });
                return;
              }
              const outCheckout = runGit(rootDir, ['checkout', '-b', novaBranch]);
              if (outCheckout) outputs.push(outCheckout);
            }

            const stageTargets = ['src/data', 'public/media'].filter((rel) =>
              fs.existsSync(path.join(rootDir, rel)),
            );
            if (stageTargets.length === 0) {
              sendJson(res, 400, { ok: false, error: 'Nenhum diretório de conteúdo encontrado.' });
              return;
            }

            runGit(rootDir, ['add', '--', ...stageTargets]);
            const staged = runGit(rootDir, ['diff', '--cached', '--name-only']);
            if (!staged) {
              sendJson(res, 400, {
                ok: false,
                error: 'Nenhuma alteração pendente em src/data ou public/media.',
              });
              return;
            }

            const activeBranch = runGit(rootDir, ['branch', '--show-current']);
            const commitOut = runGit(rootDir, ['commit', '-m', mensagemCommit]);
            if (commitOut) outputs.push(commitOut);

            try {
              const pushOut = runGit(rootDir, ['push', '-u', 'origin', activeBranch]);
              if (pushOut) outputs.push(pushOut);
              sendJson(res, 200, {
                ok: true,
                branch: activeBranch,
                output: outputs.join('\n') || `Publicado em origin/${activeBranch}.`,
              });
            } catch (pushErr) {
              const errMsg = pushErr.stderr?.toString() || pushErr.message;
              sendJson(res, 500, {
                ok: false,
                branch: activeBranch,
                error: 'Commit local criado, mas o push falhou.',
                output: [outputs.join('\n'), errMsg].filter(Boolean).join('\n'),
              });
            }
          } catch (err) {
            const errMsg = err.stderr?.toString() || err.message;
            sendJson(res, 400, { ok: false, error: errMsg, output: errMsg });
          }
          return;
        }

        sendJson(res, 404, { ok: false, error: 'Endpoint administrativo não encontrado.' });
      };

      server.middlewares.use(adminMiddleware);
    },
  };
}
