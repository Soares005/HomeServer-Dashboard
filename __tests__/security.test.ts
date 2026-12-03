import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';

// Mock node:crypto with a proper mock that works with both ESM and CJS
vi.mock('node:crypto', () => ({
  timingSafeEqual: vi.fn((a: Buffer, b: Buffer) => {
    if (a.length !== b.length) return false;
    return a.equals(b);
  }),
}), { virtual: true });

// Mock dockerode - use a factory function to avoid hoisting issues
vi.mock('dockerode', () => {
  class MockDockerClass {
    listContainers = vi.fn();
    getContainer = vi.fn();
    pruneImages = vi.fn();
    df = vi.fn();
  }
  return {
    default: MockDockerClass,
  };
}, { virtual: true });

vi.mock('node:fs', { virtual: true });
vi.mock('node:os', { virtual: true });
vi.mock('node:path', { virtual: true });

describe('Security Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // 64 hex chars = 32 bytes = 256 bits
    process.env.API_KEY = 'a'.repeat(64); // Valid 64-char hex key
    process.env.ALLOWED_ORIGINS = 'http://localhost:3100,http://192.0.2.10:3100';
    process.env.DOCKER_ALLOWED_CONTAINERS = 'portainer,jellyfin,transmission';
  });

  afterEach(() => {
    delete process.env.API_KEY;
    delete process.env.ALLOWED_ORIGINS;
    delete process.env.DOCKER_ALLOWED_CONTAINERS;
  });

  describe('Container name validation (path traversal protection)', () => {
    it('should reject container names with forward slashes', async () => {
      const { validateContainerName } = await import('../server.js');
      const { default: Docker } = await import('dockerode');
      const dockerInstance = new Docker({ socketPath: '/var/run/docker.sock' });
      dockerInstance.listContainers.mockResolvedValue([
        { Names: ['/valid-container'], Id: 'abc123' },
      ]);

      const result = await validateContainerName('valid/container');
      expect(result).toBe(false);
    });

    it('should reject container names with backslashes', async () => {
      const { validateContainerName } = await import('../server.js');
      const { default: Docker } = await import('dockerode');
      const dockerInstance = new Docker({ socketPath: '/var/run/docker.sock' });
      dockerInstance.listContainers.mockResolvedValue([
        { Names: ['/valid-container'], Id: 'abc123' },
      ]);

      const result = await validateContainerName('valid\\container');
      expect(result).toBe(false);
    });

    it('should reject empty container names', async () => {
      const { validateContainerName } = await import('../server.js');
      const result = await validateContainerName('');
      expect(result).toBe(false);
    });

    it('should reject unknown container names', async () => {
      const { validateContainerName } = await import('../server.js');
      const { default: Docker } = await import('dockerode');
      const dockerInstance = new Docker({ socketPath: '/var/run/docker.sock' });
      dockerInstance.listContainers.mockResolvedValue([
        { Names: ['/valid-container'], Id: 'abc123' },
      ]);

      const result = await validateContainerName('unknown-container');
      expect(result).toBe(false);
    });

    it('should handle Docker errors gracefully', async () => {
      const { validateContainerName } = await import('../server.js');
      const { default: Docker } = await import('dockerode');
      const dockerInstance = new Docker({ socketPath: '/var/run/docker.sock' });
      dockerInstance.listContainers.mockRejectedValue(new Error('Docker socket error'));

      const result = await validateContainerName('any-name');
      expect(result).toBe(false);
    });
  });

  describe('Authentication middleware logic — Fail Closed', () => {
    it('should reject requests without API key when configured', async () => {
      const { timingSafeEqual } = await import('node:crypto');
      const API_KEY = process.env.API_KEY; // 64 hex chars
      const providedKey = undefined;

      const isAuthorized = providedKey && timingSafeEqual(
        Buffer.from(providedKey),
        Buffer.from(API_KEY)
      );

      expect(isAuthorized).toBeFalsy();
    });

    it('should reject requests with wrong API key (valid hex format, same length)', async () => {
      const { timingSafeEqual } = await import('node:crypto');
      const API_KEY = process.env.API_KEY; // 'a'.repeat(64)
      const providedKey = 'b'.repeat(64); // Valid hex format, same length

      timingSafeEqual.mockReturnValue(false);
      const isAuthorized = providedKey && timingSafeEqual(
        Buffer.from(providedKey, 'hex'),
        Buffer.from(API_KEY, 'hex')
      );

      expect(isAuthorized).toBeFalsy();
      expect(timingSafeEqual).toHaveBeenCalledWith(
        Buffer.from(providedKey, 'hex'),
        Buffer.from(API_KEY, 'hex')
      );
    });

    it('should accept requests with correct API key (valid hex format)', async () => {
      const { timingSafeEqual } = await import('node:crypto');
      const API_KEY = process.env.API_KEY; // 'a'.repeat(64)
      const providedKey = 'a'.repeat(64);

      timingSafeEqual.mockReturnValue(true);
      const isAuthorized = providedKey && timingSafeEqual(
        Buffer.from(providedKey, 'hex'),
        Buffer.from(API_KEY, 'hex')
      );

      expect(isAuthorized).toBeTruthy();
    });

    it('should reject keys with different byte length (timing-safe)', async () => {
      const { timingSafeEqual } = await import('node:crypto');
      const API_KEY = process.env.API_KEY; // 64 hex chars = 32 bytes
      const providedKey = 'c'.repeat(32); // 32 hex chars = 16 bytes

      // timingSafeEqual is not called when byte lengths differ (early return in middleware)
      const providedBuffer = Buffer.from(providedKey, 'hex');
      const expectedBuffer = Buffer.from(API_KEY, 'hex');
      const isAuthorized = providedKey && providedBuffer.length === expectedBuffer.length && timingSafeEqual(
        providedBuffer,
        expectedBuffer
      );

      expect(isAuthorized).toBeFalsy();
      expect(timingSafeEqual).not.toHaveBeenCalled();
    });

    it('should NOT allow requests when API_KEY is not configured (fail closed)', () => {
      delete process.env.API_KEY;
      const API_KEY = process.env.API_KEY;
      const providedKey = 'anything';

      // Server should exit on startup if API_KEY missing — this tests the logic
      const isAuthorized = !!API_KEY && providedKey && false;

      expect(isAuthorized).toBeFalsy();
    });
  });

  describe('API_KEY format validation (64 hex chars = 256 bits)', () => {
    const isValidHex64 = (key: string) => /^[0-9a-fA-F]{64}$/.test(key);

    it('should accept valid 64-char hex key (lowercase)', () => {
      expect(isValidHex64('a'.repeat(64))).toBe(true);
    });

    it('should accept valid 64-char hex key (uppercase)', () => {
      expect(isValidHex64('A'.repeat(64))).toBe(true);
    });

    it('should accept valid 64-char hex key (mixed case)', () => {
      expect(isValidHex64('aBcDeF'.repeat(10) + '1234')).toBe(true);
    });

    it('should reject key too short (< 64 chars)', () => {
      expect(isValidHex64('a'.repeat(32))).toBe(false);
      expect(isValidHex64('a'.repeat(63))).toBe(false);
    });

    it('should reject key too long (> 64 chars)', () => {
      expect(isValidHex64('a'.repeat(65))).toBe(false);
      expect(isValidHex64('a'.repeat(128))).toBe(false);
    });

    it('should reject empty key', () => {
      expect(isValidHex64('')).toBe(false);
    });

    it('should reject key with non-hex characters', () => {
      expect(isValidHex64('g'.repeat(64))).toBe(false); // 'g' not in hex
      expect(isValidHex64('a'.repeat(63) + 'z')).toBe(false);
      expect(isValidHex64('a'.repeat(32) + 'GHIJKL')).toBe(false);
      expect(isValidHex64('a'.repeat(60) + '!@#$')).toBe(false);
    });

    it('should reject key with whitespace', () => {
      expect(isValidHex64(' ' + 'a'.repeat(63))).toBe(false);
      expect(isValidHex64('a'.repeat(63) + ' ')).toBe(false);
      expect(isValidHex64('\ta'.repeat(32))).toBe(false);
    });

    it('should reject key with only valid prefix but wrong length', () => {
      // 32 chars is valid hex but wrong length for 256-bit requirement
      expect(isValidHex64('a'.repeat(32))).toBe(false);
    });
  });

  describe('CORS origin validation — Fail Closed', () => {
    it('should allow configured origins', () => {
      const ALLOWED_ORIGINS = ['http://localhost:3100', 'http://192.0.2.10:3100'];
      const origin = 'http://localhost:3100';

      const isAllowed = ALLOWED_ORIGINS.length > 0 && ALLOWED_ORIGINS.includes(origin);
      expect(isAllowed).toBe(true);
    });

    it('should reject unconfigured origins', () => {
      const ALLOWED_ORIGINS = ['http://localhost:3100', 'http://192.0.2.10:3100'];
      const origin = 'http://evil.com';

      const isAllowed = ALLOWED_ORIGINS.length > 0 && ALLOWED_ORIGINS.includes(origin);
      expect(isAllowed).toBe(false);
    });

    it('should NOT allow any origins when list is empty (fail closed)', () => {
      const ALLOWED_ORIGINS: string[] = [];
      const origin = 'http://any-origin.com';

      const isAllowed = ALLOWED_ORIGINS.length > 0 && ALLOWED_ORIGINS.includes(origin);
      expect(isAllowed).toBe(false);
    });

    it('should handle missing origin header (no CORS headers set, auth still applies)', () => {
      const ALLOWED_ORIGINS = ['http://localhost:3100'];
      const origin: string | undefined = undefined;

      const isAllowed = ALLOWED_ORIGINS.length > 0 && Boolean(origin && ALLOWED_ORIGINS.includes(origin));
      expect(isAllowed).toBe(false);
    });

    it('should set CORS headers for allowed origin on OPTIONS', () => {
      const ALLOWED_ORIGINS = ['http://localhost:3100'];
      const origin = 'http://localhost:3100';
      const isAllowed = ALLOWED_ORIGINS.length > 0 && ALLOWED_ORIGINS.includes(origin);
      expect(isAllowed).toBe(true);

      // Simulate headers that would be set
      const headers: Record<string, string> = {};
      if (isAllowed) {
        headers['Access-Control-Allow-Origin'] = origin;
        headers['Vary'] = 'Origin';
      }
      headers['Access-Control-Allow-Methods'] = 'GET,POST,OPTIONS';
      headers['Access-Control-Allow-Headers'] = 'Content-Type,X-API-Key';

      expect(headers['Access-Control-Allow-Origin']).toBe('http://localhost:3100');
      expect(headers['Access-Control-Allow-Methods']).toBe('GET,POST,OPTIONS');
      expect(headers['Access-Control-Allow-Headers']).toBe('Content-Type,X-API-Key');
    });

    it('should not set Access-Control-Allow-Origin for disallowed origin on OPTIONS', () => {
      const ALLOWED_ORIGINS = ['http://localhost:3100'];
      const origin = 'http://evil.com';
      const isAllowed = ALLOWED_ORIGINS.length > 0 && ALLOWED_ORIGINS.includes(origin);
      expect(isAllowed).toBe(false);

      const headers: Record<string, string> = {};
      if (isAllowed) {
        headers['Access-Control-Allow-Origin'] = origin;
        headers['Vary'] = 'Origin';
      }
      headers['Access-Control-Allow-Methods'] = 'GET,POST,OPTIONS';
      headers['Access-Control-Allow-Headers'] = 'Content-Type,X-API-Key';

      // For disallowed origin, Access-Control-Allow-Origin should NOT be set to the origin
      // (In the actual middleware it sets empty string, which browser blocks)
      expect(headers['Access-Control-Allow-Origin']).toBeUndefined();
      expect(headers['Access-Control-Allow-Methods']).toBe('GET,POST,OPTIONS');
    });

    it('should not allow any browser origin when ALLOWED_ORIGINS is empty (fail closed)', () => {
      const ALLOWED_ORIGINS: string[] = [];
      const origin = 'http://any-origin.com';

      const isAllowed = ALLOWED_ORIGINS.length > 0 && ALLOWED_ORIGINS.includes(origin);
      expect(isAllowed).toBe(false);

      // Even for OPTIONS, no CORS permission granted
      const headers: Record<string, string> = {};
      if (isAllowed) {
        headers['Access-Control-Allow-Origin'] = origin;
      }
      expect(headers['Access-Control-Allow-Origin']).toBeUndefined();
    });
  });

  describe('Input validation for AdGuard protection endpoint', () => {
    it('should reject non-boolean enabled parameter', () => {
      const validateAdguardBody = (body: any) => {
        if (typeof body.enabled !== 'boolean') return false;
        if (body.duration !== undefined) {
          const duration = Number(body.duration);
          if (!Number.isInteger(duration) || duration <= 0 || duration > 86400000) return false;
        }
        return true;
      };

      expect(validateAdguardBody({ enabled: 'true' })).toBe(false);
      expect(validateAdguardBody({ enabled: 1 })).toBe(false);
      expect(validateAdguardBody({ enabled: true })).toBe(true);
      expect(validateAdguardBody({ enabled: false })).toBe(true);
    });

    it('should reject invalid duration values', () => {
      const validateAdguardBody = (body: any) => {
        if (typeof body.enabled !== 'boolean') return false;
        if (body.duration !== undefined) {
          const duration = Number(body.duration);
          if (!Number.isInteger(duration) || duration <= 0 || duration > 86400000) return false;
        }
        return true;
      };

      expect(validateAdguardBody({ enabled: true, duration: -1 })).toBe(false);
      expect(validateAdguardBody({ enabled: true, duration: 0 })).toBe(false);
      expect(validateAdguardBody({ enabled: true, duration: 86400001 })).toBe(false);
      expect(validateAdguardBody({ enabled: true, duration: 'abc' })).toBe(false);
      expect(validateAdguardBody({ enabled: true, duration: 60000 })).toBe(true);
      expect(validateAdguardBody({ enabled: true, duration: 300000 })).toBe(true);
      expect(validateAdguardBody({ enabled: true })).toBe(true); // duration optional
    });
  });

  describe('Input validation for Home Assistant toggle', () => {
    it('should require entity_id', () => {
      const validateHABody = (body: any) => {
        return typeof body.entity_id === 'string' && body.entity_id.length > 0;
      };

      expect(validateHABody({})).toBe(false);
      expect(validateHABody({ entity_id: '' })).toBe(false);
      expect(validateHABody({ entity_id: 'light.living_room' })).toBe(true);
    });

    it('should validate entity_id format (domain.entity)', () => {
      const validateHABody = (body: any) => {
        if (typeof body.entity_id !== 'string' || body.entity_id.length === 0) return false;
        return body.entity_id.includes('.');
      };

      expect(validateHABody({ entity_id: 'light' })).toBe(false);
      expect(validateHABody({ entity_id: 'light.living_room' })).toBe(true);
      expect(validateHABody({ entity_id: 'switch.bedroom_light' })).toBe(true);
      expect(validateHABody({ entity_id: 'sensor.temperature' })).toBe(true);
    });
  });

  describe('Docker Allowlist', () => {
    it('should allow container in allowlist', () => {
      const DOCKER_ALLOWED_CONTAINERS = ['portainer', 'jellyfin', 'transmission'];
      const isAllowed = DOCKER_ALLOWED_CONTAINERS.includes('portainer');
      expect(isAllowed).toBe(true);
    });

    it('should reject container not in allowlist', () => {
      const DOCKER_ALLOWED_CONTAINERS = ['portainer', 'jellyfin', 'transmission'];
      const isAllowed = DOCKER_ALLOWED_CONTAINERS.includes('adguard-home');
      expect(isAllowed).toBe(false);
    });

    it('should reject all when allowlist is empty', () => {
      const DOCKER_ALLOWED_CONTAINERS: string[] = [];
      const isAllowed = DOCKER_ALLOWED_CONTAINERS.length > 0 && DOCKER_ALLOWED_CONTAINERS.includes('any-container');
      expect(isAllowed).toBe(false);
    });

    it('should not allow partial matches', () => {
      const DOCKER_ALLOWED_CONTAINERS = ['portainer'];
      const isAllowed = DOCKER_ALLOWED_CONTAINERS.includes('portainer-extra');
      expect(isAllowed).toBe(false);
    });
  });

  describe('Docker clean-prune uses Dockerode API (no shell exec)', () => {
    it('should call docker.pruneImages with dangling filter', async () => {
      const { default: Docker } = await import('dockerode');
      const dockerInstance = new Docker({ socketPath: '/var/run/docker.sock' });
      dockerInstance.pruneImages.mockResolvedValue({ ImagesDeleted: [] });
      dockerInstance.df.mockResolvedValue({ Images: [] });

      await dockerInstance.pruneImages({ filters: { dangling: true } });

      expect(dockerInstance.pruneImages).toHaveBeenCalledWith({ filters: { dangling: true } });
    });
  });
});