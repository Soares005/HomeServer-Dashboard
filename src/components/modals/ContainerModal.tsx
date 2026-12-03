import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Modal, Pressable, ActivityIndicator, Platform } from 'react-native';
import { colors } from '@/theme/colors';
import { ContainerStatus } from '@/types/dashboard';

interface ContainerModalProps {
  visible: boolean;
  container: ContainerStatus | null;
  onClose: () => void;
  onRestart: (name: string) => void;
  onRefreshLogs: (name: string) => void;
  logs: string | null;
  logsLoading: boolean;
  restartingContainer: boolean;
}

export function ContainerModal({
  visible,
  container,
  onClose,
  onRestart,
  onRefreshLogs,
  logs,
  logsLoading,
  restartingContainer,
}: ContainerModalProps) {
  if (!visible || !container) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.containerModalCard}>
          <View style={styles.containerModalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>{container.name}</Text>
              <Text style={styles.modalDesc} numberOfLines={1}>{container.image}</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeBtnText}>Fechar</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.containerDetailsRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailItemLabel}>ESTADO</Text>
              <Text style={styles.detailItemVal}>{container.statusText || container.state}</Text>
            </View>
            {container.ports && (
              <View style={styles.detailItem}>
                <Text style={styles.detailItemLabel}>PORTAS</Text>
                <Text style={styles.detailItemVal} numberOfLines={1}>{container.ports}</Text>
              </View>
            )}
          </View>

          <View style={styles.containerActionsRow}>
            <TouchableOpacity
              style={[styles.restartBtn, restartingContainer && { opacity: 0.6 }]}
              onPress={() => onRestart(container.name)}
              disabled={restartingContainer}
            >
              {restartingContainer ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Text style={styles.restartBtnText}>Reiniciar Contentor</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.refreshLogsBtn} onPress={() => onRefreshLogs(container.name)} disabled={logsLoading}>
              {logsLoading ? <ActivityIndicator size="small" color={colors.blue} /> : <Text style={styles.refreshLogsBtnText}>Atualizar Logs</Text>}
            </TouchableOpacity>
          </View>

          <Text style={styles.logsTitle}>Últimas Mensagens de Log:</Text>
          <View style={styles.terminalContainer}>
            {logsLoading && !logs ? (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <ActivityIndicator size="small" color={colors.blue} />
                <Text style={styles.terminalLoadingText}>A carregar logs do Docker...</Text>
              </View>
            ) : (
              <ScrollView style={styles.terminalScroll} nestedScrollEnabled>
                <Text style={styles.terminalText} selectable>{logs || 'Sem logs registados.'}</Text>
              </ScrollView>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.75)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  containerModalCard: { width: '100%', maxHeight: '85%', backgroundColor: '#121622', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  containerModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  modalDesc: { fontSize: 12, color: colors.textSecondary, marginTop: 2, lineHeight: 18 },
  closeBtn: { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.cardAlt, borderRadius: 6, borderWidth: 1, borderColor: colors.border },
  closeBtnText: { fontSize: 12, color: colors.textSecondary, fontWeight: '500' },
  containerDetailsRow: { flexDirection: 'row', gap: 12, backgroundColor: colors.cardAlt, padding: 12, borderRadius: 8, marginBottom: 14 },
  detailItem: { flex: 1 },
  detailItemLabel: { fontSize: 10, fontWeight: '600', color: colors.textMuted, letterSpacing: 0.4 },
  detailItemVal: { fontSize: 12, fontWeight: '500', color: colors.textPrimary, marginTop: 2 },
  containerActionsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  restartBtn: { flex: 1, backgroundColor: colors.red, paddingVertical: 10, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  restartBtnText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
  refreshLogsBtn: { flex: 1, backgroundColor: colors.cardAlt, borderWidth: 1, borderColor: colors.border, paddingVertical: 10, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  refreshLogsBtnText: { fontSize: 13, fontWeight: '600', color: colors.blue },
  logsTitle: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginBottom: 8 },
  terminalContainer: { flex: 1, minHeight: 180, maxHeight: 260, backgroundColor: '#07090E', borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.05)', padding: 10 },
  terminalScroll: { flex: 1 },
  terminalText: { fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', fontSize: 11, color: '#A7F3D0', lineHeight: 16 },
  terminalLoadingText: { fontSize: 12, color: colors.textMuted, marginTop: 8 },
});