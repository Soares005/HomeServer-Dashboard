import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { colors, typography, spacing, rounded, components, semanticColors, chartColors } from '@/theme';
import { Badge } from '../ui/Badge';
import { DashboardData, ActiveTab } from '@/types/dashboard';

interface HomeAssistantTabProps {
  data: DashboardData;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onToggleHAEntity: (entityId: string, name: string) => void;
}

export function HomeAssistantTab({ data, activeTab, setActiveTab, onToggleHAEntity }: HomeAssistantTabProps) {
  if (!data) return null;

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Home Assistant</Text>
        <Text style={styles.sectionMeta}>
          {data.homeassistant?.location || 'Casa'} · v{data.homeassistant?.version || '--'}
        </Text>
      </View>

      {data.homeassistant?.available ? (
        <>
          {/* Summary Cards */}
          <View style={styles.haGrid}>
            <View style={styles.haCard}>
              <Text style={styles.haCardLabel}>ILUMINAÇÃO</Text>
              <Text style={styles.haCardValue}>
                {data.homeassistant.lights?.on ?? 0}
                <Text style={styles.haCardSubVal}> / {data.homeassistant.lights?.total ?? 0}</Text>
              </Text>
              <Text style={styles.haCardDesc}>Luzes atualmente acesas</Text>
            </View>
            <View style={styles.haCard}>
              <Text style={styles.haCardLabel}>INTERRUPTORES</Text>
              <Text style={styles.haCardValue}>
                {data.homeassistant.switches?.on ?? 0}
                <Text style={styles.haCardSubVal}> / {data.homeassistant.switches?.total ?? 0}</Text>
              </Text>
              <Text style={styles.haCardDesc}>Switches / Relés ativos</Text>
            </View>
            <View style={styles.haCard}>
              <Text style={styles.haCardLabel}>AUTOMAÇÕES</Text>
              <Text style={styles.haCardValue}>
                {data.homeassistant.automations?.on ?? 0}
                <Text style={styles.haCardSubVal}> / {data.homeassistant.automations?.total ?? 0}</Text>
              </Text>
              <Text style={styles.haCardDesc}>Rotinas ativadas</Text>
            </View>
            <View style={styles.haCard}>
              <Text style={styles.haCardLabel}>ENTIDADES TOTAIS</Text>
              <Text style={styles.haCardValue}>{data.homeassistant.totalEntities ?? 0}</Text>
              <Text style={styles.haCardDesc}>Dispositivos e sensores</Text>
            </View>
          </View>

          {/* Interactive Light Control */}
          <View style={styles.cardContainer}>
            <Text style={styles.cardSectionTitle}>Controlo Interativo de Iluminação</Text>
            <Text style={styles.cardSectionSub}>Toca no interruptor para alternar o estado do dispositivo</Text>

            <View style={styles.haInteractiveList}>
              {data.homeassistant.lights?.items && data.homeassistant.lights.items.length > 0 ? (
                data.homeassistant.lights.items.map((item, idx) => {
                  const isOn = item.state === 'on';
                  return (
                    <View key={idx} style={styles.haEntityRow}>
                      <View style={styles.haEntityInfo}>
                        <View style={[styles.haEntityStatusDot, { backgroundColor: isOn ? colors.success : colors.textMuted }]} />
                        <View>
                          <Text style={styles.haEntityName}>{item.name}</Text>
                          <Text style={styles.haEntityId}>{item.entity_id}</Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        style={[styles.haSwitchBtn, isOn ? styles.haSwitchBtnOn : styles.haSwitchBtnOff]}
                        onPress={() => onToggleHAEntity(item.entity_id, item.name)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.haSwitchBtnText, isOn ? styles.haSwitchBtnTextOn : styles.haSwitchBtnTextOff]}>
                          {isOn ? 'LIGADO' : 'DESLIGADO'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })
              ) : data.homeassistant.lights?.list && data.homeassistant.lights.list.length > 0 ? (
                data.homeassistant.lights.list.map((light, idx) => (
                  <View key={idx} style={styles.haTagActive}>
                    <View style={styles.haTagDot} />
                    <Text style={styles.haTagText}>{light.trim()}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.haNoneText}>Nenhuma luz registada no momento.</Text>
              )}
            </View>
          </View>

          {/* Presence */}
          {data.homeassistant.persons && (
            <View style={styles.cardContainer}>
              <Text style={styles.cardSectionTitle}>Presença Familiar</Text>
              <Text style={styles.cardSectionSub}>
                {data.homeassistant.persons.home} de {data.homeassistant.persons.total} pessoas em casa
              </Text>
              {data.homeassistant.persons.list.length > 0 ? (
                <View style={styles.tagsContainer}>
                  {data.homeassistant.persons.list.map((p, idx) => (
                    <View key={idx} style={styles.haTagHome}>
                      <Text style={styles.haTagText}>{p}</Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.haNoneText}>Ninguém registado em casa.</Text>
              )}
            </View>
          )}
        </>
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Home Assistant Não Disponível</Text>
          <Text style={styles.emptyDesc}>
            {data.homeassistant?.reason || 'Aguardando que o Home Assistant complete o carregamento.'}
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
    ...typography.cardSubtitle,
    color: colors.textPrimary,
  },
  sectionMeta: {
    ...typography.caption,
    color: colors.textMuted,
  },
  haGrid: { flexDirection: 'column', gap: spacing.md },
  haCard: { ...components.cardDefault },
  haCardLabel: { ...typography.cardTitle, color: colors.textMuted },
  haCardValue: {
    ...typography.numericLg,
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  haCardSubVal: { fontSize: 14, color: colors.textMuted, fontWeight: '400' },
  haCardDesc: { ...typography.bodySm, color: colors.textSecondary, marginTop: spacing.xs },
  cardContainer: {
    ...components.cardDefault,
    marginTop: spacing.lg,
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
  haInteractiveList: { marginTop: spacing.lg, gap: spacing.md },
  haEntityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.canvasSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: rounded.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  haEntityInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', marginRight: spacing.md },
  haEntityStatusDot: { width: 8, height: 8, borderRadius: 4, marginRight: spacing.md },
  haEntityName: { ...typography.bodyMd, fontWeight: '600', color: colors.textPrimary },
  haEntityId: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xxs },
  haSwitchBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: rounded.sm, borderWidth: 1 },
  haSwitchBtnOn: { backgroundColor: colors.successSoft, borderColor: colors.success },
  haSwitchBtnOff: { backgroundColor: colors.canvasSecondary, borderColor: colors.border },
  haSwitchBtnText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  haSwitchBtnTextOn: { color: colors.success },
  haSwitchBtnTextOff: { color: colors.textMuted },
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  haTagActive: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: 'rgba(123, 44, 191, 0.3)',
    borderRadius: rounded.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  haTagDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary, marginRight: spacing.sm },
  haTagHome: {
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    borderRadius: rounded.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  haTagText: { ...typography.bodySm, fontWeight: '500', color: colors.textPrimary },
  haNoneText: { ...typography.bodyMd, color: colors.textMuted, marginTop: spacing.md },
  emptyCard: {
    ...components.cardDefault,
    padding: spacing.xl,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  emptyTitle: {
    ...typography.displaySm,
    color: colors.textPrimary,
  },
  emptyDesc: {
    ...typography.bodyMd,
    color: colors.textMuted,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
});