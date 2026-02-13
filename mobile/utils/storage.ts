/**
 * Storage abstraction layer for React Native
 * Replaces web localStorage with AsyncStorage (general data) and SecureStore (sensitive data)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

// Keys for sensitive data (stored in SecureStore)
const SECURE_KEYS = [
  'ynab_token',
  'ynab_api_key',
] as const;

type SecureKey = typeof SECURE_KEYS[number];

/**
 * Check if a key should be stored securely
 */
function isSecureKey(key: string): key is SecureKey {
  return SECURE_KEYS.includes(key as SecureKey);
}

/**
 * Get item from storage
 * @param key Storage key
 * @returns Stored value or null if not found
 */
export async function getItem(key: string): Promise<string | null> {
  try {
    if (isSecureKey(key)) {
      return await SecureStore.getItemAsync(key);
    }
    return await AsyncStorage.getItem(key);
  } catch (error) {
    console.error(`Error getting item "${key}":`, error);
    return null;
  }
}

/**
 * Set item in storage
 * @param key Storage key
 * @param value Value to store
 */
export async function setItem(key: string, value: string): Promise<void> {
  try {
    if (isSecureKey(key)) {
      await SecureStore.setItemAsync(key, value);
    } else {
      await AsyncStorage.setItem(key, value);
    }
  } catch (error) {
    console.error(`Error setting item "${key}":`, error);
    throw error;
  }
}

/**
 * Remove item from storage
 * @param key Storage key
 */
export async function removeItem(key: string): Promise<void> {
  try {
    if (isSecureKey(key)) {
      await SecureStore.deleteItemAsync(key);
    } else {
      await AsyncStorage.removeItem(key);
    }
  } catch (error) {
    console.error(`Error removing item "${key}":`, error);
    throw error;
  }
}

/**
 * Clear all non-secure storage
 * Note: SecureStore items are NOT cleared by this function
 */
export async function clear(): Promise<void> {
  try {
    await AsyncStorage.clear();
  } catch (error) {
    console.error('Error clearing storage:', error);
    throw error;
  }
}

/**
 * Get all keys from AsyncStorage
 * Note: Does NOT include SecureStore keys
 */
export async function getAllKeys(): Promise<readonly string[]> {
  try {
    return await AsyncStorage.getAllKeys();
  } catch (error) {
    console.error('Error getting all keys:', error);
    return [];
  }
}

/**
 * Get multiple items at once (AsyncStorage only)
 * @param keys Array of keys to retrieve
 * @returns Array of [key, value] pairs
 */
export async function multiGet(keys: readonly string[]): Promise<readonly [string, string | null][]> {
  try {
    return await AsyncStorage.multiGet(keys);
  } catch (error) {
    console.error('Error in multiGet:', error);
    return [];
  }
}

/**
 * Set multiple items at once (AsyncStorage only)
 * @param keyValuePairs Array of [key, value] pairs
 */
export async function multiSet(keyValuePairs: [string, string][]): Promise<void> {
  try {
    await AsyncStorage.multiSet(keyValuePairs);
  } catch (error) {
    console.error('Error in multiSet:', error);
    throw error;
  }
}

/**
 * Remove multiple items at once (AsyncStorage only)
 * @param keys Array of keys to remove
 */
export async function multiRemove(keys: string[]): Promise<void> {
  try {
    await AsyncStorage.multiRemove(keys);
  } catch (error) {
    console.error('Error in multiRemove:', error);
    throw error;
  }
}

// Export a default object that mimics localStorage API (but async)
export default {
  getItem,
  setItem,
  removeItem,
  clear,
  getAllKeys,
  multiGet,
  multiSet,
  multiRemove,
};
