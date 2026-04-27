import * as SecureStore from 'expo-secure-store';

const SESSION_TOKEN_KEY = 'harcamaTakip.mobileSessionToken';

export const getMobileSessionToken = async () => SecureStore.getItemAsync(SESSION_TOKEN_KEY);

export const setMobileSessionToken = async (token: string) => {
  await SecureStore.setItemAsync(SESSION_TOKEN_KEY, token.trim());
};

export const clearMobileSessionToken = async () => {
  await SecureStore.deleteItemAsync(SESSION_TOKEN_KEY);
};
