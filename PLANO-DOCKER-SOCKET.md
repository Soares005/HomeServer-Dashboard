# Plano de remediação — Segurança do Docker socket

## Objetivo
Eliminar o acesso direto de escrita ao socket Docker a partir do container da aplicação (`dashboard-api`), reduzindo a superfície de ataque. O acesso ao Docker deve passar por um proxy com endpoints restritos, e a API não deve estar exposta diretamente na rede do host.

## Problema (estado atual)
- `docker-compose.yml`: volume `/var/run/docker.sock:/var/run/docker.sock` montado com leitura+escrita no serviço `dashboard-api`
- `docker-compose.yml`: `network_mode: host`, expondo a API em `0.0.0.0:3100`
- `server.js`: inicializa `dockerode` com `socketPath` direto ao socket do host
- Não há proxy de socket, nem TLS, nem reverse proxy à frente da API

Conforme documentado no próprio README, acesso total ao socket Docker equivale a root no host. Qualquer comprometimento da API (chave vazada, exploração de endpoint) dá controlo completo do servidor.

## Risco
- Qualquer fuga da `API_KEY` ou vulnerabilidade na API = controlo total do host
- `network_mode: host` expõe a API em todas as interfaces do servidor

## Ficheiros envolvidos (nenhum será alterado nesta fase)
- `docker-compose.yml` — adicionar serviço `docker-socket-proxy`; ajustar `dashboard-api`
- `server.js` — adaptar inicialização do `dockerode` para aceitar socket HTTP ou Unix
- `.env.example` — documentar nova variável `DOCKER_SOCKET`
- `README.md` — reescrever secção de segurança do socket e instruções de deploy
- `DOCUMENTACAO_PROJETO.md` — atualizar referências ao socket, se existirem

## Passos de execução

### 1. Preparação e validação prévia
- Confirmar endpoints Docker usados pelo `server.js`: `listContainers`, `getContainer` + `restart`, `getContainer` + `logs`, `pruneImages`, `df`
- Confirmar disponibilidade da imagem `tecnativa/docker-socket-proxy` no registry utilizado
- Não alterar qualquer ficheiro nesta fase

### 2. Adicionar serviço `docker-socket-proxy` ao `docker-compose.yml`
Novo serviço na rede interna do Compose (não exposto ao host):

```yaml
services:
  docker-socket-proxy:
    image: tecnativa/docker-socket-proxy:latest
    container_name: docker-socket-proxy
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
    environment:
      - CONTAINERS=1
      - CONTAINERS_START=1
      - CONTAINERS_STOP=1
      - LOGS=1
      - DF=1
      - IMAGES=1
      - PRUNE=1
      - NETWORKS=0
      - VOLUMES=0
    read_only: true
    cap_drop: [ALL]
    restart: unless-stopped
    networks:
      - dashboard-interno
```

Justificação: o socket é montado **somente leitura** (`:ro`). O proxy é o único processo com acesso ao socket e expeõe uma API HTTP na porta `2375` dentro da rede do Compose.

### 3. Ajustar serviço `dashboard-api`
- Remover `network_mode: host`
- Remover o volume `- /var/run/docker.sock:/var/run/docker.sock`
- Adicionar variável de ambiente: `DOCKER_SOCKET=http://docker-socket-proxy:2375`
- Adicionar `depends_on: [docker-socket-proxy]`
- Adicionar à rede interna `dashboard-interno`

### 4. Adaptar `server.js` para aceitar socket HTTP ou Unix
- Ler `DOCKER_SOCKET` do ambiente
- Se começar com `http://` ou `https://`, extrair `host` e `port` e criar o cliente com `new Docker({ host, port })`
- Caso contrário, manter comportamento atual com `socketPath`
- Acrescentar timeout de conexão e tratamento de erro claro quando o proxy não estiver disponível (ex: 503 com mensagem descritiva, sem expor stack interna)
- Não hardcodear URLs nem credenciais no código

### 5. Atualizar `.env.example`
- Manter `DOCKER_SOCKET=/var/run/docker.sock` como referência para desenvolvimento local
- Adicionar exemplo com o proxy: `DOCKER_SOCKET=http://docker-socket-proxy:2375`
- Documentar que em produção com Compose o valor deve apontar para o serviço do proxy
- Não adicionar valores reais de segredos

### 6. Camada de rede e exposição (reverse proxy + firewall)
Colocar a API atrás de um reverse proxy com TLS (Nginx, Traefik ou Caddy) que:
- Termine HTTPS
- Encaminhe apenas para `dashboard-api:3100` na rede interna
- Não exponha a porta `3100` diretamente à Internet

Firewall no host:
- Permitir tráfego apenas de IPs da rede local e da VPN Tailscale para a porta exposta pelo reverse proxy
- Bloquear acesso direto à porta `3100` de origens não confiáveis

### 7. Documentação (`README.md` e `DOCUMENTACAO_PROJETO.md`)
Reescrever a secção "Docker Socket Security" para refletir o novo modelo:
- Socket montado `:ro` apenas no `docker-socket-proxy`
- `dashboard-api` não monta o socket; comunica via HTTP com o proxy na rede interna
- `network_mode: host` removido; acesso controlado por reverse proxy + firewall
- Passos para levantar a stack: `docker compose up -d`
- Lista de endpoints Docker autorizados pelo proxy
- Procedimento de rotação da `API_KEY`

### 8. Testes e validação
Subir a stack localmente com `docker compose up -d` e verificar:
1. `GET /api/overview` lista containers e não falha por falta de socket
2. `POST /api/docker/restart/:name` funciona apenas para nomes na `DOCKER_ALLOWED_CONTAINERS`; retorna 403 para outros
3. `GET /api/docker/logs/:name` retorna logs para allowlist; 403 caso contrário
4. `POST /api/system/clean-docker` funciona (prune)
5. Requisições sem `X-API-Key` retornam 401 em todos os endpoints acima
6. O container `dashboard-api` não tem montagem do socket: confirmar com `docker inspect` ausência de `/var/run/docker.sock` nos `Mounts`
7. O `docker-socket-proxy` responde na rede interna, mas a porta `2375` não está exposta ao host

### 9. Plano de rollback
Se algo falhar na produção:
- Reverter `docker-compose.yml` para a versão anterior (montagem read-write do socket, `network_mode: host`)
- Reverter `server.js` para usar `socketPath` diretamente
- Isso restaura o funcionamento imediato, embora recupere o risco de segurança original

## Critérios de sucesso
- [ ] O container `dashboard-api` não tem montagem de `/var/run/docker.sock`
- [ ] O único monte do socket é `:ro` no serviço do proxy
- [ ] Todas as operações Docker da app continuam a funcionar através do proxy
- [ ] A API não é acessível diretamente na porta `3100` de origens não confiáveis
- [ ] `npm test`, `tsc --noEmit` e `npm run lint` continuam a passar

## Estado
Implementado no ramo `fix/docker-socket-security`.

**Decisão adotada — Opção A:** proxy baseado em HAProxy (`docker-proxy/haproxy.cfg`, imagem `haproxy:alpine`) em vez de `tecnativa/docker-socket-proxy`. Regras explícitas e auditáveis: bloqueio cirurgico de `archive`/`export`/`top`/`attach`, POST restrito a `/containers/{id}/restart` e `/images/prune` (sem POST global), DELETE apenas em `/images/{id}`, GET apenas em `/containers/*`, `/images/json`, `/system/df`, `/system/version`; socket montado `:ro`, `read_only: true`, `cap_drop: [ALL]`, apenas na rede `docker-interno`.

Ficheiros alterados: `docker-compose.yml`, `.env.example`, `README.md`; novo `docker-proxy/haproxy.cfg`.

Critérios de sucesso (ver secção do plano): `dashboard-api` sem montagem direta do socket; unico monte `:ro` no `docker-proxy`; operacoes Docker da app funcionam via proxy; API nao exposta na porta 3100 ao host; `npm test`, `tsc --noEmit` e `npm run lint` verdes (salvo os erros pre-existentes de componentes UI soltos reportados na auditoria ponytail).
