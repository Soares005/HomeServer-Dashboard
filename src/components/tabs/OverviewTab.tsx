/* eslint-disable react/no-unescaped-entities, react/jsx-no-comment-textnodes */
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { Linking } from 'react-native';
import { colors, typography, spacing, rounded, components, semanticColors, chartColors, layout } from '@/theme';
import { ResourceCard } from '../ui/ResourceCard';
import { MetricCard } from '../ui/MetricCard';
import { SparkLine } from '../charts/SparkLine';
import { Badge } from '../ui/Badge';
import { DashboardData, ActiveTab, ContainerFilter } from '@/types/dashboard';

interface OverviewTabProps {
  data: DashboardData;
  apiUrl: string;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  containerFilter: ContainerFilter;
  lastUpdated: Date | null;
  errorMessage: string | null;
  onCleanDocker: () => void;
  onAdguardProtection: (enabled: boolean, durationMs?: number) => void;
  onToggleHAEntity: (entityId: string, name: string) => void;
  actionLoading: boolean;
  pruningDocker: boolean;
  showAllTemps: boolean;
  setShowAllTemps: (show: boolean) => void;
}

export function OverviewTab({
  data,
  apiUrl,
  activeTab,
  setActiveTab,
  containerFilter,
  lastUpdated,
  errorMessage,
  onCleanDocker,
  onAdguardProtection,
  onToggleHAEntity,
  actionLoading,
  pruningDocker,
  showAllTemps,
  setShowAllTemps,
}: OverviewTabProps) {
  const cpuTemp = data?.cpu.tempC;
  const tempLevel = cpuTemp == null ? 'muted' : cpuTemp >= 75 ? 'critical' : cpuTemp >= 60 ? 'warning' : 'normal';
  const tempConfig = tempLevel === 'critical' ? semanticColors.down : tempLevel === 'warning' ? semanticColors.pending : semanticColors.online;

  const renderSectionHeader = (title: string, action?: React.ReactNode, meta?: string) => (
    <View style={styles.sectionHeaderRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action}
      {meta && <Text style={styles.sectionMeta}>{meta}</Text>}
    </View>
  );

  if (!data) return null;

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* System Alerts */}
      {data.systemHealth?.alerts && data.systemHealth.alerts.length > 0 && (
        <View style={styles.systemAlertsContainer}>
          {data.systemHealth.alerts.map((alert) => {
            const isCritical = alert.level === 'critical';
            const alertConfig = isCritical ? semanticColors.down : semanticColors.pending;

            return (
              <View
                key={alert.id}
                style={[
                  styles.systemAlertCard,
                  { borderColor: alertConfig.dot, backgroundColor: alertConfig.bg },
                ]}
              >
                <View style={styles.systemAlertHeader}>
                  <View style={styles.systemAlertTitleRow}>
                    <Badge
                      variant={isCritical ? 'down' : 'pending'}
                      label={isCritical ? 'CRÍTICO' : 'ATENÇÃO'}
                    />
                    <Text style={[styles.systemAlertTitle, { color: alertConfig.dot }]}>{alert.title}</Text>
                  </View>
                  {alert.metric && <Text style={[styles.systemAlertMetric, { color: alertConfig.dot }]}>{alert.metric}</Text>}
                </View>
                <Text style={styles.systemAlertMessage}>{alert.message}</Text>
                {alert.action === 'prune-docker' && (
                  <View style={styles.systemAlertActionRow}>
                    <TouchableOpacity
                      style={[styles.systemAlertActionBtn, { borderColor: alertConfig.dot }]}
                      onPress={onCleanDocker}
                      disabled={pruningDocker}
                      activeOpacity={0.7}
                    >
                      {pruningDocker ? (
                        <ActivityIndicator size="small" color={alertConfig.dot} />
                      ) : (
                        <Text style={[styles.systemAlertActionBtnText, { color: alertConfig.dot }]}>
                          {alert.actionLabel || 'Libertar Espaço Docker'} ↗
                        </Text>
                      )}
                    </TouchableOpacity>
                    {data.systemHealth?.dockerStorage?.imagesReclaimableGB && (
                      <Text style={styles.systemAlertActionHint}>
                        Liberta ~{data.systemHealth.dockerStorage.imagesReclaimableGB} GB de imagens em cache sem parar contentores ativos.
                      </Text>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* Connectivity */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Conectividade e Latência</Text>
        <Text style={styles.sectionMeta}>
          Atualizado:{' '}
          {lastUpdated
            ? `${lastUpdated.getHours().toString().padStart(2, '0')}:${lastUpdated
                .getMinutes()
                .toString()
                .padStart(2, '0')}:${lastUpdated
                .getSeconds()
                .toString()
                .padStart(2, '0')}`
            : '--'}
        </Text>
      </View>

      <View style={styles.gridTwoCols}>
        <MetricCard
          label="ROUTER LOCAL"
          value={data.internet?.gateway?.latencyMs ?? '--'}
          unit=" ms"
          subInfo="Gateway Residencial"
          badge={
            data.internet?.gateway?.online ? (
              <Badge variant="online" label="LOCAL OK" />
            ) : (
              <Badge variant="pending" label="SEM RESPOSTA" />
            )
          }
        />
        <MetricCard
          label="INTERNET EXTERNA (1.1.1.1)"
          value={data.internet?.latencyMs ?? '--'}
          unit=" ms"
          subInfo="DNS Cloudflare Primário"
          badge={
            data.internet?.online ? (
              <Badge variant="online" label="LIGADO" />
            ) : (
              <Badge variant="down" label="DESCONECTADO" />
            )
          }
        />
      </View>

      {/* Speedtest Tracker */}
      {data.speedtest?.available && (
        <View style={styles.speedtestCard}>
          <View style={styles.speedtestHeader}>
            <View style={{ flex: 1, marginRight: spacing.md }}>
              <Text style={styles.speedtestTitle}>TESTE DE VELOCIDADE (SPEEDTEST TRACKER)</Text>
              <Text style={styles.speedtestServerName} numberOfLines={1}>
                {data.speedtest.serverName || 'Servidor de teste'}
                {data.speedtest.serverHost ? ` · ${data.speedtest.serverHost}` : ''}
              </Text>
            </View>
            {data.speedtest.url && (
              <TouchableOpacity
                style={styles.speedtestLinkBtn}
                onPress={() => data.speedtest?.url && Linking.openURL(data.speedtest.url)}
                activeOpacity={0.7}
              >
                <Text style={styles.speedtestLinkBtnText}>Ver Resultado ↗</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.speedtestMetricsRow}>
            <View style={styles.speedtestMetricBox}>
              <Text style={styles.speedtestMetricLabel}>DOWNLOAD</Text>
              <View style={styles.speedtestValueWithArrow}>
                <Text style={styles.speedtestArrowDown}>↓</Text>
                <Text style={styles.speedtestValueText}>
                  {data.speedtest.downloadMbps}
                  <Text style={styles.speedtestUnitText}> Mbps</Text>
                </Text>
              </View>
            </View>
            <View style={styles.speedtestDivider} />
            <View style={styles.speedtestMetricBox}>
              <Text style={styles.speedtestMetricLabel}>UPLOAD</Text>
              <View style={styles.speedtestValueWithArrow}>
                <Text style={styles.speedtestArrowUp}>↑</Text>
                <Text style={styles.speedtestValueText}>
                  {data.speedtest.uploadMbps}
                  <Text style={styles.speedtestUnitText}> Mbps</Text>
                </Text>
              </View>
            </View>
            <View style={styles.speedtestDivider} />
            <View style={styles.speedtestMetricBox}>
              <Text style={styles.speedtestMetricLabel}>LATÊNCIA</Text>
              <Text style={styles.speedtestValueText}>
                {data.speedtest.pingMs}
                <Text style={styles.speedtestUnitText}> ms</Text>
              </Text>
            </View>
          </View>

          {data.speedtest.createdAt && (
            <View style={styles.speedtestFooter}>
              <Text style={styles.speedtestFooterText}>
                Último teste: {new Date(data.speedtest.createdAt).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' })}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Hardware Resources */}
      renderSectionHeader("Hardware e Sistema");

      <View style={styles.gridCards}>
        <ResourceCard
          name="Processador"
          detail={`${data.cpu.cores || 4} núcleos · ${data.cpu.percent || 0}%`}
          percent={data.cpu.percent || 0}
          trend={data.cpu.trend}
          trendColor="cpu"
          tempC={cpuTemp}
          thermalBadge={data.systemHealth?.thermal?.badge || 'ESTÁVEL'}
          onTempPress={() => setShowAllTemps(!showAllTemps)}
        />

        <ResourceCard
          name="Memória RAM"
          detail={`${data.memory.usedGB.toFixed(1)} GB de ${data.memory.totalGB.toFixed(1)} GB`}
          percent={data.memory.percent || 0}
          trend={data.memory.trend}
          trendColor="ram"
        />

        <ResourceCard
          name="Armazenamento"
          detail={`${data.disk.usedGB.toFixed(0)} GB de ${data.disk.totalGB.toFixed(0)} GB`}
          percent={data.disk.percent || 0}
          trend={data.disk.trend}
          trendColor="storage"
          showProgress
          progressColor={
            (data.disk.percent || 0) > 85 ? 'error' : (data.disk.percent || 0) > 75 ? 'warning' : 'success'
          }
          freeText={`${data.disk.freeGB.toFixed(1)} GB livres (Partição /)`}
          dockerText={
            data.systemHealth?.dockerStorage?.imagesReclaimableGB
              ? `Docker: ${data.systemHealth.dockerStorage.imagesTotalGB} GB (~${data.systemHealth.dockerStorage.imagesReclaimableGB} GB recuperáveis)`
              : undefined
          }
        />

        <ResourceCard
          name="Tráfego de Rede"
          detail={`Velocidade: ${data.network.throughput || '0.0 Mbps'}`}
          percent={data.network.percent || 0}
          trend={data.network.trend}
          trendColor="network"
        />
      </View>

      {/* Temperature Sensors */}
      {data.temperatures && data.temperatures.length > 0 && (
        <View style={styles.cardContainer}>
          <TouchableOpacity style={styles.cardHeaderAction} onPress={() => setShowAllTemps(!showAllTemps)} activeOpacity={0.7}>
            <View style={{ flex: 1, marginRight: spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' }}>
                <Text style={styles.cardSectionTitle}>Sensores Térmicos do Hardware</Text>
                <Badge
                  variant={tempLevel === 'critical' ? 'down' : tempLevel === 'warning' ? 'pending' : 'online'}
                  label={data.systemHealth?.thermal?.badge || 'ESTÁVEL'}
                />
              </View>
              <Text style={styles.cardSectionSub}>
                {data.temperatures.length} sensores detetados · Pico térmico: {data.systemHealth?.thermal?.maxTemp ?? cpuTemp ?? '--'}°C
              </Text>
            </View>
            <Text style={styles.actionToggleText}>{showAllTemps ? 'Recolher' : 'Expandir'}</Text>
          </TouchableOpacity>

          {showAllTemps && (
            <View style={styles.tempSensorsGrid}>
              {data.temperatures.map((sensor, idx) => {
                const sConfig = sensor.temp >= 75 ? semanticColors.down : sensor.temp >= 60 ? semanticColors.pending : semanticColors.online;
                return (
                  <View key={idx} style={styles.sensorItem}>
                    <View style={styles.sensorTextRow}>
                      <Text style={styles.sensorLabel} numberOfLines={1}>{sensor.label}</Text>
                      <Text style={[styles.sensorVal, { color: sConfig.dot }]}>{sensor.temp}°C</Text>
                    </View>
                    <View style={styles.sensorTrack}>
                      <View
                        style={[
                          styles.sensorFill,
                          {
                            width: `${Math.min(100, Math.max(0, (sensor.temp / 90) * 100))}%`,
                            backgroundColor: sConfig.dot,
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}

      {/* Quick Actions - AdGuard & HA */}
      <View style={styles.gridTwoCols}>
        {/* AdGuard Quick Card */}
        <View style={styles.clickableServiceCard}>
          <View style={styles.metricHeader}>
            <Text style={styles.metricLabel}>ADGUARD HOME DNS</Text>
            {data.adguard?.protectionEnabled ? (
              <Badge variant="online" label="PROTEGIDO" />
            ) : (
              <Badge variant="pending" label="PAUSADO" />
            )}
          </View>
          <View style={styles.serviceQuickStats}>
            <View>
              <Text style={styles.quickStatValue}>{data.adguard?.blockedPercent ?? 0}%</Text>
              <Text style={styles.quickStatLabel}>Filtrado</Text>
            </View>
            <View style={styles.statDivider} />
            <View>
              <Text style={styles.quickStatValue}>{data.adguard?.totalQueries?.toLocaleString() ?? '--'}</Text>
              <Text style={styles.quickStatLabel}>Queries 24h</Text>
            </View>
          </View>
          <View style={styles.quickActionButtonsRow}>
            <TouchableOpacity style={styles.quickActionBtnSmall} onPress={() => onAdguardProtection(false, 60000)} disabled={actionLoading}>
              <Text style={styles.quickActionBtnText}>Pausar 1m</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickActionBtnSmall} onPress={() => onAdguardProtection(false, 300000)} disabled={actionLoading}>
              <Text style={styles.quickActionBtnText}>Pausar 5m</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.quickActionBtnSmall,
                data.adguard?.protectionEnabled ? styles.quickActionBtnDestructive : styles.quickActionBtnSuccess,
              ]}
              onPress={() => onAdguardProtection(!data.adguard?.protectionEnabled)}
              disabled={actionLoading}
            >
              <Text style={styles.quickActionBtnText}>{data.adguard?.protectionEnabled ? 'Desativar' : 'Ativar'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* HA Quick Card */}
        <View style={styles.clickableServiceCard}>
          <View style={styles.metricHeader}>
            <Text style={styles.metricLabel}>HOME ASSISTANT</Text>
            {data.homeassistant?.available ? (
              <Badge variant="online" label="ONLINE" />
            ) : (
              <Badge variant="pending" label="DESLIGADO" />
            )}
          </View>
          <View style={styles.serviceQuickStats}>
            <View>
              <Text style={styles.quickStatValue}>{data.homeassistant?.lights?.on ?? 0} / {data.homeassistant?.lights?.total ?? 0}</Text>
              <Text style={styles.quickStatLabel}>Luzes Acessas</Text>
            </View>
            <View style={styles.statDivider} />
            <View>
              <Text style={styles.quickStatValue}>{data.homeassistant?.totalEntities ?? '--'}</Text>
              <Text style={styles.quickStatLabel}>Dispositivos</Text>
            </View>
          </View>
          {data.homeassistant?.lights?.items && data.homeassistant.lights.items.length > 0 ? (
            <View style={styles.haQuickItemsWrap}>
              {data.homeassistant.lights.items.slice(0, 2).map((item, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[styles.haQuickToggleBtn, item.state === 'on' && styles.haQuickToggleBtnActive]}
                  onPress={() => onToggleHAEntity(item.entity_id, item.name)}
                >
                  <View style={[styles.haQuickToggleDot, { backgroundColor: item.state === 'on' ? colors.success : colors.textMuted }]} />
                  <Text style={styles.haQuickToggleText} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.haQuickToggleState}>{item.state === 'on' ? 'ON' : 'OFF'}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <TouchableOpacity onPress={() => setActiveTab('homeassistant')} activeOpacity={0.7}>
              <Text style={styles.cardFooterHint}>Ver entidades e iluminação →</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Media Summary */}
      renderSectionHeader('Multimédia e Downloads', (
        <TouchableOpacity onPress={() => setActiveTab('media')}>
          <Text style={styles.actionToggleText}>Ver todos →</Text>
        </TouchableOpacity>
      ));

      <View style={styles.gridTwoCols}>
        <TouchableOpacity style={styles.clickableServiceCard} onPress={() => setActiveTab('media')} activeOpacity={0.7}>
          <View style={styles.metricHeader}>
            <Text style={styles.metricLabel}>TRANSMISSION TORRENTS</Text>
            {data.media?.transmission?.available ? (
              <Badge variant="online" label="ONLINE" />
            ) : (
              <Badge variant="down" label="OFFLINE" />
            )}
          </View>
          <View style={styles.serviceQuickStats}>
            <View>
              <Text style={styles.quickStatValue}>{data.media?.transmission?.activeTorrents ?? 0}</Text>
              <Text style={styles.quickStatLabel}>Torrents Ativos</Text>
            </View>
            <View style={styles.statDivider} />
            <View>
              <Text style={styles.quickStatValue}>{data.media?.transmission?.downloadSpeedKBs ? `${data.media.transmission.downloadSpeedKBs} KB/s` : '0 KB/s'}</Text>
              <Text style={styles.quickStatLabel}>Velocidade</Text>
            </View>
          </View>
          <Text style={styles.cardFooterHint}>
            {data.media?.transmission?.torrents?.[0] ? `Último: ${data.media.transmission.torrents[0].name.slice(0, 26)}...` : 'Gerir downloads →'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.clickableServiceCard} onPress={() => setActiveTab('media')} activeOpacity={0.7}>
          <View style={styles.metricHeader}>
            <Text style={styles.metricLabel}>JELLYFIN STREAMING</Text>
            {data.media?.jellyfin?.available ? (
              <Badge variant="online" label="PRONTO" />
            ) : (
              <Badge variant="down" label="OFFLINE" />
            )}
          </View>
          <View style={styles.serviceQuickStats}>
            <View>
              <Text style={styles.quickStatValue}>{data.media?.jellyfin?.activeCount ?? 0}</Text>
              <Text style={styles.quickStatLabel}>Streams Ativos</Text>
            </View>
            <View style={styles.statDivider} />
            <View>
              <Text style={styles.quickStatValue}>{data.media?.jellyseerr?.pending ?? 0}</Text>
              <Text style={styles.quickStatLabel}>Pedidos Pendentes</Text>
            </View>
          </View>
          <Text style={styles.cardFooterHint}>
            {data.media?.jellyfin?.streams && data.media.jellyfin.streams.length > 0 ? `A passar: ${data.media.jellyfin.streams[0].title}` : "Nenhuma reprodução ativa →"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* System Services */}
      renderSectionHeader('Serviços e Aplicações Web', undefined, `${data.services?.length || 0} monitorizados`);

      <View style={styles.servicesWrap}>
        {data.services?.map((svc, i) => (
          <View key={i} style={styles.serviceChip}>
            <View style={[styles.serviceChipDot, { backgroundColor: svc.status === 'ok' ? colors.success : colors.warning }]} />
            <Text style={styles.serviceChipName}>{svc.name}</Text>
            <Text style={styles.serviceChipLatency}>{svc.detail}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontFamily: typography.cardSubtitle.fontFamily,
    fontSize: typography.cardSubtitle.fontSize,
    fontWeight: typography.cardSubtitle.fontWeight,
    lineHeight: typography.cardSubtitle.lineHeight,
    letterSpacing: typography.cardSubtitle.letterSpacing,
    textTransform: typography.cardSubtitle.textTransform,
    color: colors.textPrimary,
  },
  sectionMeta: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    fontWeight: typography.caption.fontWeight,
    lineHeight: typography.caption.lineHeight,
    letterSpacing: typography.caption.letterSpacing,
    textTransform: typography.caption.textTransform,
    color: colors.textMuted,
  },
  gridTwoCols: {
    flexDirection: 'column',
    gap: spacing.md,
  },
  gridCards: {
    flexDirection: 'column',
    gap: spacing.md,
  },
  systemAlertsContainer: { marginBottom: spacing.lg, gap: spacing.md },
  systemAlertCard: {
    borderRadius: rounded.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  systemAlertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  systemAlertTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  systemAlertTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  systemAlertMetric: {
    fontSize: 12,
    fontWeight: '700',
  },
  systemAlertMessage: {
    fontFamily: typography.bodyMd.fontFamily,
    fontSize: typography.bodyMd.fontSize,
    fontWeight: typography.bodyMd.fontWeight,
    lineHeight: 18,
    letterSpacing: typography.bodyMd.letterSpacing,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  systemAlertActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xs,
    flexWrap: 'wrap',
  },
  systemAlertActionBtn: {
    borderWidth: 1,
    borderRadius: rounded.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surfaceHover,
  },
  systemAlertActionBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  systemAlertActionHint: {
    fontFamily: typography.bodySm.fontFamily,
    fontSize: typography.bodySm.fontSize,
    fontWeight: typography.bodySm.fontWeight,
    lineHeight: typography.bodySm.lineHeight,
    letterSpacing: typography.bodySm.letterSpacing,
    color: colors.textMuted,
    flex: 1,
  },
  speedtestCard: {
    ...components.cardDefault,
    marginTop: spacing.lg,
  },
  speedtestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  speedtestTitle: {
    fontFamily: typography.cardTitle.fontFamily,
    fontSize: typography.cardTitle.fontSize,
    fontWeight: typography.cardTitle.fontWeight,
    lineHeight: typography.cardTitle.lineHeight,
    letterSpacing: typography.cardTitle.letterSpacing,
    color: colors.textMuted,
  },
  speedtestServerName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: spacing.xxs,
  },
  speedtestLinkBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: rounded.sm,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: 'rgba(123, 44, 191, 0.3)',
  },
  speedtestLinkBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
  },
  speedtestMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.canvasSecondary,
    borderRadius: rounded.md,
    padding: spacing.md,
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  speedtestMetricBox: {
    flex: 1,
    alignItems: 'center',
  },
  speedtestMetricLabel: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    fontWeight: typography.caption.fontWeight,
    lineHeight: typography.caption.lineHeight,
    letterSpacing: typography.caption.letterSpacing,
    textTransform: typography.caption.textTransform,
    color: colors.textMuted,
    marginBottom: spacing.xxs,
  },
  speedtestValueWithArrow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  speedtestArrowDown: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.success,
    marginRight: spacing.xxs,
  },
  speedtestArrowUp: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
    marginRight: spacing.xxs,
  },
  speedtestValueText: {
    fontFamily: typography.numericSm.fontFamily,
    fontSize: typography.numericSm.fontSize,
    fontWeight: typography.numericSm.fontWeight,
    lineHeight: typography.numericSm.lineHeight,
    letterSpacing: typography.numericSm.letterSpacing,
    fontVariant: typography.numericSm.fontVariant,
    color: colors.textPrimary,
  },
  speedtestUnitText: {
    fontFamily: typography.bodySm.fontFamily,
    fontSize: typography.bodySm.fontSize,
    fontWeight: typography.bodySm.fontWeight,
    lineHeight: typography.bodySm.lineHeight,
    letterSpacing: typography.bodySm.letterSpacing,
    color: colors.textMuted,
  },
  speedtestDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.border,
    marginHorizontal: spacing.md,
  },
  speedtestFooter: {
    marginTop: spacing.md,
    alignItems: 'center',
  },
  speedtestFooterText: {
    fontFamily: typography.bodySm.fontFamily,
    fontSize: typography.bodySm.fontSize,
    fontWeight: typography.bodySm.fontWeight,
    lineHeight: typography.bodySm.lineHeight,
    letterSpacing: typography.bodySm.letterSpacing,
    color: colors.textMuted,
  },
  cardContainer: {
    ...components.cardDefault,
    marginTop: spacing.lg,
  },
  cardHeaderAction: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  cardSectionTitle: {
    fontFamily: typography.displaySm.fontFamily,
    fontSize: typography.displaySm.fontSize,
    fontWeight: typography.displaySm.fontWeight,
    lineHeight: typography.displaySm.lineHeight,
    letterSpacing: typography.displaySm.letterSpacing,
    color: colors.textPrimary,
  },
  cardSectionSub: {
    fontFamily: typography.bodySm.fontFamily,
    fontSize: typography.bodySm.fontSize,
    fontWeight: typography.bodySm.fontWeight,
    lineHeight: typography.bodySm.lineHeight,
    letterSpacing: typography.bodySm.letterSpacing,
    color: colors.textMuted,
    marginTop: spacing.xxs,
  },
  actionToggleText: {
    fontFamily: typography.bodySm.fontFamily,
    fontSize: typography.bodySm.fontSize,
    fontWeight: '600',
    lineHeight: typography.bodySm.lineHeight,
    letterSpacing: typography.bodySm.letterSpacing,
    color: colors.primary,
  },
  tempSensorsGrid: {
    marginTop: spacing.md,
    gap: spacing.md,
  },
  sensorItem: {
    backgroundColor: colors.canvasSecondary,
    borderRadius: rounded.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sensorTextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  sensorLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  sensorVal: {
    fontSize: 12,
    fontWeight: '700',
  },
  sensorTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  sensorFill: {
    height: '100%',
    borderRadius: 2,
  },
  clickableServiceCard: {
    flex: 1,
    ...components.cardDefault,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  metricLabel: {
    fontFamily: typography.cardTitle.fontFamily,
    fontSize: typography.cardTitle.fontSize,
    fontWeight: typography.cardTitle.fontWeight,
    lineHeight: typography.cardTitle.lineHeight,
    letterSpacing: typography.cardTitle.letterSpacing,
    color: colors.textMuted,
  },
  serviceQuickStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  quickStatValue: {
    fontFamily: typography.numericLg.fontFamily,
    fontSize: typography.numericLg.fontSize,
    fontWeight: typography.numericLg.fontWeight,
    lineHeight: typography.numericLg.lineHeight,
    letterSpacing: typography.numericLg.letterSpacing,
    fontVariant: typography.numericLg.fontVariant,
    color: colors.textPrimary,
  },
  quickStatLabel: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    fontWeight: typography.caption.fontWeight,
    lineHeight: typography.caption.lineHeight,
    letterSpacing: typography.caption.letterSpacing,
    textTransform: typography.caption.textTransform,
    color: colors.textMuted,
    marginTop: spacing.xxs,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
    marginHorizontal: spacing.md,
  },
  quickActionButtonsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  quickActionBtnSmall: {
    flex: 1,
    paddingVertical: spacing.sm,
    backgroundColor: colors.canvasSecondary,
    borderRadius: rounded.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionBtnSuccess: {
    borderColor: colors.success,
    backgroundColor: colors.successSoft,
  },
  quickActionBtnDestructive: {
    borderColor: 'rgba(239, 68, 68, 0.4)',
    backgroundColor: colors.errorSoft,
  },
  quickActionBtnText: {
    fontFamily: typography.buttonSm.fontFamily,
    fontSize: typography.buttonSm.fontSize,
    fontWeight: typography.buttonSm.fontWeight,
    lineHeight: typography.buttonSm.lineHeight,
    letterSpacing: typography.buttonSm.letterSpacing,
    color: colors.textPrimary,
  },
  haQuickItemsWrap: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  haQuickToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.canvasSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: rounded.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  haQuickToggleBtnActive: {
    borderColor: 'rgba(16, 185, 129, 0.4)',
    backgroundColor: colors.successSoft,
  },
  haQuickToggleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.sm,
  },
  haQuickToggleText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  haQuickToggleState: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  cardFooterHint: {
    fontFamily: typography.bodySm.fontFamily,
    fontSize: typography.bodySm.fontSize,
    fontWeight: '500',
    lineHeight: typography.bodySm.lineHeight,
    letterSpacing: typography.bodySm.letterSpacing,
    color: colors.primary,
  },
  servicesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  serviceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    ...components.cardCompact,
  },
  serviceChipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.sm,
  },
  serviceChipName: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textPrimary,
    marginRight: spacing.sm,
  },
  serviceChipLatency: {
    fontSize: 11,
    color: colors.textMuted,
  },
});