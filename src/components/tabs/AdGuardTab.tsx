import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { colors, typography, spacing, rounded, components, semanticColors, chartColors } from '@/theme';
import { Badge } from '../ui/Badge';
import { SparkLine } from '../charts/SparkLine';
import { DonutChart } from '../charts/DonutChart';
import { DashboardData } from '@/types/dashboard';

interface AdGuardTabProps {
  data: DashboardData;
  onAdguardProtection: (enabled: boolean, durationMs?: number) => void;
  actionLoading: boolean;
}

export function AdGuardTab({ data, onAdguardProtection, actionLoading }: AdGuardTabProps) {
  if (!data) return null;

  const adguard = data.adguard;

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>AdGuard Home DNS Shield</Text>
        {adguard?.version && <Text style={styles.sectionMeta}>Versão {adguard.version}</Text>}
      </View>

      {adguard?.available ? (
        <>
          {/* Protection Control Bar */}
          <View style={styles.actionControlBar}>
            <View style={styles.actionControlInfo}>
              <Text style={styles.actionControlTitle}>Estado da Proteção DNS</Text>
              <Text style={styles.actionControlSub}>
                {adguard.protectionEnabled
                  ? 'Filtro de publicidade e rastreadores ATIVO'
                  : 'Filtro PAUSADO temporariamente'}
              </Text>
            </View>
            <View style={styles.actionControlButtons}>
              <TouchableOpacity style={styles.actionPillBtn} onPress={() => onAdguardProtection(false, 60000)} disabled={actionLoading}>
                <Text style={styles.actionPillBtnText}>Pausar 1 min</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionPillBtn} onPress={() => onAdguardProtection(false, 300000)} disabled={actionLoading}>
                <Text style={styles.actionPillBtnText}>Pausar 5 min</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.actionPillBtn,
                  adguard.protectionEnabled ? styles.actionPillBtnWarn : styles.actionPillBtnActive,
                ]}
                onPress={() => onAdguardProtection(!adguard.protectionEnabled)}
                disabled={actionLoading}
              >
                <Text style={[styles.actionPillBtnText, adguard.protectionEnabled ? styles.actionPillBtnWarnText : styles.actionPillBtnActiveText]}>
                  {adguard.protectionEnabled ? 'Desativar' : 'Ativar Proteção'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Donut Chart */}
          <View style={styles.adguardMainCard}>
            <View style={styles.donutCol}>
              <DonutChart
                allowed={adguard.allowedQueries || 0}
                blocked={adguard.blockedQueries || 0}
                size={130}
                strokeWidth={12}
              />
            </View>
            <View style={styles.donutLegendCol}>
              <View style={styles.legendRow}>
                <View style={[styles.legendDot, { backgroundColor: chartColors.cpu }]} />
                <View style={styles.legendTexts}>
                  <Text style={styles.legendTitle}>Consultas Permitidas</Text>
                  <Text style={styles.legendNumber}>{adguard.allowedQueries?.toLocaleString() || 0}</Text>
                </View>
              </View>
              <View style={styles.legendRow}>
                <View style={[styles.legendDot, { backgroundColor: chartColors.ram }]} />
                <View style={styles.legendTexts}>
                  <Text style={styles.legendTitle}>Ameaças / Anúncios Bloqueados</Text>
                  <Text style={[styles.legendNumber, { color: chartColors.ram }]}>{adguard.blockedQueries?.toLocaleString() || 0}</Text>
                </View>
              </View>
              <View style={styles.legendRow}>
                <View style={[styles.legendDot, { backgroundColor: colors.textMuted }]} />
                <View style={styles.legendTexts}>
                  <Text style={styles.legendTitle}>Tempo Médio de Processamento</Text>
                  <Text style={styles.legendNumber}>{adguard.avgProcessingTimeMs || 0} ms</Text>
                </View>
              </View>
            </View>
          </View>

          {/* 24h Trend Chart */}
          {adguard.chart?.queries && adguard.chart.queries.length > 0 && (
            <View style={styles.cardContainer}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardSectionTitle}>Atividade de Rede (Últimas 24 Horas)</Text>
                <Text style={styles.cardSectionSub}>Consultas DNS por hora</Text>
              </View>
              <View style={{ marginTop: spacing.lg }}>
                <SparkLine data={adguard.chart.queries} color="cpu" height={70} fillOpacity={0.2} />
              </View>
            </View>
          )}

          {/* Top Blocked Domains */}
          {adguard.topBlocked && adguard.topBlocked.length > 0 && (
            <View style={styles.cardContainer}>
              <Text style={styles.cardSectionTitle}>Top Domínios Bloqueados</Text>
              <Text style={styles.cardSectionSub}>Rastreadores e publicidade intercetados</Text>
              <View style={styles.topList}>
                {adguard.topBlocked.map((item, idx) => (
                  <View key={idx} style={styles.topListItem}>
                    <Text style={styles.topListRank}>{idx + 1}</Text>
                    <Text style={styles.topListDomain} numberOfLines={1}>{item.domain}</Text>
                    <Text style={styles.topListCount}>{item.count.toLocaleString()}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Top Queried Domains */}
          {adguard.topQueried && adguard.topQueried.length > 0 && (
            <View style={styles.cardContainer}>
              <Text style={styles.cardSectionTitle}>Top Domínios Mais Requisitados</Text>
              <Text style={styles.cardSectionSub}>Tráfego legítimo mais frequente</Text>
              <View style={styles.topList}>
                {adguard.topQueried.map((item, idx) => (
                  <View key={idx} style={styles.topListItem}>
                    <Text style={styles.topListRank}>{idx + 1}</Text>
                    <Text style={styles.topListDomain} numberOfLines={1}>{item.domain}</Text>
                    <Text style={[styles.topListCount, { color: chartColors.cpu }]}>{item.count.toLocaleString()}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </>
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>AdGuard Não Acessível</Text>
          <Text style={styles.emptyDesc}>
            {adguard?.reason || 'Não foi possível estabelecer ligação à API do AdGuard Home.'}
          </Text>
        </View>
      )}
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
  actionControlBar: {
    ...components.cardDefault,
    marginBottom: spacing.md,
  },
  actionControlInfo: { marginBottom: spacing.md },
  actionControlTitle: {
    fontFamily: typography.displaySm.fontFamily,
    fontSize: typography.displaySm.fontSize,
    fontWeight: typography.displaySm.fontWeight,
    lineHeight: typography.displaySm.lineHeight,
    letterSpacing: typography.displaySm.letterSpacing,
    color: colors.textPrimary,
  },
  actionControlSub: {
    fontFamily: typography.bodyMd.fontFamily,
    fontSize: typography.bodyMd.fontSize,
    fontWeight: typography.bodyMd.fontWeight,
    lineHeight: typography.bodyMd.lineHeight,
    letterSpacing: typography.bodyMd.letterSpacing,
    color: colors.textSecondary,
    marginTop: spacing.xxs,
  },
  actionControlButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  actionPillBtn: {
    flex: 1,
    minWidth: 95,
    minHeight: 38,
    backgroundColor: colors.canvasSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: rounded.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPillBtnActive: { backgroundColor: colors.successSoft, borderColor: colors.success },
  actionPillBtnWarn: { backgroundColor: colors.errorSoft, borderColor: 'rgba(239, 68, 68, 0.4)' },
  actionPillBtnText: {
    fontFamily: typography.buttonSm.fontFamily,
    fontSize: typography.buttonSm.fontSize,
    fontWeight: typography.buttonSm.fontWeight,
    lineHeight: typography.buttonSm.lineHeight,
    letterSpacing: typography.buttonSm.letterSpacing,
    color: colors.textPrimary,
  },
  actionPillBtnActiveText: { color: colors.success },
  actionPillBtnWarnText: { color: colors.error },
  adguardMainCard: {
    ...components.cardDefault,
    padding: spacing.xl,
    alignItems: 'center',
  },
  donutCol: { alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xl },
  donutLegendCol: { width: '100%', gap: spacing.md },
  legendRow: { flexDirection: 'row', alignItems: 'center' },
  legendDot: { width: 9, height: 9, borderRadius: 4.5, marginRight: spacing.md },
  legendTexts: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  legendTitle: {
    fontFamily: typography.bodySm.fontFamily,
    fontSize: typography.bodySm.fontSize,
    fontWeight: typography.bodySm.fontWeight,
    lineHeight: typography.bodySm.lineHeight,
    letterSpacing: typography.bodySm.letterSpacing,
    color: colors.textSecondary,
  },
  legendNumber: {
    fontFamily: typography.numericSm.fontFamily,
    fontSize: typography.numericSm.fontSize,
    fontWeight: typography.numericSm.fontWeight,
    lineHeight: typography.numericSm.lineHeight,
    letterSpacing: typography.numericSm.letterSpacing,
    fontVariant: typography.numericSm.fontVariant,
    color: colors.textPrimary,
  },
  cardContainer: {
    ...components.cardDefault,
    marginTop: spacing.lg,
  },
  cardHeaderRow: { marginBottom: spacing.md },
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
  topList: { marginTop: spacing.lg, gap: spacing.sm },
  topListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.canvasSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: rounded.md,
  },
  topListRank: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    fontWeight: typography.caption.fontWeight,
    lineHeight: typography.caption.lineHeight,
    letterSpacing: typography.caption.letterSpacing,
    textTransform: typography.caption.textTransform,
    color: colors.textMuted,
    width: 22,
  },
  topListDomain: {
    flex: 1,
    fontFamily: typography.bodySm.fontFamily,
    fontSize: typography.bodySm.fontSize,
    fontWeight: '500',
    lineHeight: typography.bodySm.lineHeight,
    letterSpacing: typography.bodySm.letterSpacing,
    color: colors.textPrimary,
  },
  topListCount: {
    fontFamily: typography.numericSm.fontFamily,
    fontSize: typography.numericSm.fontSize,
    fontWeight: typography.numericSm.fontWeight,
    lineHeight: typography.numericSm.lineHeight,
    letterSpacing: typography.numericSm.letterSpacing,
    fontVariant: typography.numericSm.fontVariant,
    color: chartColors.ram,
    marginLeft: spacing.md,
  },
  emptyCard: {
    ...components.cardDefault,
    padding: spacing.xl,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  emptyTitle: {
    fontFamily: typography.displaySm.fontFamily,
    fontSize: typography.displaySm.fontSize,
    fontWeight: typography.displaySm.fontWeight,
    lineHeight: typography.displaySm.lineHeight,
    letterSpacing: typography.displaySm.letterSpacing,
    color: colors.textPrimary,
  },
  emptyDesc: {
    fontFamily: typography.bodyMd.fontFamily,
    fontSize: typography.bodyMd.fontSize,
    fontWeight: typography.bodyMd.fontWeight,
    lineHeight: typography.bodyMd.lineHeight,
    letterSpacing: typography.bodyMd.letterSpacing,
    color: colors.textMuted,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
});