import React, { useState, useEffect } from 'react';
import { StyleSheet, TextInput, ScrollView, Alert, Platform, TouchableOpacity } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import * as Haptics from 'expo-haptics';

import { Text, View } from '@/components/Themed';
import storage from '@/hooks/../utils/storage';
import { YNABService } from '@/hooks/../services/ynabService';
import { YNABBudgetSummary } from '@/hooks/../types/ynab';

export default function ConfigScreen() {
  const [token, setToken] = useState('');
  const [budgets, setBudgets] = useState<YNABBudgetSummary[]>([]);
  const [selectedBudget, setSelectedBudget] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    // Load saved token on mount
    loadToken();
  }, []);

  const loadToken = async () => {
    try {
      const savedToken = await storage.getItem('ynab_token');
      if (savedToken) {
        setToken(savedToken);
        setIsSaved(true);
        // Auto-load budgets if token exists
        await loadBudgets(savedToken);
      }
    } catch (error) {
      console.error('Error loading token:', error);
    }
  };

  const loadBudgets = async (apiToken?: string) => {
    const tokenToUse = apiToken || token;
    if (!tokenToUse) {
      Alert.alert('Hata', 'Lütfen önce YNAB API token girin.');
      return;
    }

    setIsLoading(true);
    try {
      // Save token first
      await storage.setItem('ynab_token', tokenToUse);

      const service = new YNABService();
      const budgetList = await service.getBudgets();
      setBudgets(budgetList);

      if (budgetList.length > 0) {
        setSelectedBudget(budgetList[0].id);
        setIsSaved(true);
        Alert.alert('Başarılı', `${budgetList.length} bütçe bulundu!`);
      } else {
        Alert.alert('Uyarı', 'YNAB hesabınızda bütçe bulunamadı.');
      }
    } catch (error: any) {
      console.error('Error loading budgets:', error);
      Alert.alert('Hata', error.message || 'Bütçeler yüklenemedi. Token\'ı kontrol edin.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveToken = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (!token.trim()) {
      Alert.alert('Hata', 'Lütfen geçerli bir token girin.');
      return;
    }

    await loadBudgets();
  };

  const handleClearToken = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

    Alert.alert(
      'Onay',
      'Token\'ı silmek istediğinize emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await storage.removeItem('ynab_token');
              setToken('');
              setBudgets([]);
              setSelectedBudget('');
              setIsSaved(false);
              Alert.alert('Başarılı', 'Token silindi.');
            } catch (error) {
              Alert.alert('Hata', 'Token silinemedi.');
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>YNAB API Token</Text>
        <Text style={styles.helperText}>
          YNAB Personal Access Token'ınızı girin. Token'ı{' '}
          <Text style={styles.link}>app.ynab.com/settings</Text> adresinden alabilirsiniz.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Token girin..."
          value={token}
          onChangeText={setToken}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          placeholderTextColor="#999"
        />

        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.button, styles.primaryButton]}
            onPress={handleSaveToken}
            disabled={isLoading}
            activeOpacity={0.7}
          >
            <Text style={styles.buttonText}>
              {isLoading ? 'Yükleniyor...' : isSaved ? 'Güncelle' : 'Kaydet'}
            </Text>
          </TouchableOpacity>

          {isSaved && (
            <TouchableOpacity
              style={[styles.button, styles.dangerButton]}
              onPress={handleClearToken}
              activeOpacity={0.7}
            >
              <Text style={styles.buttonText}>Temizle</Text>
            </TouchableOpacity>
          )}
        </View>

        {isSaved && (
          <Text style={styles.successText}>✓ Token kaydedildi</Text>
        )}
      </View>

      {budgets.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bütçe Seçimi</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={selectedBudget}
              onValueChange={(value) => setSelectedBudget(value)}
              style={styles.picker}
            >
              {budgets.map((budget) => (
                <Picker.Item
                  key={budget.id}
                  label={budget.name}
                  value={budget.id}
                />
              ))}
            </Picker>
          </View>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Hakkında</Text>
        <Text style={styles.helperText}>
          HarcamaTakip - YNAB Mobil{'\n'}
          Sürüm: 1.0.0{'\n'}
          Platform: {Platform.OS}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  helperText: {
    fontSize: 14,
    marginBottom: 15,
    lineHeight: 20,
    opacity: 0.7,
  },
  link: {
    color: '#007AFF',
    textDecorationLine: 'underline',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 15,
    backgroundColor: '#fff',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  dangerButton: {
    backgroundColor: '#FF3B30',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  successText: {
    color: '#34C759',
    marginTop: 10,
    fontSize: 14,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
  picker: {
    height: 50,
  },
});
