---
title: HomeServer Dashboard — Resumo do Projeto
date: 2026-10-29
version: 1.0
audience: Equipa de Engenharia, Arquitetos e Stakeholders
---

# HomeServer Dashboard — Resumo do Projeto

> Documentação de referência gerada a partir do código e configuração existentes. Não inclui valores de credenciais, tokens ou endereços privados. As decisões e requisitos em `docs/ways-of-work/plan/home-server-dashboard/epic.md` são planeamento; este documento descreve o comportamento observado no código.

## 1. Resumo Executivo

O HomeServer Dashboard é uma aplicação multiplataforma para consultar e gerir um servidor doméstico. O frontend usa Expo Router, React Native e TypeScript, e comunica com uma API Node.js/Express implementada em `server.js`. A API agrega métricas do anfitrião, estado de contentores Docker e dados de serviços integrados, apresentando-os em separadores de visão geral, multimédia, AdGuard, Home Assistant e contentores. Além da consulta, a interface permite algumas ações operacionais, como alternar entidades do Home Assistant, controlar proteção do AdGuard, consultar logs, reiniciar contentores e limpar imagens Docker não utilizadas.

## 2. Visão da Arquitetura

![Arquitetura de alto nível](diagrams/high-level-architecture.drawio.png)

O cliente recolhe dados em `GET /api/overview`. O servidor Express combina informações do sistema anfitrião e de serviços externos configurados, e devolve um único objeto JSON. O frontend também invoca endpoints de ação específicos. O projeto disponibiliza uma aplicação Expo para web e plataformas móveis; quando existe uma exportação em `dist/`, o próprio servidor Express também publica os ficheiros estáticos.

Integrações observadas no servidor:

- **Anfitrião Linux:** métricas lidas de `/proc`, `/sys` e da montagem de raiz do anfitrião.
- **Docker Engine:** estado, logs, reinício de contentores e estatísticas de armazenamento através de `dockerode` e do socket Docker.
- **Serviços domésticos:** AdGuard Home, Home Assistant, Transmission, Jellyfin, Jellyseerr e Speedtest Tracker, configurados por variáveis de ambiente.
- **Disponibilidade de serviços:** verificações HTTP concorrentes para os destinos definidos em `defaultServices`.

## 3. Pipeline de Dados

![Pipeline de processamento](diagrams/processing-pipeline.drawio.png)

1. `DashboardScreen` em `src/app/index.tsx` solicita `GET /api/overview` ao servidor configurado na interface.
2. O cliente define um timeout de seis segundos e volta a atualizar os dados a cada dez segundos; a atualização manual também está disponível.
3. Express lê CPU, memória, disco, rede e temperaturas e recolhe em paralelo o estado do Docker, conectividade, serviços domésticos e estatísticas multimédia.
4. `computeSystemHealth` transforma métricas de armazenamento e temperatura em alertas e níveis de saúde.
5. A API agrega os resultados em secções tipadas e devolve JSON.
6. Os separadores e cartões da interface mostram as métricas, os estados e as ações disponíveis. Os pedidos de ação são enviados para endpoints específicos, em vez de alterarem diretamente o estado da interface.

No código atual, o armazenamento gera aviso a partir de 80% de utilização ou 18 GB livres, e alerta crítico a partir de 90% ou 10 GB livres. A temperatura máxima detetada gera aviso a partir de 65 °C e alerta crítico a partir de 75 °C.

Quando o servidor não responde, a interface apresenta uma mensagem de ligação e permite editar o endereço base da API. A recolha de dados do sistema depende das interfaces Linux e do acesso ao Docker configurados no ambiente de execução.

## 4. Componentes Principais

![Relações entre componentes](diagrams/component-relationships.drawio.png)

| Componente | Localização | Responsabilidade |
|---|---|---|
| Ecrã principal | `src/app/index.tsx` | Estado do dashboard, atualização periódica, separadores, filtros, diálogos e ações do utilizador. |
| Tipos do dashboard | `src/app/index.tsx` | Contratos TypeScript para métricas, contentores, serviços domésticos, multimédia e saúde do sistema. |
| Layout Expo Router | `src/app/_layout.tsx` | Define o layout de navegação e o estilo da barra de estado. |
| Componentes reutilizáveis | `src/components/` | Componentes visuais partilhados e variantes específicas para web. |
| Tema | `src/constants/theme.ts` | Cores, tipografia e medidas comuns. |
| API e adaptadores | `server.js` | Endpoints HTTP, leitura de métricas e integração com Docker e serviços externos. |
| Configuração de contentores | `Dockerfile`, `docker-compose.yml` | Imagem Node e parâmetros de execução do serviço `dashboard-api`. |

O endpoint de visão geral usa `Promise.all` para consultar várias fontes simultaneamente. As funções `getDockerStatus`, `getAdguardStats`, `getHomeAssistantStats`, `getTransmissionStats`, `getJellyfinStats`, `getJellyseerrStats` e `getSpeedtestStats` mantêm as integrações agrupadas por serviço. Os componentes com sufixo `.web.tsx` em `src/components/` permitem variantes específicas para browser.

## 5. Contratos HTTP e Dados

Os endpoints estão definidos em `server.js`. O middleware configura CORS para pedidos `GET`, `POST` e `OPTIONS`. O objeto de visão geral contém dados recolhidos dinamicamente; valores e disponibilidade variam conforme a configuração e os serviços acessíveis.

| Método e rota | Entrada | Saída / efeito |
|---|---|---|
| `GET /api/overview` | — | JSON com `hostname`, `uptimeText`, `status`, `systemHealth`, `cpu`, `temperatures`, `memory`, `disk`, `network`, `internet`, `speedtest`, `media`, `adguard`, `homeassistant`, `containers`, `services` e totais por estado. |
| `GET /api/health` | — | `{ status, uptime, timestamp }`. |
| `POST /api/adguard/protection` | `{ enabled, duration? }` | Atualiza a proteção AdGuard; devolve `{ success, enabled, duration }` em caso de sucesso. |
| `POST /api/homeassistant/toggle` | `{ entity_id }` | Solicita a alternância da entidade e devolve `{ success, result }`. |
| `POST /api/docker/restart/:name` | Nome do contentor no caminho | Reinicia o contentor e devolve um resultado de sucesso ou erro. |
| `GET /api/docker/logs/:name` | Nome do contentor no caminho | Devolve até 45 linhas de logs em `{ success, name, logs }`. |
| `GET /api/jellyfin/image/:itemId` | `type?`, `width?` | Devolve uma imagem do Jellyfin; tenta uma imagem principal alternativa quando a imagem solicitada falha e define cache HTTP. |
| `POST /api/system/clean-docker` | — | Executa `docker image prune -f`, invalida a cache local das estatísticas Docker e devolve o resultado. |

Os tipos `DashboardData`, `SystemHealth`, `ContainerStatus`, `MediaStatus`, `HomeAssistantStatus` e outros contratos usados pela interface encontram-se no início de `src/app/index.tsx`. O backend usa JavaScript e não publica um esquema OpenAPI.

## 6. Infraestrutura e Execução

![Infraestrutura e execução](diagrams/deployment-infrastructure.drawio.png)

- **Aplicação:** `expo-router/entry` é a entrada declarada em `package.json`. `app.json` configura Expo Router, destinos iOS/Android/web, rotas tipadas e React Compiler.
- **Exportação web:** `npm run build:web` executa `expo export -p web`. O servidor Express serve `dist/` se a pasta existir.
- **API:** `server.js` escuta em todas as interfaces na porta definida por `PORT` (com uma porta padrão no código).
- **Contentorização:** `Dockerfile` parte de `node:20-alpine`, instala Express e Dockerode sem dependências de desenvolvimento e inicia `server.js`.
- **Compose:** `docker-compose.yml` declara o serviço `dashboard-api`, usa rede do anfitrião, monta o socket Docker e expõe diretórios do sistema anfitrião em modo só de leitura.
- **Deploy local:** `deploy.bat` exporta a aplicação web e delega operações de transferência e reinício a scripts auxiliares.
- **CI e testes:** não foi encontrada configuração de workflow CI nem script `test` ou framework de testes no manifesto. O manifesto inclui `lint`, `build:web` e comandos de desenvolvimento.

## 7. Padrões de Extensão

### Adicionar uma métrica ou integração à API

1. Implementa uma função de recolha em `server.js`, seguindo o tratamento de falhas das funções de integração existentes.
2. Liga a recolha ao endpoint `/api/overview` e inclui o resultado no payload.
3. Acrescenta ou atualiza o tipo correspondente em `src/app/index.tsx`.
4. Apresenta os dados no separador adequado e valida a exportação web com `npm run build:web`.
5. Se a integração depender de credenciais ou endereços, usa variáveis de ambiente e documenta apenas os nomes, nunca os valores secretos.

### Adicionar uma ação à interface

1. Define um endpoint HTTP explícito em `server.js`, com validação da entrada e tratamento de erros.
2. Chama esse endpoint a partir do frontend e fornece feedback de carregamento e resultado.
3. Restringe a exposição da API a uma rede confiável ou a uma camada de autenticação antes de disponibilizar ações fora da rede doméstica.

### Alterar configuração de execução

Revê em conjunto `app.json`, `package.json`, `Dockerfile` e `docker-compose.yml`. A API depende de permissões e montagens de anfitrião que não existem num ambiente Expo isolado.

## 8. Regras e Cuidados Operacionais

- Não guardar tokens, passwords, chaves ou strings de ligação em documentação, código-fonte ou ficheiros versionados.
- As ações Docker e as integrações domésticas são sensíveis. O socket Docker dá à API controlo significativo sobre o Docker Engine.
- `server.js` configura CORS com validação estrita de origem via `ALLOWED_ORIGINS` (fail closed) e autenticação obrigatória através do header `X-API-Key`. Não exponhas a API diretamente à Internet; limita o acesso à rede confiável ou coloca-a atrás de uma camada de autenticação apropriada.
- O Compose monta dados do anfitrião em modo só de leitura, mas uma montagem read-only não substitui controlos de rede e de autorização da API.
- Mantém os identificadores de entidades Home Assistant e a configuração de serviços alinhados com os sistemas reais.
- O `server.js` lê a chave de API Jellyfin via variável de ambiente (`JELLYFIN_API_KEY`); não contém valores de contingência hardcoded. Gerir e rotar a credencial fora do repositório, se ainda estiver ativa.
- O documento histórico `DOCUMENTACAO_PROJETO.md` inclui afirmações de implementações e configurações anteriores; confirma-as no código antes de as tratar como comportamento atual.

## 9. Dependências

Versões conforme declaradas em `package.json`:

| Grupo | Dependências principais |
|---|---|
| Runtime e servidor | `expo` `~57.0.24`; `expo-router` `~57.0.22`; `express` `^5.2.1`; `dockerode` `^5.0.1`. |
| UI e plataforma | `react` `19.2.3`; `react-dom` `19.2.3`; `react-native` `0.86.3`; `react-native-web` `~0.21.0`; `@expo/ui` `~57.0.19`. |
| Módulos Expo | `expo-build-properties` `~57.0.22`; `expo-constants` `~57.0.19`; `expo-device` `~57.0.2`; `expo-font` `~57.0.4`; `expo-glass-effect` `~57.0.3`; `expo-image` `~57.0.5`; `expo-linking` `~57.0.10`; `expo-splash-screen` `~57.0.9`; `expo-status-bar` `~57.0.1`; `expo-symbols` `~57.0.3`; `expo-system-ui` `~57.0.4`; `expo-web-browser` `~57.0.3`. |
| React Native | `react-native-gesture-handler` `~2.32.0`; `react-native-reanimated` `4.5.1`; `react-native-safe-area-context` `~5.7.0`; `react-native-screens` `~4.26.0`; `react-native-svg` `15.15.4`; `react-native-worklets` `0.10.1`. |
| Desenvolvimento | `typescript` `~6.0.3`; `@types/react` `~19.2.2`. |

Dependências de execução do frontend e backend partilham o mesmo manifesto; o `Dockerfile` instala apenas Express e Dockerode para a imagem da API.

### Configuração por ambiente

`server.js` lê as variáveis `PORT`, `DOCKER_SOCKET`, `ADGUARD_URL`, `ADGUARD_USER`, `ADGUARD_PASS`, `HASS_URL`, `HASS_TOKEN`, `INTERNET_PING_URL`, `GATEWAY_URL`, `SPEEDTEST_URL`, `TRANSMISSION_URL`, `TRANSMISSION_USER`, `TRANSMISSION_PASS`, `JELLYFIN_URL`, `JELLYFIN_API_KEY`, `JELLYSEERR_URL` e `JELLYSEERR_API_KEY`. Os valores são específicos do ambiente e não são reproduzidos aqui.

## 10. Estrutura do Código

```text
.
├── assets/                 Recursos visuais da aplicação
├── docs/
│   ├── diagrams/           Diagramas editáveis e respetivas exportações
│   └── ways-of-work/       Planeamento do produto existente
├── scripts/                Scripts auxiliares de desenvolvimento
├── src/
│   ├── app/                Rotas e ecrã do dashboard
│   ├── components/         Componentes de UI e variantes web
│   ├── constants/          Tema e constantes visuais
│   └── hooks/              Hooks reutilizáveis
├── Dockerfile              Imagem do serviço API
├── docker-compose.yml      Configuração de execução do serviço
├── package.json            Dependências e comandos npm
├── server.js               API Express e integrações
└── app.json                Configuração Expo
```

### Referências de código verificadas

- `package.json`: dependências, entrada Expo e scripts.
- `app.json`: configuração de plataformas e plugins Expo.
- `src/app/index.tsx`: tipos, periodicidade de consulta, timeout, separadores e ações.
- `src/app/_layout.tsx`: layout raiz Expo Router.
- `src/constants/theme.ts`: tema e dimensões partilhadas.
- `server.js`: métricas, agregação de dados e rotas HTTP.
- `Dockerfile` e `docker-compose.yml`: imagem e execução do serviço.
