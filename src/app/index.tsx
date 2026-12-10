import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing, rounded, components, layout } from '@/theme';
import { DashboardData, ActiveTab, ContainerFilter, ContainerStatus } from '@/types/dashboard';
import { OverviewTab } from '@/components/tabs/OverviewTab';
import { MediaTab } from '@/components/tabs/MediaTab';
import { AdGuardTab } from '@/components/tabs/AdGuardTab';
import { HomeAssistantTab } from '@/components/tabs/HomeAssistantTab';
import { ContainersTab } from '@/components/tabs/ContainersTab';
import { NotificationsTab } from '@/components/tabs/NotificationsTab';
import { ContainerModal } from '@/components/modals/ContainerModal';
import { ConfigModal } from '@/components/modals/ConfigModal';
import { ConnectionPill } from '@/components/ui/ConnectionPill';
import { Badge } from '@/components/ui/Badge';
import { secureStorage } from '@/utils/secureStorage';

// ============================================================================
// Configuração de URLs (via env) — API Key NÃO vem de variável de ambiente
// ============================================================================

const getDefaultServerUrl = () => {
  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    window.location &&
    window.location.origin &&
    window.location.origin.startsWith('http')
  ) {
    if (window.location.port === '8081') {
      return process.env.EXPO_PUBLIC_API_URL || '';
    }
    return window.location.origin;
  }
  return process.env.EXPO_PUBLIC_API_URL || '';
};

const DEFAULT_SERVER_URL = getDefaultServerUrl();
const TAILSCALE_URL = process.env.EXPO_PUBLIC_TAILSCALE_URL || '';
const LOCAL_WIFI_URL = process.env.EXPO_PUBLIC_LOCAL_WIFI_URL || '';

// ============================================================================
// Componente Principal
// ============================================================================

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const [apiUrl, setApiUrl] = useState<string>(DEFAULT_SERVER_URL);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);

  // Estados de Abas e Filtros
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [containerFilter, setContainerFilter] = useState<ContainerFilter>('all');
  const [containerSearch, setContainerSearch] = useState<string>('');
  const [showConfigModal, setShowConfigModal] = useState<boolean>(false);
  const [inputUrl, setInputUrl] = useState<string>(DEFAULT_SERVER_URL);
  const [inputApiKey, setInputApiKey] = useState<string>('');
  const [showAllTemps, setShowAllTemps] = useState<boolean>(false);

  // Carregar credenciais do armazenamento seguro na inicialização
  useEffect(() => {
    let mounted = true;

    const loadStoredCredentials = async () => {
      try {
        const [storedApiKey, storedApiUrl] = await Promise.all([
          secureStorage.getApiKey(),
          secureStorage.getApiUrl(),
        ]);

        if (mounted) {
          if (storedApiKey) {
            setInputApiKey(storedApiKey);
          }
          if (storedApiUrl) {
            const cleanUrl = storedApiUrl.replace(/\/$/, '');
            setApiUrl(cleanUrl);
            setInputUrl(cleanUrl);
          }
        }
      } catch (error) {
        const msg = 'Falha ao ler credenciais guardadas. Verifica o armazenamento seguro.';
        if (mounted) setStorageError(msg);
        console.error('Erro ao carregar credenciais do armazenamento seguro:', error);
      }
    };

    loadStoredCredentials();

    return () => {
      mounted = false;
    };
  }, []);

  // Estados de Ações Interativas
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // Modal de Detalhes e Logs do Contentor Docker
  const [selectedContainer, setSelectedContainer] = useState<ContainerStatus | null>(null);
  const [containerLogs, setContainerLogs] = useState<string | null>(null);
  const [logsLoading, setLogsLoading] = useState<boolean>(false);
  const [restartingContainer, setRestartingContainer] = useState<boolean>(false);
  const [pruningDocker, setPruningDocker] = useState<boolean>(false);

  // Carregar dados gerais
  const fetchData = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) setRefreshing(true);
      setErrorMessage(null);

      try {
        const cleanUrl = apiUrl.replace(/\/$/, '');
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);

        const headers: Record<string, string> = { Accept: 'application/json' };
        if (inputApiKey) {
          headers['X-API-Key'] = inputApiKey;
        }

        const response = await fetch(`${cleanUrl}/api/overview`, {
          signal: controller.signal,
          headers,
        });
        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: Servidor respondeu com erro.`);
        }

        const json: DashboardData = await response.json();
        setData(json);
        setLastUpdated(new Date());
      } catch (err: any) {
        console.warn('Erro ao ligar ao servidor:', err.message);
        setErrorMessage(
          err.name === 'AbortError'
            ? 'Tempo limite excedido ao contactar o servidor.'
            : 'Sem ligação ao servidor. Verifica o IP ou a ligação Tailscale.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, inputApiKey]
  );

  const isInitialFetch = useRef(true);

  useEffect(() => {
    if (isInitialFetch.current) {
      isInitialFetch.current = false;
      fetchData();
    }
    const interval = setInterval(() => {
      fetchData();
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Temporizador para fechar o toast de ação
  useEffect(() => {
    if (actionToast) {
      const timer = setTimeout(() => setActionToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [actionToast]);

  // ============================================================================
  // Handlers de Ações Interativas
  // ============================================================================

  const getAuthHeaders = (contentType = true) => {
    const headers: Record<string, string> = {};
    if (contentType) headers['Content-Type'] = 'application/json';
    if (inputApiKey) headers['X-API-Key'] = inputApiKey;
    return headers;
  };

  const handleAdguardProtection = async (enabled: boolean, durationMs?: number) => {
    setActionLoading(true);
    const durationText = durationMs ? ` por ${durationMs / 60000} min` : '';
    setActionToast(enabled ? 'A reativar proteção AdGuard...' : `A pausar proteção${durationText}...`);

    try {
      const cleanUrl = apiUrl.replace(/\/$/, '');
      const res = await fetch(`${cleanUrl}/api/adguard/protection`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ enabled, duration: durationMs }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Falha ao comunicar com o AdGuard');

      setActionToast(enabled ? 'Proteção AdGuard ATIVA.' : `AdGuard PAUSADO${durationText}.`);
      fetchData(false);
    } catch (err: any) {
      setActionToast(`Erro AdGuard: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleHAEntity = async (entityId: string, name: string) => {
    setActionToast(`A alternar estado de ${name}...`);
    try {
      const cleanUrl = apiUrl.replace(/\/$/, '');
      const res = await fetch(`${cleanUrl}/api/homeassistant/toggle`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ entity_id: entityId }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Falha no Home Assistant');

      setActionToast(`${name} alternado com sucesso.`);
      fetchData(false);
    } catch (err: any) {
      setActionToast(`Erro HA: ${err.message}`);
    }
  };

  const handleFetchContainerLogs = async (containerName: string) => {
    setLogsLoading(true);
    try {
      const cleanUrl = apiUrl.replace(/\/$/, '');
      const res = await fetch(`${cleanUrl}/api/docker/logs/${encodeURIComponent(containerName)}`, {
        headers: getAuthHeaders(false),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Falha ao ler logs');
      setContainerLogs(json.logs || 'Sem mensagens de log recentes.');
    } catch (err: any) {
      setContainerLogs(`Erro ao carregar logs: ${err.message}`);
    } finally {
      setLogsLoading(false);
    }
  };

  const handleRestartContainer = async (containerName: string) => {
    setRestartingContainer(true);
    setActionToast(`A reiniciar ${containerName}...`);
    try {
      const cleanUrl = apiUrl.replace(/\/$/, '');
      const res = await fetch(`${cleanUrl}/api/docker/restart/${encodeURIComponent(containerName)}`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Falha ao reiniciar');

      setActionToast(`Contentor ${containerName} reiniciado com sucesso!`);
      fetchData(false);
      handleFetchContainerLogs(containerName);
    } catch (err: any) {
      setActionToast(`Erro ao reiniciar: ${err.message}`);
    } finally {
      setRestartingContainer(false);
    }
  };

  const handleCleanDocker = async () => {
    setPruningDocker(true);
    setActionToast('A executar limpeza de imagens Docker antigas...');
    try {
      const cleanUrl = apiUrl.replace(/\/$/, '');
      const res = await fetch(`${cleanUrl}/api/system/clean-docker`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Falha ao limpar');
      setActionToast(json.message || 'Limpeza de imagens concluída com sucesso!');
      fetchData(false);
    } catch (err: any) {
      setActionToast(`Erro ao limpar Docker: ${err.message}`);
    } finally {
      setPruningDocker(false);
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      const cleanUrl = apiUrl.replace(/\/$/, '');
      const res = await fetch(`${cleanUrl}/api/notifications/${encodeURIComponent(id)}/read`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Falha ao marcar notificação como lida');

      setActionToast('Notificação marcada como lida.');
      fetchData(false);
    } catch (err: any) {
      setActionToast(`Erro: ${err.message}`);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      const cleanUrl = apiUrl.replace(/\/$/, '');
      const res = await fetch(`${cleanUrl}/api/notifications/read-all`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Falha ao marcar notificações como lidas');

      setActionToast(`${json.markedRead ?? 0} notificação(ões) marcada(s) como lida(s).`);
      fetchData(false);
    } catch (err: any) {
      setActionToast(`Erro: ${err.message}`);
    }
  };

  const openContainerDetails = (container: ContainerStatus) => {
    setSelectedContainer(container);
    setContainerLogs(null);
    handleFetchContainerLogs(container.name);
  };

  // Filtro de contentores
  const filteredContainers = useMemo(() => {
    if (!data?.containers) return [];
    let list = data.containers;

    if (containerFilter === 'online') {
      list = list.filter((c) => c.status === 'online');
    } else if (containerFilter === 'stopped') {
      list = list.filter((c) => c.status !== 'online');
    }

    if (containerSearch.trim()) {
      const q = containerSearch.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.image?.toLowerCase().includes(q) ||
          c.ports?.toLowerCase().includes(q)
      );
    }

    return list;
  }, [data?.containers, containerFilter, containerSearch]);

  const onSaveConfig = async () => {
    let clean = inputUrl.trim();
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      clean = `http://${clean}`;
    }
    const trimmedApiKey = inputApiKey.trim();

    // Guardar no armazenamento seguro — falha deve ser comunicada ao utilizador
    try {
      await Promise.all([
        secureStorage.setApiUrl(clean),
        secureStorage.setApiKey(trimmedApiKey),
      ]);
      setStorageError(null);
    } catch (error) {
      const msg = 'Falha ao gravar credenciais no armazenamento seguro. Verifica permissões.';
      setStorageError(msg);
      console.error('Erro ao guardar credenciais no armazenamento seguro:', error);
      return; // Não atualiza estado se a gravação falhou
    }

    setApiUrl(clean);
    setInputApiKey(trimmedApiKey);
    setShowConfigModal(false);
    setLoading(true);
  };

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, spacing.lg) }]}>
      <StatusBar style="dark" />

      {/* Toast Flutuante de Feedback de Ação */}
      {actionToast && (
        <View style={styles.toastContainer} pointerEvents="none">
          <View style={[
            components.toast,
            { backgroundColor: colors.surface, borderColor: colors.border }
          ]}>
            <View style={[components.connectionDotOnline, { backgroundColor: colors.primary }]} />
            <Text style={[typography.bodyMd, { color: colors.textPrimary, flex: 1 }]} numberOfLines={2}>
              {actionToast}
            </Text>
          </View>
        </View>
      )}

      {/* Header do Dashboard */}
      <View style={[styles.headerContainer, isTablet && styles.headerContainerTablet]}>
        <View style={styles.headerWrapper}>
          <View style={styles.headerTitleRow}>
            <View style={{ flex: 1, marginRight: spacing.md }}>
              <Text style={styles.serverTitle} numberOfLines={1}>{data?.hostname || 'Servidor Debian'}</Text>
              <Text style={styles.serverSubtitle} numberOfLines={1}>
                {data?.cpu?.model || 'Desconhecido'} · Uptime: {data?.uptimeText || '--'}
              </Text>
            </View>

            <ConnectionPill
              url={apiUrl}
              isConnected={!!data && !errorMessage}
              onPress={() => {
                setInputUrl(apiUrl);
                setInputApiKey(inputApiKey);
                setShowConfigModal(true);
              }}
            />
          </View>

          {errorMessage && (
            <TouchableOpacity style={styles.errorBanner} onPress={() => setShowConfigModal(true)} activeOpacity={0.8}>
              <View style={styles.errorDot} />
              <Text style={styles.errorText} numberOfLines={2}>{errorMessage}</Text>
              <Text style={styles.errorActionText}>Configurar</Text>
            </TouchableOpacity>
          )}

          {storageError && (
            <TouchableOpacity style={styles.errorBanner} onPress={() => setShowConfigModal(true)} activeOpacity={0.8}>
              <View style={styles.errorDot} />
              <Text style={styles.errorText} numberOfLines={2}>{storageError}</Text>
              <Text style={styles.errorActionText}>Tentar Novamente</Text>
            </TouchableOpacity>
          )}

          {/* Barra de Navegação de Abas - using design token tabBar */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[
              components.tabBar,
              isTablet && { width: '100%' }
            ]}
            style={{ flexGrow: 0 }}
          >
            {([
              { id: 'overview', label: 'Geral' },
              { id: 'media', label: `Media (${data?.media?.transmission?.activeTorrents ?? 0})` },
              { id: 'adguard', label: 'AdGuard' },
              { id: 'homeassistant', label: 'Home Assistant' },
              { id: 'containers', label: `Docker (${data?.containers.length || 0})` },
              {
                id: 'notifications',
                label: `Notificações (${data?.notificationsUnreadCount ?? 0})`,
              },
            ] as const).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  style={[
                    components.tabItem,
                    active && components.tabItemActive,
                  ]}
                  onPress={() => setActiveTab(tab.id)}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    components.tabText,
                    active && components.tabTextActive,
                  ]} numberOfLines={1}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>

      {/* Conteúdo Principal */}
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isTablet && styles.scrollContentTablet,
          { paddingBottom: insets.bottom + spacing.xl },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchData(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.scrollWrapper}>
          {loading && !data ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>A obter métricas do servidor...</Text>
            </View>
          ) : data ? (
            <>
              {activeTab === 'overview' && (
                <OverviewTab
                  data={data}
                  apiUrl={apiUrl}
                  activeTab={activeTab}
                  setActiveTab={setActiveTab}
                  containerFilter={containerFilter}
                  lastUpdated={lastUpdated}
                  errorMessage={errorMessage}
                  onCleanDocker={handleCleanDocker}
                  onAdguardProtection={handleAdguardProtection}
                  onToggleHAEntity={handleToggleHAEntity}
                  actionLoading={actionLoading}
                  pruningDocker={pruningDocker}
                  showAllTemps={showAllTemps}
                  setShowAllTemps={setShowAllTemps}
                />
              )}
              {activeTab === 'media' && <MediaTab data={data} apiUrl={apiUrl} activeTab={activeTab} setActiveTab={setActiveTab} />}
              {activeTab === 'adguard' && <AdGuardTab data={data} onAdguardProtection={handleAdguardProtection} actionLoading={actionLoading} />}
              {activeTab === 'homeassistant' && <HomeAssistantTab data={data} activeTab={activeTab} setActiveTab={setActiveTab} onToggleHAEntity={handleToggleHAEntity} />}
              {activeTab === 'containers' && <ContainersTab data={data} containerFilter={containerFilter} setContainerFilter={setContainerFilter} containerSearch={containerSearch} setContainerSearch={setContainerSearch} filteredContainers={filteredContainers} onOpenContainerDetails={openContainerDetails} />}
              {activeTab === 'notifications' && (
                <NotificationsTab
                  data={data}
                  onMarkRead={handleMarkNotificationRead}
                  onMarkAllRead={handleMarkAllNotificationsRead}
                />
              )}
            </>
          ) : null}
        </View>
      </ScrollView>

      {/* Container Modal */}
      <ContainerModal
        visible={selectedContainer !== null}
        container={selectedContainer}
        onClose={() => setSelectedContainer(null)}
        onRestart={handleRestartContainer}
        onRefreshLogs={handleFetchContainerLogs}
        logs={containerLogs}
        logsLoading={logsLoading}
        restartingContainer={restartingContainer}
      />

      {/* Config Modal */}
      <ConfigModal
        visible={showConfigModal}
        onClose={() => setShowConfigModal(false)}
        inputUrl={inputUrl}
        setInputUrl={setInputUrl}
        inputApiKey={inputApiKey}
        setInputApiKey={setInputApiKey}
        localWifiUrl={LOCAL_WIFI_URL}
        tailscaleUrl={TAILSCALE_URL}
        onSave={onSaveConfig}
      />
    </View>
  );
}

// ============================================================================
// Estilos Globais (apenas layout/structure - cores vindas do theme)
// ============================================================================

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },

  headerContainer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.canvas },
  headerContainerTablet: { paddingHorizontal: spacing.xl },
  headerWrapper: { maxWidth: layout.maxContentWidth, width: '100%', alignSelf: 'center' },
  headerTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  serverTitle: { ...typography.displayLg, color: colors.textPrimary },
  serverSubtitle: { ...typography.bodySm, color: colors.textSecondary, marginTop: spacing.xxs },

  errorBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.errorSoft, borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.3)', borderRadius: rounded.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginBottom: spacing.md },
  errorDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.error, marginRight: spacing.sm },
  errorText: { flex: 1, ...typography.bodySm, color: colors.errorText },
  errorActionText: { ...typography.buttonSm, color: colors.error },

  scrollContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  scrollContentTablet: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl },
  scrollWrapper: { maxWidth: layout.maxContentWidth, width: '100%', alignSelf: 'center' },

  loadingBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxl },
  loadingText: { marginTop: spacing.md, ...typography.bodySm, color: colors.textSecondary },

  toastContainer: {
    position: 'absolute',
    top: spacing.xl,
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 9999,
    alignItems: 'center',
  },
});