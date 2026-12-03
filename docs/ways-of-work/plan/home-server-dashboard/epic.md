# PRD do Epic: Dashboard de Gestão do Servidor Pessoal

## 1. Nome do Epic

**Dashboard de Gestão do Servidor Pessoal**

## 2. Objetivo

### Problema

O proprietário mantém serviços pessoais num portátil/mini-PC que funciona como servidor doméstico, incluindo vários contentores Docker e serviços de rede, multimédia e domótica. Para perceber o estado do servidor ou investigar uma falha, precisa atualmente de consultar ferramentas e interfaces diferentes, ou recorrer a acesso por terminal. Esta fragmentação torna mais difícil detetar problemas de recursos, armazenamento, temperatura e disponibilidade antes de afetarem os serviços. Operações frequentes, como consultar logs ou reiniciar um contentor, também exigem passos desnecessários.

### Solução

Disponibilizar uma dashboard privada e adaptada a tablet que reúna, num único local, a saúde do servidor, o estado dos serviços e contentores, métricas relevantes e logs. A aplicação deverá permitir executar ações administrativas selecionadas — por exemplo, reiniciar um contentor ou libertar espaço Docker — com indicação clara do impacto e do resultado. A dashboard complementa as ferramentas originais dos serviços; não pretende substituí-las.

### Impacto esperado

- Reduzir o tempo necessário para identificar a causa de indisponibilidade ou degradação.
- Detetar atempadamente riscos de armazenamento, temperatura e utilização de recursos.
- Reduzir a dependência de SSH e de várias consolas para tarefas correntes.
- Melhorar a confiança do proprietário na disponibilidade e no comportamento do servidor.

## 3. Personas

### Proprietário e administrador do servidor

Pessoa que configura e mantém um servidor doméstico de uso pessoal, executa serviços self-hosted em contentores e acede à dashboard sobretudo através de um tablet. Tem conhecimentos suficientes para administrar os serviços, mas prefere uma visão consolidada e ações rápidas a consultar repetidamente terminais e painéis separados. A utilização é pessoal; não se pressupõem clientes, organizações ou administração multiutilizador.

## 4. Jornadas de alto nível

1. **Verificar o estado geral:** o proprietário abre a dashboard no tablet e consulta num ecrã o estado do host, recursos, armazenamento, temperatura e disponibilidade dos serviços.
2. **Investigar um problema:** ao detetar um serviço parado ou degradado, abre os detalhes do contentor, consulta o estado e os logs recentes e identifica o próximo passo.
3. **Executar uma ação de recuperação:** inicia uma ação suportada, como reiniciar um contentor; recebe feedback de execução e confirma se o estado foi atualizado.
4. **Prevenir falta de espaço ou sobreaquecimento:** revê alertas e métricas, compreende a gravidade e, quando apropriado, executa uma ação segura de manutenção.
5. **Acompanhar serviços pessoais:** consulta informação relevante de integrações multimédia, domótica, DNS e conectividade sem perder a visão do estado global do servidor.
6. **Aceder remotamente em segurança:** usa a dashboard através de uma rede privada autorizada, como a VPN já usada para aceder ao servidor, sem expor diretamente a API à Internet pública.

## 5. Requisitos de negócio

### Requisitos funcionais

- **Visão geral do host:** apresentar métricas relevantes de CPU, memória, armazenamento, rede e temperatura, com unidades e estados compreensíveis.
- **Estado dos serviços:** mostrar serviços e contentores configurados, distinguindo estados operacionais, parados e com falha, e disponibilizar detalhes úteis como portas e estado atual.
- **Inspeção de logs:** permitir consultar logs recentes de um contentor selecionado, com conteúdo legível e indicação quando os dados não estão disponíveis.
- **Gestão controlada de contentores:** disponibilizar ações administrativas explicitamente suportadas, incluindo reinício, e apresentar feedback claro de sucesso ou erro.
- **Alertas de saúde:** destacar situações que exijam atenção, como armazenamento elevado ou temperatura crítica, apresentando o motivo e a gravidade.
- **Manutenção Docker:** quando a operação estiver configurada, permitir uma limpeza de recursos não utilizados sem interromper contentores em execução, explicar a ação antes da execução e comunicar o resultado.
- **Integrações selecionadas:** consolidar informação necessária dos serviços pessoais configurados, incluindo, quando aplicável, AdGuard Home, Home Assistant, Speedtest Tracker, Transmission, Jellyfin e Jellyseerr.
- **Informação multimédia:** apresentar o estado relevante de atividade multimédia e conteúdo recente quando a integração correspondente estiver disponível.
- **Atualização e falhas de comunicação:** indicar quando os dados foram atualizados e diferenciar indisponibilidade da API/serviço de um estado normal ou vazio.
- **Experiência em tablet:** organizar a informação e os controlos para leitura à distância e interação tátil, mantendo a utilização funcional em ecrãs mais pequenos.
- **Ações explícitas:** ações que alterem o servidor devem ser distinguíveis de operações de consulta; operações de impacto relevante devem explicar o efeito e pedir confirmação antes de avançar.

### Requisitos não funcionais

- **Segurança:** a dashboard e a API devem ser acessíveis apenas por utilizadores e redes autorizados. Não se deve exigir a exposição de portas administrativas à Internet pública.
- **Proteção de credenciais:** tokens, passwords e segredos de integração não podem ser incluídos na interface, em URLs visíveis, no controlo de versões ou em logs apresentados ao utilizador.
- **Privilégio mínimo:** limitar cada integração e ação ao acesso necessário; o acesso ao socket Docker deve ser tratado como acesso administrativo ao host.
- **Privacidade:** métricas, logs, nomes de serviços e conteúdo multimédia são dados privados do proprietário e não devem ser enviados a terceiros para a dashboard funcionar.
- **Resiliência:** a falha de uma integração não deve impedir a visualização das restantes; mostrar estados parciais e erros sem os apresentar como dados válidos.
- **Desempenho:** o ecrã geral deve carregar rapidamente na rede doméstica e evitar consultas repetitivas que prejudiquem um servidor de recursos limitados.
- **Usabilidade e acessibilidade:** usar contraste, hierarquia visual, texto e estados que não dependam apenas da cor; assegurar alvos táteis adequados para tablet.
- **Compatibilidade:** suportar os dispositivos e formas de acesso usados pelo proprietário, com prioridade para tablet e acesso web na rede privada.
- **Operações seguras:** qualquer ação com efeitos no host deve ser delimitada, ter resultado observável e não ocultar falhas.

## 6. Métricas de sucesso

As metas quantitativas devem ser definidas após recolha de uma linha de base do uso atual.

- **Tempo de diagnóstico:** reduzir o tempo mediano entre detetar um problema e identificar o serviço ou recurso afetado.
- **Resolução sem terminal:** aumentar a percentagem de verificações e ações correntes concluídas sem recorrer a SSH ou a painéis separados.
- **Visibilidade operacional:** proporção de serviços configurados cujo estado e atualização recente são apresentados corretamente.
- **Deteção preventiva:** alertas de armazenamento e temperatura apresentados antes de uma indisponibilidade associada a esses limites.
- **Fiabilidade das ações:** proporção de ações administrativas que reportam corretamente o resultado, sem sucesso falso nem erro silencioso.
- **Utilização:** frequência de utilização da dashboard e das jornadas principais pelo proprietário, avaliada qualitativamente ou por telemetria local opcional.
- **Impacto no host:** consumo de recursos e frequência de consultas da dashboard não degradam de forma percetível os serviços monitorizados.

## 7. Fora de âmbito

- Transformar o projeto num produto SaaS comercial ou numa plataforma multi-tenant.
- Criar gestão de utilizadores, faturação, planos ou provisionamento de servidores para terceiros.
- Substituir interfaces oficiais como Portainer, Home Assistant, Jellyfin ou AdGuard Home.
- Administrar servidores arbitrários ou fornecer uma solução genérica de gestão de frotas.
- Expor o servidor ou a API diretamente à Internet pública como requisito de acesso remoto.
- Implementar acesso shell/terminal interativo na aplicação.
- Executar operações destrutivas ou alterações em contentores sem ação explícita do proprietário.
- Prometer monitorização contínua fora de operação da aplicação ou um sistema independente de notificações, salvo decisão futura.

## 8. Valor de negócio

**Alto para o proprietário; baixo como oportunidade comercial generalista.** O valor principal é operacional e pessoal: reduzir o esforço de manutenção, tornar problemas mais visíveis e permitir uma resposta mais rápida num servidor que agrega vários serviços importantes para o utilizador. A natureza específica da configuração não diminui o valor para o utilizador principal, mas não justifica assumir requisitos de produto para múltiplos clientes.

## Pressupostos e decisões a validar

- A dashboard é uma ferramenta privada para um único proprietário/administrador.
- O servidor e os serviços existentes são configurados pelo proprietário; não se exige descoberta ou configuração automática de qualquer servidor.
- O acesso remoto, quando necessário, ocorre por uma rede privada já autorizada, como Tailscale.
- Limites de alertas, frequência de atualização e metas numéricas serão afinados com base no hardware e no uso reais do servidor.
