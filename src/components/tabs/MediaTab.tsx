import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Image } from 'react-native';
import { Linking } from 'react-native';
import { colors, typography, spacing, rounded, components, semanticColors, chartColors } from '@/theme';
import { Badge } from '../ui/Badge';
import { DashboardData, ActiveTab } from '@/types/dashboard';

interface MediaTabProps {
  data: DashboardData;
  apiUrl: string;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
}

export function MediaTab({ data, apiUrl, activeTab, setActiveTab }: MediaTabProps) {
  if (!data) return null;

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Multimédia e Torrents</Text>
        <Text style={styles.sectionMeta}>Transmission · Jellyfin · Jellyseerr</Text>
      </View>

      {/* Jellyfin Latest Media Carousel */}
      {data.media?.jellyfin?.latestMedia && data.media.jellyfin.latestMedia.length > 0 && (
        <View style={styles.carouselSectionContainer}>
          <View style={styles.carouselHeaderRow}>
            <Text style={styles.carouselSectionHeader}>RECENTES NO JELLYFIN</Text>
            <TouchableOpacity onPress={() => Linking.openURL(`${apiUrl.replace(/:3100$/, ':8096')}`)} activeOpacity={0.7}>
              <Text style={styles.carouselOpenJellyfin}>Abrir Jellyfin ↗</Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carouselScrollContent}>
            {data.media.jellyfin.latestMedia.map((item) => {
              const imgUri = `${apiUrl.replace(/\/$/, '')}/api/jellyfin/image/${item.id}?type=${item.imageType || 'Backdrop'}&width=450`;
              const isMovie = item.type === 'Filme';
              return (
                <TouchableOpacity key={item.id} style={styles.mediaCard} activeOpacity={0.8} onPress={() => {
                  const webUrl = `${apiUrl.replace(/:3100$/, ':8096')}/web/index.html#!/details?id=${item.id}`;
                  Linking.openURL(webUrl).catch(() => {});
                }}>
                  <View style={styles.mediaCardImageWrap}>
                    <Image source={{ uri: imgUri }} style={styles.mediaCardImage} resizeMode="cover" />
                    <View style={styles.mediaCardBadgeWrap}>
                      <Badge
                        variant={isMovie ? 'online' : 'pending'}
                        label={item.type.toUpperCase()}
                        size="sm"
                      />
                    </View>
                  </View>
                  <View style={styles.mediaCardInfo}>
                    <Text style={styles.mediaCardTitle} numberOfLines={2}>{item.name.toUpperCase()}</Text>
                    <Text style={styles.mediaCardMeta} numberOfLines={1}>
                      {item.year ? `${item.year} · ` : ''}{item.rating ? `${item.rating} ★ · ` : ''}Jellyfin
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.carouselTrackBar}>
            <Text style={styles.carouselTrackArrow}>‹</Text>
            <View style={styles.carouselTrackRail}><View style={styles.carouselTrackFill} /></View>
            <Text style={styles.carouselTrackArrow}>›</Text>
          </View>
        </View>
      )}

      <View style={styles.mediaSubsectionHeader}>
        <Text style={styles.mediaSubsectionLabel}>ESTADO DOS SERVIÇOS DE MEDIA</Text>
      </View>

      {/* Transmission */}
      <View style={styles.cardContainer}>
        <View style={styles.cardHeaderAction}>
          <View>
            <Text style={styles.cardSectionTitle}>Transmission BitTorrent</Text>
            <Text style={styles.cardSectionSub}>
              {data.media?.transmission?.activeTorrents ?? 0} ativos · {data.media?.transmission?.totalTorrents ?? 0} no total
            </Text>
          </View>
          <View style={styles.mediaSpeedRow}>
            <Text style={styles.mediaSpeedDown}>↓ {data.media?.transmission?.downloadSpeedKBs ?? 0} KB/s</Text>
            <Text style={styles.mediaSpeedUp}>↑ {data.media?.transmission?.uploadSpeedKBs ?? 0} KB/s</Text>
          </View>
        </View>

        <View style={styles.torrentsList}>
          {data.media?.transmission?.torrents && data.media.transmission.torrents.length > 0 ? (
            data.media.transmission.torrents.map((t, idx) => {
              const isSeeding = t.status === 6;
              const isDownloading = t.status === 4;
              const badgeVariant = isDownloading ? 'online' : isSeeding ? 'online' : 'down';
              const badgeLabel = isDownloading ? 'DOWNLOAD' : isSeeding ? 'SEED' : t.statusText.toUpperCase();
              return (
                <View key={idx} style={styles.torrentItemCard}>
                  <View style={styles.torrentItemTop}>
                    <Text style={styles.torrentName} numberOfLines={1}>{t.name}</Text>
                    <Badge variant={badgeVariant} label={badgeLabel} size="sm" />
                  </View>
                  <View style={styles.torrentProgressTrack}>
                    <View style={[styles.torrentProgressFill, { width: `${t.percent}%`, backgroundColor: isDownloading ? chartColors.cpu : chartColors.ram }]} />
                  </View>
                  <View style={styles.torrentMetaRow}>
                    <Text style={styles.torrentSizeText}>{t.sizeGB} GB · {t.percent}% concluído</Text>
                    {(t.downloadSpeedKBs > 0 || t.uploadSpeedKBs > 0) && (
                      <Text style={styles.torrentSpeedText}>
                        {t.downloadSpeedKBs > 0 ? `↓ ${t.downloadSpeedKBs} KB/s ` : ''}{t.uploadSpeedKBs > 0 ? `↑ ${t.uploadSpeedKBs} KB/s` : ''}
                      </Text>
                    )}
                  </View>
                </View>
              );
            })
          ) : (
            <Text style={styles.emptyDesc}>Nenhum torrent em transferência.</Text>
          )}
        </View>
      </View>

      {/* Jellyfin Sessions */}
      <View style={styles.cardContainer}>
        <View style={styles.cardHeaderAction}>
          <View>
            <Text style={styles.cardSectionTitle}>Jellyfin Media Server</Text>
            <Text style={styles.cardSectionSub}>{data.media?.jellyfin?.activeCount ?? 0} reproduções ativas</Text>
          </View>
          {data.media?.jellyfin?.available ? (
            <Badge variant="online" label="ONLINE" />
          ) : (
            <Badge variant="down" label="OFFLINE" />
          )}
        </View>

        <View style={{ marginTop: spacing.lg }}>
          {data.media?.jellyfin?.streams && data.media.jellyfin.streams.length > 0 ? (
            data.media.jellyfin.streams.map((stream, idx) => (
              <View key={idx} style={styles.jellyfinStreamCard}>
                <View style={styles.streamTopRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.streamTitleText}>{stream.title}</Text>
                    {stream.seriesName && (
                      <Text style={styles.streamSubText}>
                        {stream.seriesName} {stream.episodeTitle ? `(${stream.episodeTitle})` : ''}
                      </Text>
                    )}
                  </View>
                  <Badge
                    variant={stream.isDirectPlay ? 'online' : 'pending'}
                    label={stream.isDirectPlay ? 'DIRECT PLAY' : 'TRANSCODING'}
                  />
                </View>
                <View style={styles.streamMetaRow}>
                  <Text style={styles.streamUserText}>Utilizador: {stream.user} · {stream.client}</Text>
                  <Text style={styles.streamStatusText}>{stream.isPaused ? 'Pausado' : 'A Reproduzir'}</Text>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.jellyfinIdleBox}>
              <Text style={styles.jellyfinIdleTitle}>Nenhuma reprodução a decorrer</Text>
              <Text style={styles.jellyfinIdleDesc}>O servidor Jellyfin está pronto e em espera.</Text>
            </View>
          )}
        </View>
      </View>

      {/* Jellyseerr */}
      <View style={styles.cardContainer}>
        <View style={styles.cardHeaderAction}>
          <View>
            <Text style={styles.cardSectionTitle}>Jellyseerr (Pedidos)</Text>
            <Text style={styles.cardSectionSub}>{data.media?.jellyseerr?.total ?? 0} pedidos registados</Text>
          </View>
          {(data.media?.jellyseerr?.pending ?? 0) > 0 ? (
            <Badge variant="pending" label={`${data.media?.jellyseerr?.pending} PENDENTES`} />
          ) : (
            <Badge variant="online" label="0 PENDENTES" />
          )}
        </View>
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
    ...typography.cardSubtitle,
    color: colors.textPrimary,
  },
  sectionMeta: {
    ...typography.caption,
    color: colors.textMuted,
  },
  carouselSectionContainer: { marginBottom: spacing.xl },
  carouselHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingHorizontal: spacing.xxs,
  },
  carouselSectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: colors.primary,
    textTransform: 'uppercase',
  },
  carouselOpenJellyfin: {
    ...typography.bodySm,
    fontWeight: '600',
    color: colors.primary,
  },
  carouselScrollContent: { paddingRight: spacing.lg, gap: spacing.md },
  mediaCard: {
    width: 215,
    backgroundColor: '#0d131f',
    borderRadius: rounded.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  mediaCardImageWrap: {
    width: '100%',
    height: 122,
    backgroundColor: '#070a10',
    position: 'relative',
    overflow: 'hidden',
  },
  mediaCardImage: { width: '100%', height: '100%' },
  mediaCardBadgeWrap: { position: 'absolute', top: spacing.sm, right: spacing.sm },
  mediaCardInfo: { padding: spacing.md, minHeight: 64, justifyContent: 'space-between' },
  mediaCardTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
    color: colors.primary,
    lineHeight: 16,
  },
  mediaCardMeta: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: spacing.xxs,
    fontWeight: '500',
  },
  carouselTrackBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    gap: spacing.sm,
    paddingHorizontal: spacing.xxs,
  },
  carouselTrackArrow: { fontSize: 12, color: '#475569', fontWeight: '800' },
  carouselTrackRail: {
    flex: 1,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  carouselTrackFill: { width: '35%', height: '100%', backgroundColor: colors.primary, borderRadius: 2 },
  mediaSubsectionHeader: { marginTop: spacing.sm, marginBottom: spacing.xl, paddingHorizontal: spacing.xxs },
  mediaSubsectionLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 1.1,
    color: colors.textMuted,
    textTransform: 'uppercase',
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
    ...typography.displaySm,
    color: colors.textPrimary,
  },
  cardSectionSub: {
    ...typography.bodySm,
    color: colors.textMuted,
    marginTop: spacing.xxs,
  },
  mediaSpeedRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'center', flexWrap: 'wrap' },
  mediaSpeedDown: { fontSize: 11, fontWeight: '700', color: colors.success },
  mediaSpeedUp: { fontSize: 11, fontWeight: '700', color: colors.primary },
  torrentsList: { marginTop: spacing.lg, gap: spacing.md },
  torrentItemCard: {
    backgroundColor: colors.canvasSecondary,
    borderRadius: rounded.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  torrentItemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  torrentName: { flex: 1, ...typography.bodyMd, fontWeight: '600', color: colors.textPrimary, marginRight: spacing.md },
  torrentProgressTrack: { height: 5, borderRadius: 2.5, backgroundColor: colors.border, marginBottom: spacing.md, overflow: 'hidden' },
  torrentProgressFill: { height: '100%', borderRadius: 2.5 },
  torrentMetaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  torrentSizeText: { ...typography.bodySm, color: colors.textMuted },
  torrentSpeedText: { ...typography.bodySm, fontWeight: '600', color: colors.textSecondary },
  jellyfinStreamCard: {
    backgroundColor: colors.canvasSecondary,
    borderRadius: rounded.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  streamTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm },
  streamTitleText: { ...typography.bodyMd, fontWeight: '600', color: colors.textPrimary },
  streamSubText: { ...typography.bodySm, color: colors.textMuted, marginTop: spacing.xxs },
  streamMetaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.sm },
  streamUserText: { ...typography.bodySm, color: colors.textSecondary },
  streamStatusText: { ...typography.bodySm, fontWeight: '600', color: colors.primary },
  jellyfinIdleBox: { backgroundColor: colors.canvasSecondary, borderRadius: rounded.md, padding: spacing.lg, alignItems: 'center', justifyContent: 'center' },
  jellyfinIdleTitle: { ...typography.bodyMd, fontWeight: '600', color: colors.textSecondary },
  jellyfinIdleDesc: { ...typography.bodySm, color: colors.textMuted, marginTop: spacing.xxs },
  emptyDesc: { ...typography.bodyMd, color: colors.textMuted, marginTop: spacing.sm, textAlign: 'center' },
});