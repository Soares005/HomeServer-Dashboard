import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const STORAGE_KEYS = {
  API_KEY: 'homeserver_api_key',
  API_URL: 'homeserver_api_url',
} as const;

type StorageKey = keyof typeof STORAGE_KEYS;

/**
 * Secure storage utility for API key and URL
 * - Native (iOS/Android): Uses expo-secure-store (encrypted keychain/keystore)
 * - Web: Uses sessionStorage (session-only, cleared on tab close)
 *   ⚠️ Web sessionStorage oferece proteção inferior contra XSS.
 *   Em produção, prefira a app nativa ou um backend proxy com cookies HttpOnly.
 */
export const secureStorage = {
  /**
   * Get a value from secure storage
   * Throws on failure — caller must handle and inform user.
   */
  async getItem(key: StorageKey): Promise<string | null> {
    const storageKey = STORAGE_KEYS[key];

    if (Platform.OS === 'web') {
      try {
        return sessionStorage.getItem(storageKey);
      } catch (e) {
        throw new Error(`Falha ao ler sessionStorage: ${e instanceof Error ? e.message : String(e)}`);
      }
    }

    try {
      return await SecureStore.getItemAsync(storageKey);
    } catch (e) {
      throw new Error(`Falha ao ler SecureStore: ${e instanceof Error ? e.message : String(e)}`);
    }
  },

  /**
   * Set a value in secure storage
   * Throws on failure — caller must handle and inform user.
   */
  async setItem(key: StorageKey, value: string): Promise<void> {
    const storageKey = STORAGE_KEYS[key];

    if (Platform.OS === 'web') {
      try {
        sessionStorage.setItem(storageKey, value);
      } catch (e) {
        throw new Error(`Falha ao gravar sessionStorage: ${e instanceof Error ? e.message : String(e)}`);
      }
      return;
    }

    try {
      await SecureStore.setItemAsync(storageKey, value, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    } catch (e) {
      throw new Error(`Falha ao gravar SecureStore: ${e instanceof Error ? e.message : String(e)}`);
    }
  },

  /**
   * Remove a value from secure storage
   */
  async removeItem(key: StorageKey): Promise<void> {
    const storageKey = STORAGE_KEYS[key];

    if (Platform.OS === 'web') {
      try {
        sessionStorage.removeItem(storageKey);
      } catch {
        // Ignore — best effort
      }
      return;
    }

    try {
      await SecureStore.deleteItemAsync(storageKey);
    } catch {
      // Ignore — best effort
    }
  },

  /**
   * Get the stored API key
   */
  async getApiKey(): Promise<string | null> {
    return this.getItem('API_KEY');
  },

  /**
   * Store the API key securely
   */
  async setApiKey(apiKey: string): Promise<void> {
    if (!apiKey.trim()) {
      await this.removeItem('API_KEY');
    } else {
      await this.setItem('API_KEY', apiKey.trim());
    }
  },

  /**
   * Get the stored API URL
   */
  async getApiUrl(): Promise<string | null> {
    return this.getItem('API_URL');
  },

  /**
   * Store the API URL securely
   */
  async setApiUrl(apiUrl: string): Promise<void> {
    if (!apiUrl.trim()) {
      await this.removeItem('API_URL');
    } else {
      await this.setItem('API_URL', apiUrl.trim());
    }
  },

  /**
   * Clear all stored credentials (e.g., on logout)
   */
  async clearAll(): Promise<void> {
    await this.removeItem('API_KEY');
    await this.removeItem('API_URL');
  },
};

export default secureStorage;