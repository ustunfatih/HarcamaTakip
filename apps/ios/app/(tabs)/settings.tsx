import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getConfiguredApiBaseUrl, mobileApi } from '@/src/api/mobile-api';
import {
  clearMobileSessionToken,
  getMobileSessionToken,
  setMobileSessionToken,
} from '@/src/auth/mobile-session-token';

export default function SettingsScreen() {
  const [token, setToken] = useState('');
  const [hasStoredToken, setHasStoredToken] = useState(false);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const apiBaseUrl = getConfiguredApiBaseUrl();

  useEffect(() => {
    const loadTokenState = async () => {
      const storedToken = await getMobileSessionToken();
      setHasStoredToken(Boolean(storedToken));
    };

    void loadTokenState();
  }, []);

  const saveToken = async () => {
    if (!token.trim()) {
      Alert.alert('Token gerekli', "Mobil oturum token'ını girip tekrar deneyin.");
      return;
    }

    await setMobileSessionToken(token);
    setToken('');
    setHasStoredToken(true);
    Alert.alert('Kaydedildi', "Mobil oturum token'ı SecureStore içine kaydedildi.");
  };

  const clearToken = async () => {
    await clearMobileSessionToken();
    setHasStoredToken(false);
    Alert.alert('Temizlendi', "Mobil oturum token'ı cihazdan silindi.");
  };

  const testConnection = async () => {
    const storedToken = await getMobileSessionToken();

    if (!storedToken) {
      setHasStoredToken(false);
      Alert.alert('Token bulunamadı', "Önce mobil oturum token'ını kaydedin.");
      return;
    }

    setIsTestingConnection(true);

    try {
      const session = await mobileApi.getSession({ sessionToken: storedToken });
      setHasStoredToken(true);
      Alert.alert(
        'Bağlantı hazır',
        `${session.displayName} için canlı backend bağlantısı çalışıyor.`,
      );
    } catch (connectionError) {
      Alert.alert(
        'Bağlantı kurulamadı',
        connectionError instanceof Error ? connectionError.message : 'Backend bağlantısı test edilemedi.',
      );
    } finally {
      setIsTestingConnection(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.kicker}>Geliştirici ayarları</Text>
        <Text style={styles.title}>Mobil bağlantı</Text>
        <Text style={styles.body}>
          Canlı raporu açmak için backend adresi hazır olmalı ve bu cihaza geçerli bir mobil
          {" oturum token'ı kaydedilmelidir."}
        </Text>

        <View style={styles.statusPanel}>
          <Text style={styles.statusLabel}>API adresi</Text>
          <Text style={styles.statusValue}>{apiBaseUrl || 'Tanımlı değil · demo veri kullanılacak'}</Text>
          <Text style={styles.statusLabel}>Token</Text>
          <Text style={styles.statusValue}>{hasStoredToken ? 'SecureStore içinde kayıtlı' : 'Kayıtlı değil'}</Text>
        </View>

        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={setToken}
          placeholder="Mobil oturum token'ı"
          placeholderTextColor="#8C9487"
          secureTextEntry
          style={styles.input}
          value={token}
        />

        <Pressable accessibilityRole="button" onPress={saveToken} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>{"Token'ı kaydet"}</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={isTestingConnection}
          onPress={testConnection}
          style={({ pressed }) => [
            styles.secondaryButton,
            isTestingConnection ? styles.disabledButton : null,
            pressed && !isTestingConnection ? styles.pressedButton : null,
          ]}>
          <Text style={styles.secondaryButtonText}>
            {isTestingConnection ? 'Bağlantı test ediliyor...' : 'Bağlantıyı test et'}
          </Text>
        </Pressable>

        <Pressable accessibilityRole="button" onPress={clearToken} style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>{"Token'ı temizle"}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#F5F7F2',
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  kicker: {
    color: '#6C7568',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  title: {
    color: '#182016',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -1.4,
    marginTop: 8,
  },
  body: {
    color: '#6C7568',
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
    marginTop: 10,
  },
  statusPanel: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(24,32,22,0.08)',
    borderRadius: 26,
    borderWidth: 1,
    gap: 8,
    marginTop: 24,
    padding: 18,
  },
  statusLabel: {
    color: '#6C7568',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  statusValue: {
    color: '#182016',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(24,32,22,0.12)',
    borderRadius: 22,
    borderWidth: 1,
    color: '#182016',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 18,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#0B5FFF',
    borderRadius: 22,
    marginTop: 14,
    paddingVertical: 16,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  secondaryButton: {
    alignItems: 'center',
    borderColor: 'rgba(24,32,22,0.12)',
    borderRadius: 22,
    borderWidth: 1,
    marginTop: 10,
    paddingVertical: 16,
  },
  disabledButton: {
    opacity: 0.56,
  },
  pressedButton: {
    opacity: 0.72,
  },
  secondaryButtonText: {
    color: '#182016',
    fontSize: 16,
    fontWeight: '900',
  },
});
