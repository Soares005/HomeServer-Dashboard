import { View, Text, TouchableOpacity, TextInput, StyleSheet, Modal, Pressable } from 'react-native';
import { colors } from '@/theme/colors';

interface ConfigModalProps {
  visible: boolean;
  onClose: () => void;
  inputUrl: string;
  setInputUrl: (url: string) => void;
  inputApiKey: string;
  setInputApiKey: (key: string) => void;
  localWifiUrl: string;
  tailscaleUrl: string;
  onSave: () => void;
}

export function ConfigModal({
  visible,
  onClose,
  inputUrl,
  setInputUrl,
  inputApiKey,
  setInputApiKey,
  localWifiUrl,
  tailscaleUrl,
  onSave,
}: ConfigModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.modalCard}>
          <Text style={styles.modalTitle}>Conexão ao Servidor Debian</Text>
          <Text style={styles.modalDesc}>
            Altera o endereço consoante estejas na rede local de tua casa ou fora dela através da VPN Tailscale.
          </Text>

          <Text style={styles.inputLabel}>URL da API</Text>
          <TextInput
            style={styles.modalInput}
            value={inputUrl}
            onChangeText={setInputUrl}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholder="http://localhost:<frontend-port>"
            placeholderTextColor={colors.textMuted}
          />

          <Text style={styles.inputLabel}>API Key (obrigatória)</Text>
          <TextInput
            style={styles.modalInput}
            value={inputApiKey}
            onChangeText={setInputApiKey}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
            placeholder="Introduza a API Key do servidor"
            placeholderTextColor={colors.textMuted}
          />

          <Text style={styles.shortcutsLabel}>Endereços Pré-Configurados:</Text>
          <View style={styles.shortcutsRow}>
            <TouchableOpacity
              style={[styles.shortcutBtn, styles.shortcutBtnActive]}
              onPress={() => setInputUrl(localWifiUrl)}
            >
              <Text style={styles.shortcutBtnTitle}>Wi-Fi Casa (Local)</Text>
              <Text style={styles.shortcutBtnSub}>{localWifiUrl.replace('http://', '')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.shortcutBtn, styles.shortcutBtnActive]}
              onPress={() => setInputUrl(tailscaleUrl)}
            >
              <Text style={styles.shortcutBtnTitle}>Tailscale (Remoto)</Text>
              <Text style={styles.shortcutBtnSub}>{tailscaleUrl.replace('http://', '')}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.modalActionsRow}>
            <TouchableOpacity style={styles.modalCancelBtn} onPress={onClose}>
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalSaveBtn} onPress={onSave}>
              <Text style={styles.modalSaveText}>Guardar e Conectar</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.75)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  modalCard: { width: '100%', backgroundColor: '#121622', borderRadius: 16, padding: 22, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  modalDesc: { fontSize: 12, color: colors.textSecondary, lineHeight: 18, marginTop: 6, marginBottom: 16 },
  inputLabel: { fontSize: 11, fontWeight: '600', color: colors.textMuted, marginBottom: 6, textTransform: 'uppercase' },
  modalInput: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10, fontSize: 13, color: colors.textPrimary, marginBottom: 16 },
  shortcutsLabel: { fontSize: 11, fontWeight: '600', color: colors.textMuted, marginBottom: 8, textTransform: 'uppercase' },
  shortcutsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  shortcutBtn: { flex: 1, backgroundColor: colors.cardAlt, borderRadius: 8, padding: 10, borderWidth: 1, borderColor: colors.border },
  shortcutBtnActive: { borderColor: colors.blue, backgroundColor: colors.blueSubtle },
  shortcutBtnTitle: { fontSize: 12, fontWeight: '600', color: colors.textPrimary },
  shortcutBtnSub: { fontSize: 10, color: colors.textMuted, marginTop: 2 },
  modalActionsRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  modalCancelBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
  modalCancelText: { fontSize: 13, fontWeight: '500', color: colors.textSecondary },
  modalSaveBtn: { backgroundColor: colors.blue, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
  modalSaveText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
});