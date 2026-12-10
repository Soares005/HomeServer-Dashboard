import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import http, { AddressInfo } from 'node:http';

// Docker mock partilhado: a instância interna do server.js usa as mesmas funções mock
const mockListContainers = vi.fn();
vi.mock('dockerode', () => {
  class MockDockerClass {
    listContainers = mockListContainers;
    getContainer = vi.fn();
    pruneImages = vi.fn();
    df = vi.fn();
  }
  return { default: MockDockerClass };
}, { virtual: true });

vi.mock('node:fs', () => {
  const readFileSync = vi.fn(() => '');
  const readdirSync = vi.fn(() => []);
  const statfsSync = vi.fn(() => ({ blocks: 0, bsize: 0, bavail: 0 }));
  const existsSync = vi.fn(() => true);
  return {
    default: { readFileSync, readdirSync, statfsSync, existsSync, constants: { R_OK: 4 } },
    readFileSync,
    readdirSync,
    statfsSync,
    existsSync,
    constants: { R_OK: 4 },
    __mocks: { mockReadFileSync: readFileSync, mockReaddirSync: readdirSync, mockExistsSync: existsSync },
  };
}, { virtual: true });

vi.mock('node:os', () => {
  const cpus = vi.fn(() => [{ times: { user: 0, nice: 0, sys: 0, idle: 100, irq: 0, softirq: 0, steal: 0 } }]);
  const totalmem = vi.fn(() => 4 * 1024 ** 3);
  const freemem = vi.fn(() => 2 * 1024 ** 3);
  const uptime = vi.fn(() => 3600);
  const hostname = vi.fn(() => 'test-host');
  return { default: { cpus, totalmem, freemem, uptime, hostname }, cpus, totalmem, freemem, uptime, hostname };
}, { virtual: true });

vi.mock('node:path', () => ({
  default: {
    join: vi.fn((...args: string[]) => args.join('/')),
    dirname: vi.fn((p: string) => p.split('/').slice(0, -1).join('/') || '/'),
    basename: vi.fn((p: string) => p.split('/').pop() || ''),
    resolve: vi.fn((...args: string[]) => args.join('/')),
  },
  join: vi.fn((...args: string[]) => args.join('/')),
  dirname: vi.fn((p: string) => p.split('/').slice(0, -1).join('/') || '/'),
  basename: vi.fn((p: string) => p.split('/').pop() || ''),
  resolve: vi.fn((...args: string[]) => args.join('/')),
}), { virtual: true });

let server: http.Server;
let port: number;

const API_KEY = 'a'.repeat(64); // 64 hex chars = válido

async function makeRequest(path: string, method = 'GET', body?: any, apiKey = API_KEY) {
  return new Promise<{ statusCode: number; body: any }>((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: {
          'X-API-Key': apiKey,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ statusCode: res.statusCode!, body: data ? JSON.parse(data) : null });
          } catch {
            resolve({ statusCode: res.statusCode!, body: data });
          }
        });
      },
    );
    req.on('error', reject);
    req.setTimeout(5000, () => req.destroy(new Error('tempo limite da requisição de teste')));
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

const get = (path: string, apiKey = API_KEY) => makeRequest(path, 'GET', undefined, apiKey);
const post = (path: string, body?: any, apiKey = API_KEY) => makeRequest(path, 'POST', body, apiKey);

const containerRunning = [
  {
    Names: ['/web'],
    Id: 'abc123',
    State: 'running',
    Status: 'Up 5 minutes',
    Image: 'nginx:latest',
    Ports: [],
  },
];
const containerStopped = [
  {
    Names: ['/web'],
    Id: 'abc123',
    State: 'exited',
    Status: 'Exited (0) 2 minutes ago',
    Image: 'nginx:latest',
    Ports: [],
  },
];

beforeEach(async () => {
  vi.resetModules();
  process.env.API_KEY = API_KEY;
  process.env.ALLOWED_ORIGINS = 'http://localhost:3100';
  process.env.DOCKER_ALLOWED_CONTAINERS = '';
  mockListContainers.mockReset();

  const { app } = await import('../server.js');
  server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = (server.address() as AddressInfo).port;
});

afterEach(async () => {
  await new Promise<void>((resolve) => server.close(resolve));
  delete process.env.API_KEY;
  delete process.env.ALLOWED_ORIGINS;
  delete process.env.DOCKER_ALLOWED_CONTAINERS;
});

describe('Notificações de estado de contentores (API)', () => {
  it('não cria notificações na primeira amostra (semente sem spam)', async () => {
    mockListContainers.mockResolvedValue(containerRunning);
    await get('/api/overview'); // garante a primeira amostra (semente)
    const res = await get('/api/notifications');

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('cria notificação quando o contentor para, identificando o container e o novo estado', async () => {
    mockListContainers.mockResolvedValue(containerRunning);
    await get('/api/overview');

    mockListContainers.mockResolvedValue(containerStopped);
    await get('/api/overview');

    const res = await get('/api/notifications');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveLength(1);

    const n = res.body[0];
    expect(n.id).toBeDefined();
    expect(n.container).toBe('web');
    expect(n.previousStatus).toBe('online');
    expect(n.status).toBe('offline');
    expect(n.read).toBe(false);
    expect(n.createdAt).toBeDefined();
    expect(n.title).toContain('web');
    expect(n.message).toContain('web');
    expect(n.message).toContain('não está em execução');
  });

  it('cria notificação de recuperação quando o contentor volta online', async () => {
    mockListContainers.mockResolvedValue(containerStopped);
    await get('/api/overview');

    mockListContainers.mockResolvedValue(containerRunning);
    await get('/api/overview');

    const res = await get('/api/notifications');
    expect(res.body).toHaveLength(1);
    expect(res.body[0].container).toBe('web');
    expect(res.body[0].previousStatus).toBe('offline');
    expect(res.body[0].status).toBe('online');
    expect(res.body[0].title).toContain('Online');
  });

  it('contentor que desaparece da lista gera notificação de indisponível', async () => {
    mockListContainers.mockResolvedValue(containerRunning);
    await get('/api/overview');

    mockListContainers.mockResolvedValue([]);
    await get('/api/overview');

    const res = await get('/api/notifications');
    expect(res.body).toHaveLength(1);
    expect(res.body[0].container).toBe('web');
    expect(res.body[0].status).toBe('offline');
    expect(res.body[0].previousStatus).toBe('online');
  });

  it('/api/overview devolve notificações e contagem de não lidas', async () => {
    mockListContainers.mockResolvedValue(containerRunning);
    await get('/api/overview');
    mockListContainers.mockResolvedValue(containerStopped);
    await get('/api/overview');

    const res = await get('/api/overview');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.notifications)).toBe(true);
    expect(res.body.notifications).toHaveLength(1);
    expect(res.body.notificationsUnreadCount).toBe(1);
    expect(res.body.notifications[0].container).toBe('web');
  });

  it('marca uma notificação como lida via POST /api/notifications/:id/read', async () => {
    mockListContainers.mockResolvedValue(containerRunning);
    await get('/api/overview');
    mockListContainers.mockResolvedValue(containerStopped);
    await get('/api/overview');

    const list = (await get('/api/notifications')).body;
    const id = list[0].id;

    const res = await post(`/api/notifications/${id}/read`);
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.notification.read).toBe(true);
    expect(res.body.notification.readAt).toBeDefined();

    const updated = (await get('/api/notifications')).body;
    expect(updated[0].read).toBe(true);
    const overview = (await get('/api/overview')).body;
    expect(overview.notificationsUnreadCount).toBe(0);
  });

  it('devolve 404 para id de notificação inexistente', async () => {
    const res = await post('/api/notifications/nao-existe/read');
    expect(res.statusCode).toBe(404);
    expect(res.body.error).toBe('Notificação não encontrada');
  });

  it('marca todas as notificações como lidas via POST /api/notifications/read-all', async () => {
    mockListContainers.mockResolvedValue(containerRunning);
    await get('/api/overview');
    mockListContainers.mockResolvedValue(containerStopped);
    await get('/api/overview');
    // segunda mudança para garantir duas notificações
    mockListContainers.mockResolvedValue(containerRunning);
    await get('/api/overview');

    const before = (await get('/api/notifications')).body;
    expect(before).toHaveLength(2);
    expect(before.filter((n: any) => !n.read)).toHaveLength(2);

    const res = await post('/api/notifications/read-all');
    expect(res.statusCode).toBe(200);
    expect(res.body.markedRead).toBe(2);

    const after = (await get('/api/notifications')).body;
    expect(after.every((n: any) => n.read)).toBe(true);
  });

  it('rejeita pedidos sem API key (falha fechada)', async () => {
    mockListContainers.mockResolvedValue(containerRunning);
    await get('/api/overview');
    mockListContainers.mockResolvedValue(containerStopped);
    await get('/api/overview');

    const res = await get('/api/notifications', '');
    expect(res.statusCode).toBe(401);
  });
});
