import React, { useState } from 'react';
import { StyleSheet, ScrollView, ActivityIndicator, Dimensions, RefreshControl, TouchableOpacity } from 'react-native';
import { PieChart } from 'react-native-chart-kit';
import * as Haptics from 'expo-haptics';

import { Text, View } from '@/components/Themed';
import useReportData from '@/hooks/useReportData';
import { formatCurrency, getCategoryColor } from '@/hooks/../utils';

const screenWidth = Dimensions.get('window').width;

export default function ReportScreen() {
  const {
    isLoading,
    isBootstrapping,
    error,
    reportData,
    budgets,
    selectedBudget,
    startDate,
    endDate,
    retry,
  } = useReportData();

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRefreshing(true);
    await retry();
    setRefreshing(false);
  };

  const handleRetry = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    retry();
  };

  // Show loading state
  if (isBootstrapping || isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>
          {isBootstrapping ? 'Yükleniyor...' : 'Rapor oluşturuluyor...'}
        </Text>
      </View>
    );
  }

  // Show error state
  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>❌ {error}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={handleRetry}
          activeOpacity={0.7}
        >
          <Text style={styles.retryButtonText}>Tekrar Dene</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Show empty state
  if (!reportData || reportData.categories.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>
          {budgets.length === 0
            ? '⚙️ Ayarlar sekmesinden YNAB token\'ı ekleyin'
            : '📊 Seçili dönemde harcama bulunamadı'}
        </Text>
      </View>
    );
  }

  // Prepare pie chart data
  const pieData = reportData.categories
    .slice(0, 8) // Top 8 categories
    .map((cat, index) => ({
      name: cat.categoryName.length > 15
        ? cat.categoryName.substring(0, 12) + '...'
        : cat.categoryName,
      amount: cat.totalAmount,
      color: getCategoryColor(index),
      legendFontColor: '#7F7F7F',
      legendFontSize: 12,
    }));

  return (
    <ScrollView
      style={styles.scrollView}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#007AFF"
          colors={['#007AFF']}
        />
      }
    >
      <View style={styles.container}>
        {/* Header Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.dateRange}>
            {startDate} - {endDate}
          </Text>
          <Text style={styles.totalAmount}>
            {formatCurrency(reportData.totalSpent)}
          </Text>
          <Text style={styles.categoryCount}>
            {reportData.categories.length} kategori
          </Text>
        </View>

        {/* Pie Chart */}
        {pieData.length > 0 && (
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Harcama Dağılımı</Text>
            <PieChart
              data={pieData}
              width={screenWidth - 40}
              height={220}
              chartConfig={{
                color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              }}
              accessor="amount"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </View>
        )}

        {/* Category List */}
        <View style={styles.categoryList}>
          <Text style={styles.listTitle}>Kategoriler</Text>
          {reportData.categories.map((category, index) => (
            <View key={category.categoryId} style={styles.categoryItem}>
              <View style={styles.categoryHeader}>
                <View
                  style={[
                    styles.categoryDot,
                    { backgroundColor: getCategoryColor(index) },
                  ]}
                />
                <Text style={styles.categoryName}>{category.categoryName}</Text>
              </View>
              <View style={styles.categoryStats}>
                <Text style={styles.categoryAmount}>
                  {formatCurrency(category.totalAmount)}
                </Text>
                <Text style={styles.categoryPercent}>
                  {((category.totalAmount / reportData.totalSpent) * 100).toFixed(1)}%
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Stats Summary */}
        {reportData.cashFlowStats && (
          <View style={styles.statsCard}>
            <Text style={styles.statsTitle}>Özet</Text>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Gider:</Text>
              <Text style={styles.statValue}>
                {formatCurrency(reportData.cashFlowStats.expense)}
              </Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Gelir:</Text>
              <Text style={[styles.statValue, styles.positiveValue]}>
                {formatCurrency(reportData.cashFlowStats.income)}
              </Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Net:</Text>
              <Text
                style={[
                  styles.statValue,
                  reportData.cashFlowStats.net >= 0
                    ? styles.positiveValue
                    : styles.negativeValue,
                ]}
              >
                {formatCurrency(reportData.cashFlowStats.net)}
              </Text>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  errorText: {
    fontSize: 16,
    color: '#FF3B30',
    textAlign: 'center',
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    opacity: 0.7,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  summaryCard: {
    width: '100%',
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dateRange: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 8,
  },
  totalAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  categoryCount: {
    fontSize: 14,
    opacity: 0.6,
  },
  chartCard: {
    width: '100%',
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
  },
  categoryList: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  categoryDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  categoryName: {
    fontSize: 15,
    flex: 1,
  },
  categoryStats: {
    alignItems: 'flex-end',
  },
  categoryAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  categoryPercent: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  statsCard: {
    width: '100%',
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  statLabel: {
    fontSize: 15,
    opacity: 0.7,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  positiveValue: {
    color: '#34C759',
  },
  negativeValue: {
    color: '#FF3B30',
  },
});
