# HomeServer Dashboard

A comprehensive dashboard for monitoring and managing a home server running Debian, built with Expo (React Native) and Node.js/Express backend.

## Architecture

### Frontend (Expo / React Native)
- **Framework**: Expo SDK 57 with React 19
- **Routing**: Expo Router (file-based)
- **UI**: Custom design system with theme tokens (colors, typography, spacing)
- **Charts**: Custom SVG charts (SparkLine, DonutChart) via react-native-svg
- **State Management**: React hooks (useState, useEffect, useCallback, useMemo)
- **Secure Storage**: expo-secure-store (native) / sessionStorage (web)
  - ⚠️ Web sessionStorage offers lower XSS protection. Prefer native app or reverse proxy with HttpOnly cookies in production.

### Backend (Node.js / Express)
- **Runtime**: Node.js with ES Modules
- **Framework**: Express 5
- **Docker Integration**: dockerode (no shell exec)
- **Authentication**: API Key with timing-safe comparison (fail closed)
- **Rate Limiting**: In-memory, per-IP, per-endpoint (2s window)
- **CORS**: Strict origin validation via ALLOWED_ORIGINS (fail closed)
- **Input Validation**: Strict validation on all mutating endpoints
- **Docker Allowlist**: Explicit container allowlist via DOCKER_ALLOWED_CONTAINERS

### Integrations
| Service | Purpose | Auth Method |
|---------|---------|-------------|
| AdGuard Home | DNS filtering stats & control | Basic Auth |
| Home Assistant | Entity states & toggles | Long-Lived Token |
| Jellyfin | Media server stats | API Key |
| Transmission | Torrent client stats & control | Basic Auth |
| Jellyseerr | Media requests stats | API Key |
| Speedtest Tracker | Network speed history | API Key (optional) |

## Quick Start

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- Debian/Ubuntu server (for backend)
- Expo CLI (`npm install -g expo-cli`)

### 1. Clone and Install
```bash
git clone <repo-url>
cd Projetos
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env with your configuration
```

Required variables:
- `API_KEY` - Generate with: `openssl rand -hex 32` (minimum 32 chars, **server refuses to start without it**)
- `ALLOWED_ORIGINS` - Lista de origens do frontend separadas por vírgula. Cada origem deve incluir esquema, domínio/IP e porta, sem caminho (e.g., `http://localhost:<frontend-port>,https://dashboard.example.com`). Vazia = nenhuma origem de browser permitida.
- `DOCKER_ALLOWED_CONTAINERS` - Comma-separated container names allowed for restart/logs (e.g., `portainer,jellyfin,transmission`)
- `DOCKER_SOCKET` - Path to Docker socket (default: `/var/run/docker.sock`)

Optional (for integrations):
- `ADGUARD_URL`, `ADGUARD_USER`, `ADGUARD_PASS`
- `HASS_URL`, `HASS_TOKEN`
- `JELLYFIN_URL`, `JELLYFIN_API_KEY`
- `TRANSMISSION_URL`, `TRANSMISSION_USER`, `TRANSMISSION_PASS`
- `JELLYSEERR_URL`, `JELLYSEERR_API_KEY`
- `SPEEDTEST_URL`

### 3. Development
```bash
# Terminal 1: Start backend
node server.js

# Terminal 2: Start frontend
npm run start
# or for web:
npm run web
```

### 4. Production Build
```bash
# Build frontend for web
npm run build:web

# Build Docker image
docker compose build

# Start services
docker compose up -d
```

## Environment Configuration

### Backend (.env)
| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: 3100) |
| `DOCKER_SOCKET` | No | Docker socket path (default: /var/run/docker.sock) |
| `API_KEY` | **Yes** | Secret key for API authentication (min 32 chars, server exits if missing) |
| `ALLOWED_ORIGINS` | **Yes** | Comma-separated list of allowed frontend CORS origins (scheme, domain/IP and port, no path). Empty = no browser origins allowed. |
| `DOCKER_ALLOWED_CONTAINERS` | **Yes** | Comma-separated container names allowed for restart/logs. Empty = no containers allowed. |
| `INTERNET_PING_URL` | No | URL for internet connectivity check |
| `GATEWAY_URL` | No | Local gateway URL for LAN check |

### Integration Variables
| Variable | Service | Description |
|----------|---------|-------------|
| `ADGUARD_URL` | AdGuard Home | Base URL (e.g., http://localhost:8080) |
| `ADGUARD_USER` | AdGuard Home | Username |
| `ADGUARD_PASS` | AdGuard Home | Password |
| `HASS_URL` | Home Assistant | Base URL (e.g., http://localhost:8123) |
| `HASS_TOKEN` | Home Assistant | Long-Lived Access Token |
| `JELLYFIN_URL` | Jellyfin | Base URL (e.g., http://localhost:8096) |
| `JELLYFIN_API_KEY` | Jellyfin | API Key |
| `TRANSMISSION_URL` | Transmission | RPC URL (e.g., http://localhost:9091/transmission/rpc) |
| `TRANSMISSION_USER` | Transmission | Username |
| `TRANSMISSION_PASS` | Transmission | Password |
| `JELLYSEERR_URL` | Jellyseerr | Base URL (e.g., http://localhost:5055) |
| `JELLYSEERR_API_KEY` | Jellyseerr | API Key |
| `SPEEDTEST_URL` | Speedtest Tracker | Base URL (e.g., http://localhost:8765) |

### Frontend (EXPO_PUBLIC_*)
These are embedded in the web build and available via `process.env` in the app.
**API Key is NOT embedded** — user enters it in the app, stored via secureStorage.
| Variable | Description |
|----------|-------------|
| `EXPO_PUBLIC_API_URL` | Default API URL for local WiFi |
| `EXPO_PUBLIC_TAILSCALE_URL` | API URL via Tailscale |
| `EXPO_PUBLIC_LOCAL_WIFI_URL` | Local WiFi API URL |

## Deployment

### Docker Compose (Recommended)
```yaml
# docker-compose.yml
services:
  dashboard-api:
    build: .
    container_name: dashboard-api
    restart: unless-stopped
    network_mode: host
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
      - /proc:/host/proc:ro
      - /sys:/host/sys:ro
      - /:/host/root:ro
    env_file:
      - .env
```

Run:
```bash
docker compose up -d
```

### Manual Deployment
1. Build the frontend: `npm run build:web`
2. Copy `dist/` and `server.js` to server
3. Install production dependencies: `npm ci --production`
4. Create systemd service or use PM2:
```ini
# /etc/systemd/system/homeserver-dashboard.service
[Unit]
Description=HomeServer Dashboard API
After=network.target docker.service
Requires=docker.service

[Service]
Type=simple
WorkingDirectory=/opt/homeserver-dashboard
ExecStart=/usr/bin/node server.js
Restart=on-failure
RestartSec=5
EnvironmentFile=/opt/homeserver-dashboard/.env
User=root
Group=root

[Install]
WantedBy=multi-user.target
```

### Reverse Proxy (Nginx)

For HTTPS and domain access, place the API behind a reverse proxy. A complete example is provided in `nginx/dashboard.conf` — copy it to your server (e.g. `/etc/nginx/sites-available/dashboard` or `/etc/nginx/conf.d/dashboard.conf`), adjust `server_name`, TLS certificate paths and `proxy_pass`, then run `nginx -t && systemctl reload nginx`.

Key points from the example:
- HTTP (80) redirects to HTTPS (443).
- `location /` proxies to the API (`http://localhost:3100` if Nginx runs on the host, or `http://dashboard-api:3100` if Nginx runs in the same Docker Compose network).
- Passes `X-Real-IP`, `X-Forwarded-For` and `X-Forwarded-Proto` so the API sees the real client address.
- Do **not** expose port `3100` directly to the internet; only expose `80`/`443` through Nginx.

## Docker Socket Security

**⚠️ IMPORTANT**: The backend requires access to the Docker socket (`/var/run/docker.sock`) to:
- List containers and their stats
- Read container logs
- Restart containers
- Prune unused images

### Risks
- **Full Docker API access** = **root access on host**
- Any compromise of the dashboard API = full host control
- Container escape vulnerabilities could be exploited
- `network_mode: host` expõe a API em todas as interfaces (0.0.0.0:3100)

### Mitigations
1. **Run on trusted networks only** - Use Tailscale/VPN, never expose directly to internet
2. **Use a Docker socket proxy** - Consider [docker-socket-proxy](https://github.com/Tecnativa/docker-socket-proxy) to limit accessible endpoints
3. **Strong API_KEY** - Generate with `openssl rand -hex 32` (mandatory, min 32 chars)
4. **Strict CORS (fail closed)** - `ALLOWED_ORIGINS` empty = no browser origins allowed
5. **Docker Allowlist** - `DOCKER_ALLOWED_CONTAINERS` explicit list for restart/logs
6. **Rate limiting** - Enabled by default on all mutating endpoints (2s window)
7. **Read-only mounts** - `/proc`, `/sys`, `/host/root` are mounted read-only
8. **Firewall / Tailscale ACL** - Restrict to trusted IPs only

### Alternative: Docker Socket Proxy
```yaml
# docker-compose.yml with socket proxy
services:
  docker-proxy:
    image: tecnativa/docker-socket-proxy
    container_name: docker-proxy
    environment:
      CONTAINERS: 1
      CONTAINERS_CREATE: 0
      CONTAINERS_DELETE: 0
      IMAGES: 1
      IMAGES_DELETE: 1  # for prune
      NETWORKS: 0
      VOLUMES: 0
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
    network_mode: host

  dashboard-api:
    # ... existing config
    environment:
      - DOCKER_SOCKET=http://localhost:2375  # proxy port
    depends_on:
      - docker-proxy
```

## Security Features

### Authentication (Fail Closed)
- All `/api/*` routes require `X-API-Key` header
- Timing-safe comparison prevents timing attacks (length check + `crypto.timingSafeEqual`)
- **No query string auth** — key accepted only via `X-API-Key` header
- **No dev bypass** — server refuses to start if `API_KEY` missing or <32 chars
- `/api/health` is public for load balancer checks

### Rate Limiting
- 1 request per 2 seconds per IP per action endpoint
- Applied to: AdGuard toggle, HA toggle, Docker restart, Docker prune, Docker logs

### Input Validation
| Endpoint | Validation |
|----------|------------|
| `/api/adguard/protection` | `enabled`: boolean, `duration`: positive integer ≤ 24h (ms) |
| `/api/homeassistant/toggle` | `entity_id`: required string in `domain.entity` format |
| `/api/docker/restart/:name` | Container name validated + **must be in DOCKER_ALLOWED_CONTAINERS** |
| `/api/docker/logs/:name` | Container name validated + **must be in DOCKER_ALLOWED_CONTAINERS** |
| `/api/system/clean-docker` | No body required |

### CORS (Fail Closed)
- Strict origin validation via `ALLOWED_ORIGINS`
- **Empty list = no browser origins allowed** (fail closed)
- No `Access-Control-Allow-Credentials` (stateless API, no cookies)
- Requests without `Origin` header (curl, native apps) work with valid `X-API-Key`

### Secure Storage (Frontend)
- **Native (iOS/Android)**: expo-secure-store (Keychain/Keystore, `WHEN_UNLOCKED_THIS_DEVICE_ONLY`)
- **Web**: sessionStorage (cleared on tab close) — ⚠️ lower XSS protection
- API key never persisted to localStorage, never in URL, never in Expo public vars
- Storage errors are surfaced to UI (not silently ignored)

## Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Type check
npx tsc --noEmit

# Lint
npm run lint
```

## Project Structure

```
Projetos/
├── server.js              # Backend entry point
├── docker-compose.yml     # Docker deployment
├── .env.example           # Environment template
├── package.json
├── tsconfig.json
├── src/
│   ├── app/
│   │   └── index.tsx      # Main dashboard screen
│   ├── components/
│   │   ├── charts/        # SparkLine, DonutChart
│   │   ├── modals/        # ContainerModal, ConfigModal
│   │   ├── tabs/          # OverviewTab, MediaTab, AdGuardTab, HomeAssistantTab, ContainersTab
│   │   └── ui/            # Badge, ConnectionPill, MetricCard, ResourceCard
│   ├── theme/
│   │   ├── colors.ts      # Color tokens
│   │   └── tokens.ts      # Spacing, typography, rounded, layout
│   ├── types/
│   │   └── dashboard.ts   # TypeScript interfaces
│   └── utils/
│       └── secureStorage.ts # Secure storage abstraction
├── __tests__/
│   ├── charts.test.tsx    # Chart logic tests
│   ├── metrics.test.ts    # CPU/Network tracker tests
│   └── security.test.ts   # Security validation tests
└── dist/                  # Web build output (gitignored)
```

## Design System

The app uses a centralized design system in `src/theme/`:
- **Colors**: Semantic tokens (primary, success, error, surface, text)
- **Typography**: Font sizes, weights, font families
- **Spacing**: Consistent spacing scale (xs, sm, md, lg, xl, xxl)
- **Rounded**: Border radius scale
- **Components**: Pre-styled component variants
- **Layout**: Max content width, breakpoints

All components consume these tokens - no hardcoded values.

## API Endpoints

### System
- `GET /api/health` - Health check (public)
- `GET /api/overview` - Full dashboard data
- `GET /api/system/host-info` - Host information
- `POST /api/system/clean-docker` - Prune unused Docker images

### Docker
- `GET /api/docker/logs/:name` - Container logs
- `POST /api/docker/restart/:name` - Restart container

### AdGuard Home
- `GET /api/adguard/stats` - Statistics
- `POST /api/adguard/protection` - Toggle protection `{ enabled: boolean, duration?: number }`

### Home Assistant
- `GET /api/homeassistant/states` - Entity states
- `POST /api/homeassistant/toggle` - Toggle entity `{ entity_id: string }`

### Media
- `GET /api/media/jellyfin` - Jellyfin stats
- `GET /api/media/transmission` - Transmission stats
- `GET /api/media/jellyseerr` - Jellyseerr stats
- `GET /api/media/speedtest` - Speedtest Tracker stats

## Troubleshooting

### Backend won't start
- Check `.env` exists and has `API_KEY`
- Verify Docker socket permissions: `ls -la /var/run/docker.sock`
- Check port 3100 is free: `netstat -tlnp | grep 3100`

### Frontend can't connect
- Verify `EXPO_PUBLIC_API_URL` matches backend
- Check CORS: backend `ALLOWED_ORIGINS` includes frontend URL
- For web: check browser console for CORS errors

### Docker stats not showing
- Verify `DOCKER_SOCKET` path is correct
- Check container has access to socket: `docker run --rm -v /var/run/docker.sock:/var/run/docker.sock alpine ls -la /var/run/docker.sock`

### Temperature sensors duplicated
- Fixed in backend: sensors now include chip+source in deduplication key

## License

MIT License - See LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and lint: `npm test && npm run lint`
5. Submit a PR