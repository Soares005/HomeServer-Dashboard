import express from 'express';
import Docker from 'dockerode';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Carregar variáveis de ambiente de .env se existir
try {
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach((line) => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...vals] = trimmed.split('=');
        if (key && vals.length > 0 && !process.env[key.trim()]) {
          process.env[key.trim()] = vals.join('=').trim();
        }
      }
    });
  }
} catch {
  // Ignorar erros ao ler .env
}

const app = express();
const port = process.env.PORT || 3100;
const dockerSocket = process.env.DOCKER_SOCKET || (
  process.platform === 'win32' ? '//./pipe/docker_engine' : '/var/run/docker.sock'
);

// ============================================================================
// Configuração de autenticação e CORS — Fail Closed
// ============================================================================

// API_KEY é obrigatória — servidor recusa iniciar sem ela
const API_KEY_RAW = process.env.API_KEY;
if (!API_KEY_RAW || API_KEY_RAW.trim() === '') {
  console.error('❌ ERRO: API_KEY não definida ou vazia. O servidor não pode iniciar sem autenticação.');
  console.error('   Gere uma chave forte: openssl rand -hex 32');
  console.error('   Adicione ao .env: API_KEY=sua_chave_aqui');
  process.exit(1);
}

// Trim antes de validar
const API_KEY = API_KEY_RAW.trim();

// Validar formato: 64 caracteres hexadecimais (256 bits de entropia)
const HEX64_REGEX = /^[0-9a-fA-F]{64}$/;
if (!HEX64_REGEX.test(API_KEY)) {
  console.error('❌ ERRO: API_KEY deve ter exatamente 64 caracteres hexadecimais (0-9, a-f, A-F).');
  console.error('   Gere uma chave válida: openssl rand -hex 32');
  process.exit(1);
}

// Converter para Buffer uma vez para comparação timing-safe
const API_KEY_BUFFER = Buffer.from(API_KEY, 'hex');

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

let docker = null;

/**
 * Cria o cliente Dockerode com base na variável DOCKER_SOCKET.
 * - Se começar com http:// ou https:// (ex: docker-socket-proxy), usa host/port HTTP.
 * - Caso contrário, trata como caminho de socket Unix (ex: /var/run/docker.sock).
 */
function createDockerClient() {
  const socket = process.env.DOCKER_SOCKET || (
    process.platform === 'win32' ? '//./pipe/docker_engine' : '/var/run/docker.sock'
  );

  if (socket.startsWith('http://') || socket.startsWith('https://')) {
    const url = new URL(socket);
    return new Docker({
      host: url.hostname,
      port: Number(url.port) || (url.protocol === 'https:' ? 443 : 80),
    });
  }

  return new Docker({ socketPath: socket });
}

try {
  docker = createDockerClient();
} catch (e) {
  console.warn('Docker socket initialization warning:', e.message);
}

// ============================================================================
// Docker Allowlist — apenas contentores explicitamente autorizados
// ============================================================================
const DOCKER_ALLOWED_CONTAINERS = (process.env.DOCKER_ALLOWED_CONTAINERS || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

// Middleware de autenticação via header X-API-Key (apenas header, nunca query string)
function requireAuth(req, res, next) {
  // Skip auth for public health endpoint
  if (req.originalUrl === '/api/health' || req.path === '/health') {
    return next();
  }

  const providedKeyRaw = req.headers['x-api-key'];
  if (!providedKeyRaw) {
    return res.status(401).json({ error: 'Não autorizado: API key ausente' });
  }

  // Trim antes de validar
  const providedKey = String(providedKeyRaw).trim();

  // Validar formato: 64 caracteres hexadecimais
  const HEX64_REGEX = /^[0-9a-fA-F]{64}$/;
  if (!HEX64_REGEX.test(providedKey)) {
    return res.status(401).json({ error: 'Não autorizado: API key inválida' });
  }

  // Comparar comprimento em bytes antes de timingSafeEqual
  const providedBuffer = Buffer.from(providedKey, 'hex');
  if (providedBuffer.length !== API_KEY_BUFFER.length || !crypto.timingSafeEqual(providedBuffer, API_KEY_BUFFER)) {
    return res.status(401).json({ error: 'Não autorizado: API key inválida' });
  }
  next();
}

// Middleware de CORS restritivo — Fail Closed
function corsMiddleware(req, res, next) {
  const origin = req.headers.origin;

  // Se há header Origin (browser), validar contra lista explícita
  if (origin) {
    const isAllowed = ALLOWED_ORIGINS.length > 0 && ALLOWED_ORIGINS.includes(origin);

    if (isAllowed) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    } else {
      // Origem não autorizada — não definir Access-Control-Allow-Origin
      // O browser bloqueará a resposta
      res.setHeader('Access-Control-Allow-Origin', '');
    }
  }
  // Sem header Origin (curl, native apps) — não definimos CORS headers, autenticação via X-API-Key aplica-se

  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,X-API-Key');
  // Não usar Access-Control-Allow-Credentials: true — API stateless, sem cookies

  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
}

// Rate limiting simples em memória para endpoints de ação
const actionRateLimits = new Map();
const RATE_LIMIT_WINDOW_MS = 2000; // 2 segundos
const RATE_LIMIT_MAX = 1;

function rateLimitAction(req, res, next) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const key = `${ip}:${req.path}`;
  const now = Date.now();

  const record = actionRateLimits.get(key);
  if (record && now - record.timestamp < RATE_LIMIT_WINDOW_MS) {
    if (record.count >= RATE_LIMIT_MAX) {
      return res.status(429).json({ error: 'Muitas tentativas. Aguarde antes de repetir.' });
    }
    record.count++;
  } else {
    actionRateLimits.set(key, { timestamp: now, count: 1 });
  }

  // Limpar entradas antigas periodicamente
  if (actionRateLimits.size > 1000) {
    for (const [k, v] of actionRateLimits.entries()) {
      if (now - v.timestamp > RATE_LIMIT_WINDOW_MS * 10) {
        actionRateLimits.delete(k);
      }
    }
  }

  next();
}

const metricHistory = {
  cpu: [],
  memory: [],
  disk: [],
  network: [],
};

// Encapsular estado de métricas em closures para evitar race conditions
function createCpuTracker() {
  let previousCpu = null;
  return function getCpuUsage() {
    try {
      const [user, nice, system, idle, iowait, irq, softirq, steal] = fs
        .readFileSync(path.join(PROC_DIR, 'stat'), 'utf8')
        .split('\n')[0]
        .trim()
        .split(/\s+/)
        .slice(1)
        .map(Number);
      const current = {
        idle: idle + iowait,
        total: user + nice + system + idle + iowait + irq + softirq + steal,
      };

      if (!previousCpu) {
        previousCpu = current;
        return 0;
      }

      const totalDelta = current.total - previousCpu.total;
      const idleDelta = current.idle - previousCpu.idle;
      previousCpu = current;

      if (totalDelta <= 0) return 0;
      return Math.round(Math.max(0, Math.min(100, (1 - idleDelta / totalDelta) * 100)));
    } catch (error) {
      const cpus = os.cpus();
      const current = cpus.reduce(
        (snapshot, cpu) => {
          const total = Object.values(cpu.times).reduce((sum, value) => sum + value, 0);
          return { idle: snapshot.idle + cpu.times.idle, total: snapshot.total + total };
        },
        { idle: 0, total: 0 },
      );

      if (!previousCpu) {
        previousCpu = current;
        return 0;
      }

      const totalDelta = current.total - previousCpu.total;
      const idleDelta = current.idle - previousCpu.idle;
      previousCpu = current;
      return totalDelta > 0 ? Math.round(Math.max(0, Math.min(100, (1 - idleDelta / totalDelta) * 100))) : 0;
    }
  };
}

function createNetworkTracker() {
  let previousNetwork = null;
  let previousNetworkTime = null;
  return function getNetworkUsage() {
    try {
      const lines = fs.readFileSync(path.join(PROC_DIR, 'net/dev'), 'utf8').trim().split('\n').slice(2);
      let totalRx = 0;
      let totalTx = 0;

      lines.forEach((line) => {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 10 || parts[0].includes(':') === false) {
          return;
        }
        totalRx += Number(parts[1] || 0);
        totalTx += Number(parts[9] || 0);
      });

      const current = { rx: totalRx, tx: totalTx };
      const now = Date.now();
      const elapsedSeconds = previousNetworkTime ? Math.max(1, (now - previousNetworkTime) / 1000) : null;
      previousNetworkTime = now;

      if (!previousNetwork || elapsedSeconds === null) {
        previousNetwork = current;
        return {
          rx: 0,
          tx: 0,
          percent: 0,
          throughput: '0 Mbps',
        };
      }

      const rx = Math.max(0, (current.rx - previousNetwork.rx) / elapsedSeconds);
      const tx = Math.max(0, (current.tx - previousNetwork.tx) / elapsedSeconds);
      previousNetwork = current;
      const throughputMbps = ((rx + tx) * 8) / 1024 / 1024;

      return {
        rx: Math.round(rx / 1024),
        tx: Math.round(tx / 1024),
        percent: Math.min(100, Math.round(throughputMbps)),
        throughput: `${throughputMbps.toFixed(1)} Mbps`,
      };
    } catch (error) {
      return {
        rx: 0,
        tx: 0,
        percent: 0,
        throughput: '0 Mbps',
      };
    }
  };
}

const getCpuUsage = createCpuTracker();
const getNetworkUsage = createNetworkTracker();

// ============================================================================
// 2.1 Notifications de Estado de Contentores (memória, sem persistência)
// ============================================================================

// Notifications criadas quando o estado de um contentor Docker muda.
// Mantidas apenas em memória; reiniciar o servidor limpa o histórico.
const MAX_NOTIFICATIONS = 200;
let notifications = [];

// previousContainerStates = null indica que ainda não houve a primeira amostra:
// nessa amostra apenas se registam os estados, sem gerar notificações.
let previousContainerStates = null;

function notificationFor(container, previousStatus) {
  const { name, status, state, statusText } = container;
  const now = new Date().toISOString();
  let title;
  let message;
  if (status === 'offline') {
    title = `Contentor Parado: "${name}"`;
    message = `O contentor "${name}" não está em execução (${statusText || state || 'indisponível'}).`;
  } else if (status === 'warning') {
    title = `Contentor a Reiniciar: "${name}"`;
    message = `O contentor "${name}" está a reiniciar.`;
  } else {
    title = `Contentor Online: "${name}"`;
    message = `O contentor "${name}" está a executar novamente.`;
  }

  return {
    id: crypto.randomUUID(),
    type: 'container_state_change',
    container: name,
    previousStatus: previousStatus ?? null,
    status,
    state: state || null,
    statusText: statusText || null,
    title,
    message,
    read: false,
    createdAt: now,
    readAt: null,
  };
}

function checkContainerChanges(currentContainers) {
  const currentStates = new Map(currentContainers.map((c) => [c.name, c.status]));
  const events = [];

  if (previousContainerStates === null) {
    // Primeira amostra: regista os estados sem gerar notificações (evita spam no arranque)
    previousContainerStates = currentStates;
    return events;
  }

  // Contentores existentes com estado alterado, ou contentores novos
  for (const [name, status] of currentStates) {
    const previous = previousContainerStates.get(name);
    if (previous === undefined || previous !== status) {
      const current = currentContainers.find((c) => c.name === name);
      events.push(notificationFor(current, previous ?? null));
    }
  }

  // Contentores que desapareceram da lista passam a indisponíveis
  for (const [name, previous] of previousContainerStates) {
    if (!currentStates.has(name)) {
      events.push(
        notificationFor({ name, status: 'offline', state: 'removed', statusText: 'Indisponível' }, previous),
      );
    }
  }

  previousContainerStates = currentStates;

  for (const event of events) {
    notifications.unshift(event);
    if (notifications.length > MAX_NOTIFICATIONS) {
      notifications.length = MAX_NOTIFICATIONS;
    }
  }

  return events;
}

const PROC_DIR = fs.existsSync('/host/proc') ? '/host/proc' : '/proc';
const SYS_DIR = fs.existsSync('/host/sys') ? '/host/sys' : '/sys';
const ROOT_DIR = fs.existsSync('/host/root') ? '/host/root' : (process.platform === 'win32' ? 'C:\\' : '/');

// ============================================================================
// 1. Métricas do Sistema Operativo
// ============================================================================

function getTemperatures() {
  const sensors = [];

  // Ler /sys/class/thermal (thermal zones — ACPI)
  try {
    const thermalBase = path.join(SYS_DIR, 'class/thermal');
    const zones = fs.readdirSync(thermalBase).filter(d => d.startsWith('thermal_zone'));
    for (const zone of zones) {
      try {
        const tempMilli = Number(fs.readFileSync(path.join(thermalBase, zone, 'temp'), 'utf8').trim());
        const type = fs.readFileSync(path.join(thermalBase, zone, 'type'), 'utf8').trim();
        if (!isNaN(tempMilli) && tempMilli > 0 && tempMilli < 200000) {
          sensors.push({ label: type, temp: Math.round(tempMilli / 1000 * 10) / 10, source: 'acpi' });
        }
      } catch (_) {}
    }
  } catch (_) {}

  // Ler /sys/class/hwmon (coretemp, acpitz, k10temp, etc.)
  try {
    const hwmonBase = path.join(SYS_DIR, 'class/hwmon');
    const hwmons = fs.readdirSync(hwmonBase).filter(d => d.startsWith('hwmon'));
    for (const hwmon of hwmons) {
      const hwmonDir = path.join(hwmonBase, hwmon);
      let chipName = 'unknown';
      try { chipName = fs.readFileSync(path.join(hwmonDir, 'name'), 'utf8').trim(); } catch (_) {}

      // Encontrar todos os temp*_input disponíveis
      let files;
      try { files = fs.readdirSync(hwmonDir); } catch (_) { continue; }

      const tempInputs = files.filter(f => /^temp\d+_input$/.test(f));
      for (const inputFile of tempInputs) {
        const idx = inputFile.replace('temp', '').replace('_input', '');
        try {
          const tempMilli = Number(fs.readFileSync(path.join(hwmonDir, inputFile), 'utf8').trim());
          if (isNaN(tempMilli) || tempMilli <= 0 || tempMilli > 120000) continue;

          let label = chipName;
          try {
            const labelFile = path.join(hwmonDir, `temp${idx}_label`);
            if (fs.existsSync(labelFile)) {
              label = fs.readFileSync(labelFile, 'utf8').trim();
            }
          } catch (_) {}

          // Evitar duplicados com acpi se for o mesmo sensor
          // Incluir chip e source na chave para evitar falsos positivos
          const newTemp = Math.round(tempMilli / 1000 * 10) / 10;
          const alreadyExists = sensors.some(
            s => Math.abs(s.temp - newTemp) < 2 && s.label === label && s.chip === chipName && s.source === 'hwmon'
          );
          if (!alreadyExists) {
            sensors.push({ label, temp: newTemp, chip: chipName, source: 'hwmon' });
          }
        } catch (_) {}
      }
    }
  } catch (_) {}

  // Extrair a temperatura principal do CPU (Package id 0 ou equivalente)
  const cpuTemp = sensors.find(s =>
    s.label === 'Package id 0' ||
    s.label === 'Tctl' ||
    s.label === 'Tdie' ||
    s.chip === 'coretemp' && s.label.includes('Package')
  ) || sensors.find(s => s.chip === 'coretemp' || s.source === 'acpi') || null;

  return {
    cpuTempC: cpuTemp ? cpuTemp.temp : null,
    all: sensors,
  };
}

function getMemoryUsage() {
  try {
    const values = Object.fromEntries(
      fs
        .readFileSync(path.join(PROC_DIR, 'meminfo'), 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((line) => {
          const [key, value] = line.split(/:\s+/);
          return [key, Number.parseInt(value, 10) * 1024];
        }),
    );
    const total = values.MemTotal || os.totalmem();
    const available = values.MemAvailable || values.MemFree || os.freemem();
    const used = total - available;
    const swapTotal = values.SwapTotal || 0;
    const swapFree = values.SwapFree || 0;

    return {
      totalGB: Number((total / 1024 ** 3).toFixed(1)),
      usedGB: Number((used / 1024 ** 3).toFixed(1)),
      availableGB: Number((available / 1024 ** 3).toFixed(1)),
      freeGB: Number(((values.MemFree || 0) / 1024 ** 3).toFixed(1)),
      percent: Math.round((used / total) * 100),
      swapTotalGB: Number((swapTotal / 1024 ** 3).toFixed(1)),
      swapUsedGB: Number(((swapTotal - swapFree) / 1024 ** 3).toFixed(1)),
    };
  } catch (error) {
    const total = os.totalmem();
    const free = os.freemem();
    const used = total - free;
    return {
      totalGB: Number((total / 1024 ** 3).toFixed(1)),
      usedGB: Number((used / 1024 ** 3).toFixed(1)),
      availableGB: Number((free / 1024 ** 3).toFixed(1)),
      freeGB: Number((free / 1024 ** 3).toFixed(1)),
      percent: Math.round((used / total) * 100),
      swapTotalGB: 0,
      swapUsedGB: 0,
    };
  }
}

function getDiskUsage() {
  try {
    const stats = fs.statfsSync(ROOT_DIR);
    const total = Number(stats.blocks) * Number(stats.bsize);
    const available = Number(stats.bavail) * Number(stats.bsize);
    const used = total - available;
    const percent = Math.round((used / total) * 100);

    const mounts = [
      {
        mount: '/',
        label: 'Sistema (eMMC/SSD)',
        totalGB: Number((total / 1024 ** 3).toFixed(1)),
        usedGB: Number((used / 1024 ** 3).toFixed(1)),
        freeGB: Number((available / 1024 ** 3).toFixed(1)),
        percent,
      },
    ];

    try {
      const storagePath = '/mnt/storage';
      if (fs.existsSync(storagePath)) {
        const sStats = fs.statfsSync(storagePath);
        const sTotal = Number(sStats.blocks) * Number(sStats.bsize);
        const sAvailable = Number(sStats.bavail) * Number(sStats.bsize);
        const sUsed = sTotal - sAvailable;
        if (sTotal > 0) {
          mounts.push({
            mount: '/mnt/storage',
            label: 'Disco Secundário (/mnt/storage)',
            totalGB: Number((sTotal / 1024 ** 3).toFixed(1)),
            usedGB: Number((sUsed / 1024 ** 3).toFixed(1)),
            freeGB: Number((sAvailable / 1024 ** 3).toFixed(1)),
            percent: Math.round((sUsed / sTotal) * 100),
          });
        }
      }
    } catch (_) {}

    return {
      totalGB: Number((total / 1024 ** 3).toFixed(1)),
      usedGB: Number((used / 1024 ** 3).toFixed(1)),
      freeGB: Number((available / 1024 ** 3).toFixed(1)),
      percent,
      mounts,
    };
  } catch (error) {
    return { totalGB: 0, usedGB: 0, freeGB: 0, percent: 0, mounts: [] };
  }
}

let cachedDockerDf = null;
let lastDockerDfFetch = 0;

async function getDockerDiskUsage() {
  if (!docker) return null;
  const now = Date.now();
  if (cachedDockerDf && now - lastDockerDfFetch < 60000) {
    return cachedDockerDf;
  }
  try {
    const df = await docker.df();
    let imgTotal = 0;
    let imgReclaimable = 0;
    for (const img of df.Images || []) {
      imgTotal += img.Size || 0;
      if (!img.Containers || img.Containers === 0) {
        imgReclaimable += img.Size || 0;
      }
    }
    let contTotal = 0;
    for (const cont of df.Containers || []) {
      contTotal += cont.SizeRw || 0;
    }
    cachedDockerDf = {
      imagesTotalGB: Number((imgTotal / 1024 ** 3).toFixed(2)),
      imagesReclaimableGB: Number((imgReclaimable / 1024 ** 3).toFixed(2)),
      containersTotalGB: Number((contTotal / 1024 ** 3).toFixed(2)),
      imageCount: (df.Images || []).length,
      containerCount: (df.Containers || []).length,
    };
    lastDockerDfFetch = now;
    return cachedDockerDf;
  } catch (e) {
    return cachedDockerDf || null;
  }
}

function computeSystemHealth(disk, temperatures, cpuPercent, dockerDf) {
  const alerts = [];

  // 1. Alerta de Armazenamento Inteligente
  if (disk.percent >= 90 || disk.freeGB <= 10) {
    alerts.push({
      id: 'storage-critical',
      level: 'critical',
      type: 'storage',
      title: 'Espaço em Disco Crítico',
      message: `Apenas ${disk.freeGB} GB livres (${disk.percent}% ocupado). Risco de paragem de contentores Docker e falhas de escrita de logs.`,
      metric: `${disk.freeGB} GB livres`,
      action: 'prune-docker',
      actionLabel: 'Libertar Espaço Docker',
    });
  } else if (disk.percent >= 80 || disk.freeGB <= 18) {
    const recInfo = dockerDf?.imagesReclaimableGB ? ` (tens ~${dockerDf.imagesReclaimableGB} GB recuperáveis no Docker)` : '';
    alerts.push({
      id: 'storage-warning',
      level: 'warning',
      type: 'storage',
      title: 'Atenção ao Armazenamento',
      message: `O disco principal está a ${disk.percent}% da capacidade (${disk.freeGB} GB livres)${recInfo}. Recomenda-se limpeza preventiva.`,
      metric: `${disk.freeGB} GB livres`,
      action: 'prune-docker',
      actionLabel: 'Libertar Espaço Docker',
    });
  }

  // 2. Alerta Térmico
  const cpuTemp = temperatures?.cpuTempC ?? (temperatures?.all && temperatures.all[0]?.temp);
  const validTemps = (temperatures?.all || []).map((s) => s.temp).filter((t) => typeof t === 'number' && !isNaN(t));
  const maxTemp = validTemps.length > 0 ? Math.max(...validTemps) : cpuTemp;

  let thermalStatus = {
    level: 'normal',
    label: 'Normal',
    badge: 'ESTÁVEL',
    maxTemp: maxTemp || null,
    cpuTemp: cpuTemp || null,
  };

  if (maxTemp != null && maxTemp >= 75) {
    thermalStatus = { level: 'critical', label: 'Crítico', badge: 'SOBREAQUECIMENTO', maxTemp, cpuTemp };
    alerts.push({
      id: 'thermal-critical',
      level: 'critical',
      type: 'thermal',
      title: 'Temperatura Excessiva do Processador',
      message: `O sensor atingiu ${maxTemp}°C no Celeron J3455. Risco de thermal throttling e degradação de performance. Verifica a ventilação do mini PC.`,
      metric: `${maxTemp}°C`,
    });
  } else if (maxTemp != null && maxTemp >= 65) {
    thermalStatus = { level: 'warning', label: 'Elevada', badge: 'TEMPERATURA ELEVADA', maxTemp, cpuTemp };
    alerts.push({
      id: 'thermal-warning',
      level: 'warning',
      type: 'thermal',
      title: 'Temperatura do Processador Elevada',
      message: `O processador está a ${maxTemp}°C. Monitoriza se o mini PC está num espaço com circulação de ar adequada.`,
      metric: `${maxTemp}°C`,
    });
  } else if (maxTemp != null) {
    thermalStatus = { level: 'normal', label: 'Estável', badge: 'REFRIGERAÇÃO BOA', maxTemp, cpuTemp };
  }

  return {
    status: alerts.some((a) => a.level === 'critical') ? 'critical' : alerts.length > 0 ? 'warning' : 'healthy',
    alerts,
    thermal: thermalStatus,
    dockerStorage: dockerDf || null,
  };
}

function updateHistory(name, value) {
  metricHistory[name].push(value);
  if (metricHistory[name].length > 12) metricHistory[name].shift();
  return [...metricHistory[name]];
}

// ============================================================================
// 2. Docker Containers
// ============================================================================

function normalizeContainerName(container) {
  const raw = container.Names?.[0] || container.Name || 'container';
  return raw.replace(/^\//, '');
}

async function getDockerStatus() {
  if (!docker) {
    // Sem socket Docker: não há estados para comparar, reinicia a semente na próxima amostra
    previousContainerStates = null;
    return [{ name: 'Docker Desativado', status: 'offline', details: 'Socket não configurado' }];
  }

  try {
    const containers = await docker.listContainers({ all: true });
    const mapped = containers.map((container) => {
      const status = container.State === 'running'
        ? 'online'
        : container.State === 'restarting'
          ? 'warning'
          : 'offline';

      const ports = (container.Ports || [])
        .filter(p => p.PublicPort)
        .map(p => `${p.PublicPort}:${p.PrivatePort}`)
        .join(', ');

      return {
        name: normalizeContainerName(container),
        status,
        image: container.Image,
        state: container.State,
        statusText: container.Status,
        ports: ports || undefined,
      };
    });

    checkContainerChanges(mapped);
    return mapped;
  } catch (error) {
    return [
      { name: 'Docker API', status: 'offline', details: error.message },
    ];
  }
}

// ============================================================================
// 3. Internet & Conectividade
// ============================================================================

async function checkInternetStatus() {
  const gatewayUrl = process.env.GATEWAY_URL;
  const externalUrl = process.env.INTERNET_PING_URL || 'https://1.1.1.1';

  if (!gatewayUrl) {
    return {
      online: false,
      latencyMs: 0,
      target: '1.1.1.1',
      gateway: { online: false, latencyMs: 0 },
    };
  }

  async function pingTarget(url, timeoutMs = 2000) {
    const start = Date.now();
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), timeoutMs);
      const res = await fetch(url, { method: 'HEAD', signal: controller.signal });
      clearTimeout(t);
      return { online: res.ok || res.status < 500, latencyMs: Date.now() - start };
    } catch (_) {
      return { online: false, latencyMs: 0 };
    }
  }

  const [gateway, external] = await Promise.all([
    pingTarget(gatewayUrl),
    pingTarget(externalUrl),
  ]);

  return {
    online: external.online,
    latencyMs: external.latencyMs,
    target: '1.1.1.1',
    gateway: {
      online: gateway.online,
      latencyMs: gateway.latencyMs,
    },
  };
}

// ============================================================================
// 3.1 Speedtest Tracker API (Porta 8765)
// ============================================================================

async function getSpeedtestStats() {
  const speedtestUrl = process.env.SPEEDTEST_URL;
  if (!speedtestUrl) {
    return { available: false, error: 'Speedtest Tracker não configurado no servidor' };
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${speedtestUrl.replace(/\/$/, '')}/api/speedtest/latest`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return { available: false };
    const json = await res.json();
    if (json && json.data) {
      const d = json.data;
      return {
        available: true,
        downloadMbps: Number(d.download) ? Number(Number(d.download).toFixed(1)) : 0,
        uploadMbps: Number(d.upload) ? Number(Number(d.upload).toFixed(1)) : 0,
        pingMs: Number(d.ping) ? Number(Number(d.ping).toFixed(1)) : 0,
        serverName: d.server_name || null,
        serverHost: d.server_host || null,
        url: d.url || null,
        createdAt: d.created_at || null,
        failed: Boolean(d.failed),
      };
    }
    return { available: false };
  } catch (e) {
    return { available: false, error: e.message };
  }
}

// ============================================================================
// 3.2 Media & Torrents (Transmission, Jellyfin, Jellyseerr)
// ============================================================================

async function getTransmissionStats() {
  const url = process.env.TRANSMISSION_URL;
  const user = process.env.TRANSMISSION_USER;
  const pass = process.env.TRANSMISSION_PASS;

  if (!url || !user || !pass) {
    return { available: false, error: 'Transmission não configurado no servidor' };
  }

  const auth = Buffer.from(`${user}:${pass}`).toString('base64');

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    const sessionRes = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}` },
      signal: controller.signal,
    });

    const sessionId = sessionRes.headers.get('x-transmission-session-id');
    if (!sessionId) {
      clearTimeout(timeout);
      return { available: false, error: 'Falha ao obter session-id do Transmission' };
    }

    const rpcHeaders = {
      Authorization: `Basic ${auth}`,
      'x-transmission-session-id': sessionId,
      'Content-Type': 'application/json',
    };

    const [statsRes, torrentsRes] = await Promise.all([
      fetch(url, {
        method: 'POST',
        headers: rpcHeaders,
        body: JSON.stringify({ method: 'session-stats' }),
        signal: controller.signal,
      }),
      fetch(url, {
        method: 'POST',
        headers: rpcHeaders,
        body: JSON.stringify({
          method: 'torrent-get',
          arguments: {
            fields: ['id', 'name', 'status', 'rateDownload', 'rateUpload', 'percentDone', 'totalSize', 'uploadRatio'],
          },
        }),
        signal: controller.signal,
      }),
    ]);
    clearTimeout(timeout);

    const statsJson = statsRes.ok ? await statsRes.json() : null;
    const torrentsJson = torrentsRes.ok ? await torrentsRes.json() : null;

    const args = statsJson?.arguments || {};
    const torrentsRaw = torrentsJson?.arguments?.torrents || [];

    const statusMap = {
      0: 'Parado',
      1: 'Fila Verificação',
      2: 'A Verificar',
      3: 'Fila Download',
      4: 'A Descarregar',
      5: 'Fila Envio',
      6: 'A Semear',
    };

    const torrents = torrentsRaw.map((t) => ({
      id: t.id,
      name: t.name,
      status: t.status,
      statusText: statusMap[t.status] || 'Ativo',
      percent: Math.round((t.percentDone || 0) * 100),
      downloadSpeedKBs: Math.round((t.rateDownload || 0) / 1024),
      uploadSpeedKBs: Math.round((t.rateUpload || 0) / 1024),
      sizeGB: Number(((t.totalSize || 0) / (1024 * 1024 * 1024)).toFixed(2)),
    }));

    return {
      available: true,
      activeTorrents: args.activeTorrentCount || 0,
      totalTorrents: args.torrentCount || torrents.length,
      downloadSpeedKBs: Math.round((args.downloadSpeed || 0) / 1024),
      uploadSpeedKBs: Math.round((args.uploadSpeed || 0) / 1024),
      torrents,
    };
  } catch (e) {
    return { available: false, error: e.message };
  }
}

let cachedLatestMedia = null;
let lastLatestMediaFetch = 0;

async function getJellyfinLatestMedia(jellyfinUrl, apiKey) {
  const now = Date.now();
  if (cachedLatestMedia && now - lastLatestMediaFetch < 60000) {
    return cachedLatestMedia;
  }

  try {
    const header = `MediaBrowser Client="Dashboard", Device="Server", DeviceId="1", Version="1.0.0", Token="${apiKey}"`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    const [moviesRes, seriesRes] = await Promise.all([
      fetch(
        `${jellyfinUrl.replace(/\/$/, '')}/Items?SortBy=DateCreated&SortOrder=Descending&IncludeItemTypes=Movie&Limit=6&Recursive=true&Fields=Overview,CommunityRating,PremiereDate,BackdropImageTags,PrimaryImageAspectRatio`,
        {
          headers: { Authorization: header },
          signal: controller.signal,
        }
      )
        .then((r) => r.json())
        .catch(() => ({ Items: [] })),
      fetch(
        `${jellyfinUrl.replace(/\/$/, '')}/Items?SortBy=DateCreated&SortOrder=Descending&IncludeItemTypes=Series&Limit=6&Recursive=true&Fields=Overview,CommunityRating,PremiereDate,BackdropImageTags,PrimaryImageAspectRatio`,
        {
          headers: { Authorization: header },
          signal: controller.signal,
        }
      )
        .then((r) => r.json())
        .catch(() => ({ Items: [] })),
    ]);
    clearTimeout(timeout);

    const combined = [...(moviesRes.Items || []), ...(seriesRes.Items || [])];
    combined.sort((a, b) => new Date(b.DateCreated || 0).getTime() - new Date(a.DateCreated || 0).getTime());

    cachedLatestMedia = combined.slice(0, 10).map((item) => ({
      id: item.Id,
      name: item.Name,
      type: item.Type === 'Movie' ? 'Filme' : item.Type === 'Series' ? 'Série' : item.Type,
      year: item.ProductionYear || (item.PremiereDate ? new Date(item.PremiereDate).getFullYear() : null),
      rating: item.CommunityRating ? Number(item.CommunityRating.toFixed(1)) : null,
      imageType:
        item.BackdropImageTags && item.BackdropImageTags.length > 0
          ? 'Backdrop'
          : item.ImageTags && item.ImageTags.Thumb
          ? 'Thumb'
          : 'Primary',
    }));
    lastLatestMediaFetch = now;
    return cachedLatestMedia;
  } catch (err) {
    return cachedLatestMedia || [];
  }
}

async function getJellyfinStats() {
  const jellyfinUrl = process.env.JELLYFIN_URL;
  const apiKey = process.env.JELLYFIN_API_KEY;

  if (!jellyfinUrl || !apiKey) {
    return { available: false, error: 'Jellyfin não configurado no servidor' };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);

    const header = `MediaBrowser Client="Dashboard", Device="Server", DeviceId="1", Version="1.0.0", Token="${apiKey}"`;
    const [res, latestMedia] = await Promise.all([
      fetch(`${jellyfinUrl.replace(/\/$/, '')}/Sessions`, {
        headers: { Authorization: header },
        signal: controller.signal,
      }),
      getJellyfinLatestMedia(jellyfinUrl, apiKey),
    ]);
    clearTimeout(timeout);

    if (!res.ok) return { available: false, status: `HTTP ${res.status}`, latestMedia: latestMedia || [] };
    const sessions = await res.json();

    const activeStreams = (Array.isArray(sessions) ? sessions : []).filter((s) => s.NowPlayingItem);

    return {
      available: true,
      totalSessions: sessions.length,
      activeCount: activeStreams.length,
      latestMedia: latestMedia || [],
      streams: activeStreams.map((s) => ({
        user: s.UserName || 'Utilizador',
        client: s.Client || s.DeviceName || 'Dispositivo',
        title: s.NowPlayingItem.Name,
        seriesName: s.NowPlayingItem.SeriesName || null,
        episodeTitle: s.NowPlayingItem.IndexNumber != null ? `T${s.NowPlayingItem.ParentIndexNumber || 1}:E${s.NowPlayingItem.IndexNumber}` : null,
        isPaused: s.PlayState ? s.PlayState.IsPaused : false,
        isDirectPlay: s.TranscodingInfo ? s.TranscodingInfo.IsVideoDirect : true,
      })),
    };
  } catch (e) {
    return { available: false, error: e.message };
  }
}

async function getJellyseerrStats() {
  const url = process.env.JELLYSEERR_URL;
  const apiKey = process.env.JELLYSEERR_API_KEY;

  if (!url || !apiKey) {
    return { available: false, error: 'Jellyseerr não configurado no servidor' };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);

    const res = await fetch(`${url.replace(/\/$/, '')}/api/v1/request/count`, {
      headers: { 'X-Api-Key': apiKey },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) return { available: false };
    const json = await res.json();
    return {
      available: true,
      total: json.total || 0,
      pending: json.pending || 0,
    };
  } catch (e) {
    return { available: false, error: e.message };
  }
}

// ============================================================================
// 4. AdGuard Home API
// ============================================================================

async function getAdguardStats() {
  const adguardUrl = process.env.ADGUARD_URL;
  if (!adguardUrl) return null;

  try {
    const headers = {};
    if (process.env.ADGUARD_USER && process.env.ADGUARD_PASS) {
      const auth = Buffer.from(`${process.env.ADGUARD_USER}:${process.env.ADGUARD_PASS}`).toString('base64');
      headers['Authorization'] = `Basic ${auth}`;
    }

    const base = adguardUrl.replace(/\/$/, '');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    const [statsRes, statusRes, topDomainsRes] = await Promise.allSettled([
      fetch(`${base}/control/stats`, { headers, signal: controller.signal }),
      fetch(`${base}/control/status`, { headers, signal: controller.signal }),
      fetch(`${base}/control/stats?top=1`, { headers, signal: controller.signal }),
    ]);
    clearTimeout(timeout);

    let stats = null;
    let status = null;

    if (statsRes.status === 'fulfilled' && statsRes.value.ok) {
      stats = await statsRes.value.json();
    }
    if (statusRes.status === 'fulfilled' && statusRes.value.ok) {
      status = await statusRes.value.json();
    }

    if (!stats && !status) {
      return { available: false, reason: 'Sem credenciais ou servidor inacessível' };
    }

    const totalQueries = stats?.num_dns_queries || 0;
    const blockedQueries = stats?.num_blocked_filtering || 0;
    const safeSearchBlocked = stats?.num_replaced_safesearch || 0;
    const parentalBlocked = stats?.num_replaced_parental || 0;
    const safeBlocked = stats?.num_replaced_safebrowsing || 0;
    const allowedQueries = totalQueries - blockedQueries - safeSearchBlocked - parentalBlocked - safeBlocked;
    const blockedPercent = totalQueries > 0 ? ((blockedQueries / totalQueries) * 100).toFixed(1) : '0';

    // Dados horários (últimas 24h) — stats.time_units, stats.dns_queries, stats.blocked_filtering
    const timeUnits = stats?.time_units || 'hours';
    const dnsQueriesChart = stats?.dns_queries || [];
    const blockedFilteringChart = stats?.blocked_filtering || [];

    // Top bloqueados
    const topBlocked = (stats?.top_blocked_domains || []).slice(0, 8).map(d => {
      const domain = Object.keys(d)[0];
      return { domain, count: d[domain] };
    });

    // Top queries
    const topQueried = (stats?.top_queried_domains || []).slice(0, 5).map(d => {
      const domain = Object.keys(d)[0];
      return { domain, count: d[domain] };
    });

    return {
      available: true,
      protectionEnabled: status?.protection_enabled ?? true,
      version: status?.version || null,
      totalQueries,
      blockedQueries,
      allowedQueries: Math.max(0, allowedQueries),
      safeSearchBlocked,
      blockedPercent: Number(blockedPercent),
      avgProcessingTimeMs: stats?.avg_processing_time ? Number((stats.avg_processing_time * 1000).toFixed(2)) : 0,
      // Gráfico donut
      donut: {
        blocked: blockedQueries,
        allowed: Math.max(0, allowedQueries),
        safeSearch: safeSearchBlocked,
        parental: parentalBlocked,
      },
      // Gráfico de linha 24h
      chart: {
        timeUnits,
        queries: dnsQueriesChart,
        blocked: blockedFilteringChart,
      },
      topBlocked,
      topQueried,
    };
  } catch (e) {
    return { available: false, error: e.message };
  }
}

// ============================================================================
// 5. Home Assistant API
// ============================================================================

async function getHomeAssistantStats() {
  const hassUrl = process.env.HASS_URL;
  if (!hassUrl) return null;

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (process.env.HASS_TOKEN) {
      headers['Authorization'] = `Bearer ${process.env.HASS_TOKEN}`;
    }

    const base = hassUrl.replace(/\/$/, '');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    const [statesRes, configRes] = await Promise.allSettled([
      fetch(`${base}/api/states`, { headers, signal: controller.signal }),
      fetch(`${base}/api/config`, { headers, signal: controller.signal }),
    ]);
    clearTimeout(timeout);

    if (statesRes.status === 'rejected' || !statesRes.value.ok) {
      return { available: false, status: `HTTP ${statesRes.value?.status || 'erro'}` };
    }

    const states = await statesRes.value.json();
    let config = null;
    if (configRes.status === 'fulfilled' && configRes.value.ok) {
      config = await configRes.value.json();
    }

    // Luzes
    const lights = states.filter(s => s.entity_id.startsWith('light.'));
    const lightsOn = lights.filter(s => s.state === 'on');

    // Interruptores
    const switches = states.filter(s => s.entity_id.startsWith('switch.'));
    const switchesOn = switches.filter(s => s.state === 'on');

    // Pessoas/presença
    const persons = states.filter(s => s.entity_id.startsWith('person.'));
    const personsHome = persons.filter(s => s.state === 'home');

    // Sensores de temperatura do HA
    const tempSensors = states
      .filter(s =>
        s.entity_id.startsWith('sensor.') &&
        s.attributes?.unit_of_measurement === '°C' &&
        !isNaN(parseFloat(s.state))
      )
      .map(s => ({
        name: s.attributes.friendly_name || s.entity_id.replace('sensor.', ''),
        temp: parseFloat(s.state),
        unit: '°C',
      }))
      .slice(0, 10);

    // Sensores de energia (watt)
    const powerSensors = states
      .filter(s =>
        s.entity_id.startsWith('sensor.') &&
        (s.attributes?.device_class === 'power' || s.attributes?.unit_of_measurement === 'W') &&
        !isNaN(parseFloat(s.state)) && parseFloat(s.state) >= 0
      )
      .map(s => ({
        name: s.attributes.friendly_name || s.entity_id.replace('sensor.', ''),
        watts: parseFloat(s.state),
      }))
      .slice(0, 6);

    // Automações ativas
    const automations = states.filter(s => s.entity_id.startsWith('automation.'));
    const automationsOn = automations.filter(s => s.state === 'on').length;

    // Câmeras
    const cameras = states.filter(s => s.entity_id.startsWith('camera.')).length;

    // Media players a reproduzir
    const mediaPlaying = states
      .filter(s => s.entity_id.startsWith('media_player.') && s.state === 'playing')
      .map(s => s.attributes.friendly_name || s.entity_id);

    // Alertas/problemas
    const alerts = states
      .filter(s =>
        (s.entity_id.startsWith('binary_sensor.') && s.state === 'on' && s.attributes?.device_class === 'problem') ||
        (s.entity_id.startsWith('alert.') && s.state === 'on')
      )
      .map(s => s.attributes.friendly_name || s.entity_id)
      .slice(0, 5);

    return {
      available: true,
      status: 'online',
      version: config?.version || null,
      location: config?.location_name || null,
      totalEntities: states.length,
      // Luzes
      lights: {
        total: lights.length,
        on: lightsOn.length,
        list: lightsOn.slice(0, 6).map(s => s.attributes.friendly_name || s.entity_id),
        items: lights.map(s => ({
          entity_id: s.entity_id,
          name: s.attributes.friendly_name || s.entity_id,
          state: s.state,
        })),
      },
      // Interruptores
      switches: {
        total: switches.length,
        on: switchesOn.length,
        items: switches.map(s => ({
          entity_id: s.entity_id,
          name: s.attributes.friendly_name || s.entity_id,
          state: s.state,
        })),
      },
      // Pessoas
      persons: { total: persons.length, home: personsHome.length, list: personsHome.map(s => s.attributes.friendly_name || s.entity_id) },
      // Automações
      automations: { total: automations.length, on: automationsOn },
      // Câmeras
      cameras,
      // Media
      mediaPlaying,
      // Sensores
      tempSensors,
      powerSensors,
      // Alertas
      alerts,
    };
  } catch (e) {
    return { available: false, status: 'offline', error: e.message };
  }
}

// ============================================================================
// 6. Verificação de Serviços Locais
// ============================================================================

const defaultServices = [
  { name: 'AdGuard Home', url: process.env.ADGUARD_URL || 'http://localhost:8080', icon: '🛡️' },
  { name: 'Home Assistant', url: process.env.HASS_URL || 'http://localhost:8123', icon: '🏠' },
  { name: 'Portainer', url: 'http://localhost:8000', icon: '🐳' },
  { name: 'Jellyfin', url: 'http://localhost:8096', icon: '🍿' },
  { name: 'Uptime Kuma', url: 'http://localhost:3001', icon: '⏱️' },
  { name: 'Nginx Proxy', url: 'http://localhost:81', icon: '🌐' },
  { name: 'Immich', url: 'http://localhost:2283', icon: '🖼️' },
  { name: 'Transmission', url: 'http://localhost:9091', icon: '📥' },
  { name: 'Qbittorrent', url: 'http://localhost:8085', icon: '📥' },
  { name: 'Sonarr', url: 'http://localhost:8989', icon: '📺' },
  { name: 'Radarr', url: 'http://localhost:7878', icon: '🎬' },
  { name: 'Prowlarr', url: 'http://localhost:9696', icon: '🔍' },
  { name: 'Vaultwarden', url: 'http://localhost:80', icon: '🔒' },
  { name: 'File Browser', url: 'http://localhost:8082', icon: '📁' },
  { name: 'Jellyseerr', url: 'http://localhost:5055', icon: '🍿' },
  { name: 'Speedtest Tracker', url: 'http://localhost:8765', icon: '⚡' },
];

async function checkService(service) {
  const start = Date.now();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1500);
    const res = await fetch(service.url, { method: 'GET', signal: controller.signal });
    clearTimeout(timeout);
    const latency = Date.now() - start;
    return {
      name: service.name,
      status: res.status < 400 ? 'ok' : res.status < 500 ? 'warn' : 'error',
      detail: `${latency} ms`,
      icon: service.icon,
    };
  } catch (err) {
    return {
      name: service.name,
      status: 'error',
      detail: err.name === 'AbortError' ? 'timeout' : 'offline',
      icon: service.icon,
    };
  }
}

async function getServices() {
  const results = await Promise.allSettled(defaultServices.map(checkService));
  return results.map((r, index) => {
    if (r.status === 'fulfilled') return r.value;
    return {
      name: defaultServices[index].name,
      status: 'error',
      detail: 'erro',
      icon: defaultServices[index].icon,
    };
  });
}

// ============================================================================
// 7. Middlewares e Endpoints da API
// ============================================================================

app.use(express.json());
app.use(corsMiddleware);

// Endpoint de health check (público para load balancers/monitoring) - deve vir ANTES do middleware de auth
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: os.uptime(), timestamp: new Date().toISOString() });
});

// Aplicar autenticação a todos os endpoints /api/* (exceto /api/health que já foi definido)
app.use('/api/', requireAuth);

app.get('/api/overview', async (req, res) => {
  const cpuPercent = Math.round(getCpuUsage());
  const memory = getMemoryUsage();
  const disk = getDiskUsage();
  const network = getNetworkUsage();
  const temperatures = getTemperatures();

  const [containers, internet, adguard, homeassistant, services, speedtest, transmission, jellyfin, jellyseerr, dockerStorage] = await Promise.all([
    getDockerStatus(),
    checkInternetStatus(),
    getAdguardStats(),
    getHomeAssistantStats(),
    getServices(),
    getSpeedtestStats(),
    getTransmissionStats(),
    getJellyfinStats(),
    getJellyseerrStats(),
    getDockerDiskUsage(),
  ]);

  const uptimeSeconds = os.uptime();
  const hours = Math.floor(uptimeSeconds / 3600);
  const minutes = Math.floor((uptimeSeconds % 3600) / 60);

  const systemHealth = computeSystemHealth(disk, temperatures, cpuPercent, dockerStorage);

  const payload = {
    hostname: os.hostname(),
    uptimeText: `${hours}h ${minutes}m`,
    status: 'online',
    systemHealth,
    cpu: {
      percent: cpuPercent,
      trend: updateHistory('cpu', cpuPercent),
      cores: os.cpus().length,
      model: os.cpus()[0]?.model || 'Host CPU',
      tempC: temperatures.cpuTempC,
    },
    temperatures: temperatures.all,
    memory: {
      percent: memory.percent,
      totalGB: Number(memory.totalGB),
      usedGB: Number(memory.usedGB),
      freeGB: Number(memory.freeGB),
      availableGB: Number(memory.availableGB),
      swapTotalGB: Number(memory.swapTotalGB),
      swapUsedGB: Number(memory.swapUsedGB),
      trend: updateHistory('memory', memory.percent),
    },
    disk: {
      percent: disk.percent,
      usedGB: Number(disk.usedGB),
      freeGB: Number(disk.freeGB),
      totalGB: Number(disk.totalGB),
      mounts: disk.mounts || [],
      trend: updateHistory('disk', disk.percent),
    },
    network: {
      percent: network.percent,
      throughput: network.throughput,
      tx: network.tx,
      rx: network.rx,
      trend: updateHistory('network', network.percent),
    },
    internet,
    speedtest,
    media: {
      transmission,
      jellyfin,
      jellyseerr,
    },
    adguard,
    homeassistant,
    containers,
    services,
    totals: {
      running: containers.filter((c) => c.status === 'online').length,
      warning: containers.filter((c) => c.status === 'warning').length,
      offline: containers.filter((c) => c.status === 'offline').length,
    },
    notifications: [...notifications].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    ),
    notificationsUnreadCount: notifications.filter((n) => !n.read).length,
  };

  res.json(payload);
});

// ============================================================================
// 8. Endpoints de Ações Interativas (AdGuard, Home Assistant, Docker)
// ============================================================================

// Alternar / Pausar proteção do AdGuard Home
app.post('/api/adguard/protection', rateLimitAction, async (req, res) => {
  const adguardUrl = process.env.ADGUARD_URL;
  if (!adguardUrl) {
    return res.status(503).json({ error: 'ADGUARD_URL não configurada no servidor' });
  }

  const { enabled, duration } = req.body;
  // Validação de entrada
  if (typeof enabled !== 'boolean') {
    return res.status(400).json({ error: 'Parâmetro "enabled" deve ser boolean' });
  }
  if (duration !== undefined) {
    const d = Number(duration);
    if (!Number.isInteger(d) || d <= 0 || d > 86400000) {
      return res.status(400).json({ error: 'Parâmetro "duration" deve ser inteiro positivo (máx 24h)' });
    }
  }

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (process.env.ADGUARD_USER && process.env.ADGUARD_PASS) {
      const auth = Buffer.from(`${process.env.ADGUARD_USER}:${process.env.ADGUARD_PASS}`).toString('base64');
      headers['Authorization'] = `Basic ${auth}`;
    }

    const base = adguardUrl.replace(/\/$/, '');
    const body = { enabled };
    if (duration !== undefined) {
      body.duration = Number(duration);
    }

    const resp = await fetch(`${base}/control/protection`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (resp.ok) {
      return res.json({ success: true, enabled: body.enabled, duration: body.duration || null });
    } else {
      const errText = await resp.text();
      return res.status(resp.status).json({ error: errText || 'Erro ao alterar proteção AdGuard' });
    }
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Alternar estado de entidade no Home Assistant (luz, switch, etc.)
app.post('/api/homeassistant/toggle', rateLimitAction, async (req, res) => {
  const hassUrl = process.env.HASS_URL;
  if (!hassUrl || !process.env.HASS_TOKEN) {
    return res.status(503).json({ error: 'Home Assistant não configurado no servidor' });
  }

  const { entity_id } = req.body;
  // Validação de entrada
  if (typeof entity_id !== 'string' || entity_id.trim() === '') {
    return res.status(400).json({ error: 'entity_id é obrigatório e deve ser string não vazia' });
  }
  // Validar formato básico: domain.entity
  if (!entity_id.includes('.')) {
    return res.status(400).json({ error: 'entity_id deve ter formato domain.entity (ex: light.living_room)' });
  }

  try {
    const base = hassUrl.replace(/\/$/, '');
    const domain = entity_id.split('.')[0] || 'homeassistant';
    const resp = await fetch(`${base}/api/services/${domain}/toggle`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.HASS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ entity_id }),
    });

    if (resp.ok) {
      const result = await resp.json();
      return res.json({ success: true, result });
    } else {
      const errText = await resp.text();
      return res.status(resp.status).json({ error: errText || 'Erro no Home Assistant' });
    }
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Helper: validar se contentor existe na lista conhecida
async function validateContainerName(name) {
  if (!docker) return false;
  try {
    const containers = await docker.listContainers({ all: true });
    const knownNames = containers.map(c =>
      c.Names?.[0]?.replace(/^\//, '') || c.Name?.replace(/^\//, '') || c.Id
    );
    return knownNames.includes(name);
  } catch {
    return false;
  }
}

// Helper: validar se contentor está na allowlist explícita
function isContainerAllowed(name) {
  return DOCKER_ALLOWED_CONTAINERS.length > 0 && DOCKER_ALLOWED_CONTAINERS.includes(name);
}

// Reiniciar Contentor Docker — apenas contentores na allowlist
app.post('/api/docker/restart/:name', rateLimitAction, async (req, res) => {
  const containerName = req.params.name;
  if (!containerName || containerName.includes('/') || containerName.includes('\\')) {
    return res.status(400).json({ error: 'Nome de contentor inválido' });
  }
  const exists = await validateContainerName(containerName);
  if (!exists) {
    return res.status(404).json({ error: 'Contentor não encontrado' });
  }
  if (!isContainerAllowed(containerName)) {
    return res.status(403).json({ error: 'Contentor não autorizado para reinício. Adicione a DOCKER_ALLOWED_CONTAINERS.' });
  }
  try {
    const container = docker.getContainer(containerName);
    await container.restart({ t: 10 });
    return res.json({ success: true, message: `Contentor ${containerName} reiniciado com sucesso.` });
  } catch (err) {
    return res.status(500).json({ error: `Erro ao reiniciar ${containerName}: ${err.message}` });
  }
});

// Obter últimas linhas de logs de um Contentor Docker — apenas contentores na allowlist
app.get('/api/docker/logs/:name', rateLimitAction, async (req, res) => {
  const containerName = req.params.name;
  if (!containerName || containerName.includes('/') || containerName.includes('\\')) {
    return res.status(400).json({ error: 'Nome de contentor inválido' });
  }
  const exists = await validateContainerName(containerName);
  if (!exists) {
    return res.status(404).json({ error: 'Contentor não encontrado' });
  }
  if (!isContainerAllowed(containerName)) {
    return res.status(403).json({ error: 'Contentor não autorizado para leitura de logs. Adicione a DOCKER_ALLOWED_CONTAINERS.' });
  }
  try {
    const container = docker.getContainer(containerName);
    const rawLogs = await container.logs({
      stdout: true,
      stderr: true,
      tail: 45,
      timestamps: true,
    });

    let formatted = '';
    if (Buffer.isBuffer(rawLogs)) {
      let i = 0;
      while (i < rawLogs.length) {
        if (
          rawLogs.length - i >= 8 &&
          (rawLogs[i] === 1 || rawLogs[i] === 2) &&
          rawLogs[i + 1] === 0 &&
          rawLogs[i + 2] === 0 &&
          rawLogs[i + 3] === 0
        ) {
          const size = rawLogs.readUInt32BE(i + 4);
          i += 8;
          formatted += rawLogs.toString('utf8', i, Math.min(rawLogs.length, i + size));
          i += size;
        } else {
          formatted += rawLogs.toString('utf8', i);
          break;
        }
      }
    } else {
      formatted = String(rawLogs);
    }

    return res.json({ success: true, name: containerName, logs: formatted.trim() });
  } catch (err) {
    return res.status(500).json({ error: `Erro ao obter logs de ${containerName}: ${err.message}` });
  }
});

// Proxy de imagens do Jellyfin com cache de 24 horas
app.get('/api/jellyfin/image/:itemId', async (req, res) => {
  const { itemId } = req.params;
  const imageType = req.query.type || 'Backdrop';
  const width = req.query.width || '400';
  const jellyfinUrl = process.env.JELLYFIN_URL;
  const apiKey = process.env.JELLYFIN_API_KEY;

  if (!jellyfinUrl || !apiKey) {
    return res.status(503).json({ error: 'Jellyfin não configurado no servidor' });
  }

  const authHeader = `MediaBrowser Client="Dashboard", Device="Server", DeviceId="1", Version="1.0.0", Token="${apiKey}"`;

  try {
    const tryFetch = async (type) => {
      const subPath = type === 'Backdrop' ? 'Backdrop/0' : type;
      const url = `${jellyfinUrl.replace(/\/$/, '')}/Items/${itemId}/Images/${subPath}?maxWidth=${width}&quality=80`;
      return fetch(url, { headers: { Authorization: authHeader } });
    };

    let upstreamRes = await tryFetch(imageType);

    // Se Backdrop ou Thumb falhar, tentar o poster Primary como fallback
    if (!upstreamRes.ok && imageType !== 'Primary') {
      upstreamRes = await tryFetch('Primary');
    }

    if (!upstreamRes.ok) {
      return res.status(upstreamRes.status).end();
    }

    res.set('Content-Type', upstreamRes.headers.get('content-type') || 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=86400');
    const buffer = Buffer.from(await upstreamRes.arrayBuffer());
    return res.send(buffer);
  } catch (err) {
    return res.status(500).send('Erro ao obter imagem');
  }
});

// Limpeza Inteligente de Imagens Docker Não Utilizadas (Safe Prune)
app.post('/api/system/clean-docker', rateLimitAction, async (req, res) => {
  if (!docker) {
    return res.status(503).json({ error: 'Docker não disponível' });
  }
  try {
    const result = await docker.pruneImages({ filters: { dangling: true } });
    // dockerode pruneImages não retorna bytes recuperados diretamente, usar df para comparar
    cachedDockerDf = null;
    lastDockerDfFetch = 0;
    const df = await docker.df();
    let reclaimedText = 'Espaço recuperado';
    if (df.Images && df.Images.length > 0) {
      const reclaimable = df.Images.filter(i => !i.Containers || i.Containers === 0)
        .reduce((sum, i) => sum + (i.Size || 0), 0);
      if (reclaimable > 0) {
        reclaimedText = `~${Number((reclaimable / 1024 ** 3).toFixed(2))} GB recuperáveis`;
      }
    }
    return res.json({
      success: true,
      message: `Limpeza de imagens concluída com sucesso! ${reclaimedText}.`,
      details: result.ImagesDeleted?.map(i => i.Deleted || i.Untagged).join(', ') || 'Nenhuma imagem removida',
    });
  } catch (e) {
    return res.status(500).json({ error: `Erro ao limpar Docker: ${e.message}` });
  }
});

// Listar notificações de estado de contentores (mais recentes primeiro)
app.get('/api/notifications', (req, res) => {
  const list = [...notifications].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  res.json(list);
});

// Marcar uma notificação como lida
app.post('/api/notifications/:id/read', (req, res) => {
  const notification = notifications.find((n) => n.id === req.params.id);
  if (!notification) {
    return res.status(404).json({ error: 'Notificação não encontrada' });
  }
  notification.read = true;
  notification.readAt = new Date().toISOString();
  return res.json({ success: true, notification });
});

// Marcar todas as notificações como lidas
app.post('/api/notifications/read-all', (req, res) => {
  const now = new Date().toISOString();
  let marked = 0;
  for (const notification of notifications) {
    if (!notification.read) {
      notification.read = true;
      notification.readAt = now;
      marked++;
    }
  }
  return res.json({ success: true, markedRead: marked });
});

// Servir a aplicação Web construída (Frontend React Native / Expo)
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api/')) {
      return res.sendFile(path.join(distPath, 'index.html'));
    }
    next();
  });
}

function startServer() {
  app.listen(port, '0.0.0.0', () => {
    console.log(`\n=======================================================`);
    console.log(`🚀 HomeServer API ativa em: http://0.0.0.0:${port}`);
    console.log(`📡 Acede pelo teu iPhone usando o IP local do servidor:`);
    console.log(`   ex: http://<IP_DO_PORTATIL>:${port}/api/overview`);
    console.log(`🐳 Docker socket: ${dockerSocket}`);
    console.log(`=======================================================\n`);
  });
  return app;
}

// Auto-start when run directly, but not when imported (e.g., for tests)
// Handle Windows/Git Bash where process.argv[1] may be undefined
// import.meta.url uses file:/// (3 slashes) on Windows, normalize both
const argv1 = process.argv[1];
const importUrl = import.meta.url;
const expectedUrl = argv1 ? `file:///${argv1.replace(/\\/g, '/')}` : '';
const isMainModule = argv1 && importUrl === expectedUrl;
if (isMainModule) {
  startServer();
}

export { app, startServer, validateContainerName, isContainerAllowed, createCpuTracker, createNetworkTracker };
