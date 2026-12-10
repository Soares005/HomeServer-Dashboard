import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { colors, typography, spacing, rounded, components } from '@/theme';
import { Badge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';
import { DashboardData, Notification } from '@/types/dashboard';

interface NotificationsTabProps {
  data: DashboardData;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export function NotificationsTab({ data, onMarkRead, onMarkAllRead }: NotificationsTabProps) {
  const notifications = (data.notifications || []).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unreadCount = notifications.filter((n) => !n.read).length;

  if (notifications.length === 0) {
    return (
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <EmptyState
          title="Sem notificações"
          desc="Quando um contentor parar ou ficar indisponível, a notificação aparece aqui."
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Notificações</Text>
        <Text style={styles.sectionMeta}>{unreadCount} por ler</Text>
      </View>

      {unreadCount > 0 && (
        <TouchableOpacity style={styles.markAllRow} onPress={onMarkAllRead} activeOpacity={0.7}>
          <Text style={styles.markAllText}>Marcar tudo como lido →</Text>
        </TouchableOpacity>
      )}

      <View style={styles.list}>
        {notifications.map((notification) => (
          <TouchableOpacity
            key={notification.id}
            style={[components.cardCompact, styles.item]}
            onPress={() => onMarkRead(notification.id)}
            activeOpacity={0.7}
          >
            <View style={styles.itemRow}>
              <View style={[styles.statusDot, { backgroundColor: statusColor(notification.status) }]} />
              <View style={styles.itemBody}>
                <Text style={[styles.itemTitle, !notification.read && styles.itemTitleUnread]}>
                  {notification.title}
                </Text>
                <Text style={[styles.itemText, !notification.read && styles.itemTextUnread]} numberOfLines={2}>
                  {notification.message}
                </Text>
                <Text style={styles.itemTime}>{formatTime(notification.createdAt)}</Text>
              </View>
              <Badge
                variant={statusBadgeVariant(notification.status)}
                label={statusBadgeLabel(notification.status)}
                size="sm"
              />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

function statusColor(status: Notification['status']) {
  if (status === 'online') return colors.success;
  if (status === 'warning') return colors.warning;
  return colors.error;
}

function statusBadgeVariant(status: Notification['status']) {
  if (status === 'online') return 'online';
  if (status === 'warning') return 'pending';
  return 'down';
}

function statusBadgeLabel(status: Notification['status']) {
  if (status === 'online') return 'EXECUÇÃO';
  if (status === 'warning') return 'A REINICIAR';
  return 'PARADO';
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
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
  markAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  markAllText: {
    ...typography.buttonSm,
    color: colors.primary,
  },
  list: { gap: spacing.md },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  itemRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  statusDot: { width: 7, height: 7, borderRadius: 3.5, marginRight: spacing.xs },
  itemBody: { flex: 1 },
  itemTitle: {
    ...typography.bodySm,
    color: colors.textPrimary,
  },
  itemTitleUnread: { fontWeight: '600' as const },
  itemText: {
    ...typography.bodySm,
    color: colors.textSecondary,
    marginTop: spacing.xxs,
  },
  itemTextUnread: { color: colors.textPrimary },
  itemTime: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xxs,
  },
});
