import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Safe AsyncStorage wrapper for PrintMate 3D persistence.
 * Prevents unhandled exceptions if native TurboModule is in fallback mode.
 */
export const storage = {
  async getItem(key: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      // silent fallback
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      // silent fallback
    }
  },
};

