// Vitest setup file - runs before all tests
import { vi } from 'vitest';

// Set required env vars BEFORE any imports
// 64 hex chars = 32 bytes = 256 bits (openssl rand -hex 32)
vi.stubEnv('API_KEY', 'a'.repeat(64));
vi.stubEnv('ALLOWED_ORIGINS', 'http://localhost:3100');
vi.stubEnv('DOCKER_ALLOWED_CONTAINERS', 'test-container');