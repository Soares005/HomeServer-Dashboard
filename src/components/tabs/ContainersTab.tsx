import { View, Text, TouchableOpacity, TextInput, ScrollView, StyleSheet } from 'react-native';
import { colors, typography, spacing, rounded, components, semanticColors } from '@/theme';
import { Badge } from '../ui/Badge';
import { DashboardData, ContainerStatus, ContainerFilter } from '@/types/dashboard';

interface ContainersTabProps {
  data: DashboardData;
  containerFilter: ContainerFilter;
  setContainerFilter: (filter: ContainerFilter) => void;
  containerSearch: string;
  setContainerSearch: (search: string) => void;
  filteredContainers: ContainerStatus[];
  onOpenContainerDetails: (container: ContainerStatus) => void;
}

export function ContainersTab({
  data,
  containerFilter,
  setContainerFilter,
  containerSearch,
  setContainerSearch,
  filteredContainers,
  onOpenContainerDetails,
}: ContainersTabProps) {
  if (!data) return null;

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Contentores Docker</Text>
        <Text style={styles.sectionMeta}>
          {data.totals.running || 0} em execução · {data.totals.offline || 0} parados
        </Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchBarRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Pesquisar contentor ou porta..."
          placeholderTextColor={colors.textMuted}
          value={containerSearch}
          onChangeText={setContainerSearch}
        />
        {containerSearch.length > 0 && (
          <TouchableOpacity onPress={() => setContainerSearch('')} style={styles.searchClearBtn}>
            <Text style={styles.searchClearText}>Limpar</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Tabs - using design token tabBar */}
      <View style={components.tabBar}>
        {([
          { id: 'all', label: `Todos (${data.containers.length || 0})` },
          { id: 'online', label: `Ativos (${data.totals.running || 0})` },
          { id: 'stopped', label: `Parados (${data.totals.offline || 0})` },
        ] as const).map((f) => (
          <TouchableOpacity
            key={f.id}
            style={[
              components.tabItem,
              containerFilter === f.id && components.tabItemActive,
            ]}
            onPress={() => setContainerFilter(f.id)}
          >
            <Text style={[
              components.tabText,
              containerFilter === f.id && components.tabTextActive,
            ]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Container Grid */}
      <View style={styles.containerListGrid}>
        {filteredContainers.map((container, idx) => {
          const isRunning = container.status === 'online';
          return (
            <TouchableOpacity
              key={idx}
              style={[components.cardDefault, styles.containerCard]}
              onPress={() => onOpenContainerDetails(container)}
              activeOpacity={0.7}
            >
              <View style={styles.containerCardTop}>
                <View style={styles.containerNameCol}>
                  <Text style={styles.containerNameText} numberOfLines={1}>{container.name}</Text>
                  <Text style={styles.containerImageText} numberOfLines={1}>{container.image || 'docker image'}</Text>
                </View>
                <Badge
                  variant={isRunning ? 'online' : 'down'}
                  label={isRunning ? 'EXECUÇÃO' : 'PARADO'}
                  size="sm"
                />
              </View>
              <View style={styles.containerCardMeta}>
                <Text style={styles.containerStatusText} numberOfLines={1}>{container.statusText || container.state || 'N/A'}</Text>
                <Text style={styles.containerTapHint}>Logs e Ações →</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {filteredContainers.length === 0 && (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Nenhum contentor encontrado</Text>
          <Text style={styles.emptyDesc}>Tenta alterar os filtros ou termo de pesquisa.</Text>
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
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
    ...components.textInput,
  },
  searchClearBtn: {
    marginLeft: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  searchClearText: {
    ...typography.buttonSm,
    color: colors.primary,
  },
  containerListGrid: { gap: spacing.md },
  containerCard: {
    padding: spacing.md,
  },
  containerCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  containerNameCol: {
    flex: 1,
    marginRight: spacing.md,
  },
  containerNameText: {
    ...typography.displaySm,
    color: colors.textPrimary,
  },
  containerImageText: {
    ...typography.bodySm,
    color: colors.textMuted,
    marginTop: spacing.xxs,
  },
  containerCardMeta: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  containerStatusText: {
    ...typography.bodySm,
    color: colors.textSecondary,
    flexShrink: 1,
    marginRight: spacing.md,
  },
  containerTapHint: {
    ...typography.bodySm,
    fontWeight: '500',
    color: colors.primary,
    flexShrink: 0,
  },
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