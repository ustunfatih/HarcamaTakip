import React, { useState } from 'react';
import {
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import * as Haptics from 'expo-haptics';

import { Text, View } from '@/components/Themed';
import useFutureData from '@/hooks/useFutureData';
import { formatCurrency } from '@/hooks/../utils';

export default function FutureScreen() {
  const {
    isLoading,
    isBootstrapping,
    error,
    expanded,
    monthlyData,
    next30DaysTransactions,
    next30Total,
    stats,
    monthsAhead,
    setMonthsAhead,
    retry,
  } = useFutureData();

  const [expandedMonth, setExpandedMonth] = useState<string | null>(null);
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

  const handleMonthsAheadChange = (months: number) => {
    Haptics.selectionAsync();
    setMonthsAhead(months);
  };

  const handleMonthToggle = (month: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpandedMonth(expandedMonth === month ? null : month);
  };

  // Show loading state
  if (isBootstrapping || isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>
          {isBootstrapping ? 'Yükleniyor...' : 'Gelecek ödemeler hesaplanıyor...'}
        </Text>
      </View>
    );
  }

  // Show error state
  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>❌ {error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={handleRetry} activeOpacity={0.7}>
          <Text style={styles.retryButtonText}>Tekrar Dene</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Show empty state
  const expenseTransactions = expanded.filter((t) => t.amount < 0);
  if (expenseTransactions.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyIcon}>📅</Text>
        <Text style={styles.emptyTitle}>Gelecek Ödeme Yok</Text>
        <Text style={styles.emptyText}>
          {expanded.length === 0
            ? 'Planlanmış işlem bulunamadı.\nYNAB\'de zamanlanmış işlem ekleyin.'
            : 'Seçili filtrelere göre planlanmış\ngider bulunamadı.'}
        </Text>
        <TouchableOpacity style={styles.retryButton} onPress={handleRetry} activeOpacity={0.7}>
          <Text style={styles.retryButtonText}>Yenile</Text>
        </TouchableOpacity>
      </View>
    );
  }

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
      <View style={styles.content}>
        {/* Hero Summary */}
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>
            ÖNÜMÜZDEKİ {monthsAhead} AY
          </Text>
          <Text style={styles.heroAmount}>{formatCurrency(stats.total)}</Text>
          <Text style={styles.heroBadge}>
            {expenseTransactions.length} ÖDEME BEKLENİYOR
          </Text>
        </View>

        {/* Month Range Selector */}
        <View style={styles.segmentContainer}>
          {[3, 6, 12].map((months) => (
            <TouchableOpacity
              key={months}
              style={[
                styles.segmentButton,
                monthsAhead === months && styles.segmentButtonActive,
              ]}
              onPress={() => handleMonthsAheadChange(months)}
              activeOpacity={0.6}
            >
              <Text
                style={[
                  styles.segmentText,
                  monthsAhead === months && styles.segmentTextActive,
                ]}
              >
                {months} AY
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Quick Stats */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>AYLIK ORTALAMA</Text>
            <Text style={styles.statValue}>
              {formatCurrency(stats.avg)}
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>EN YÜKSEK AY</Text>
            <Text style={styles.statValue}>{stats.max.label}</Text>
            <Text style={styles.statSubValue}>
              {formatCurrency(stats.max.total)}
            </Text>
          </View>
        </View>

        {/* Next 30 Days */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Yaklaşan İşlemler (30 Gün)</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {formatCurrency(next30Total)}
              </Text>
            </View>
          </View>

          {next30DaysTransactions.length === 0 ? (
            <View style={styles.emptySection}>
              <Text style={styles.emptySectionText}>
                Önümüzdeki 30 günde planlanmış ödeme yok
              </Text>
            </View>
          ) : (
            <View style={styles.transactionList}>
              {next30DaysTransactions.slice(0, 10).map((t, i) => (
                <View key={`${t.id}-${i}`} style={styles.transactionItem}>
                  <View style={styles.transactionLeft}>
                    <View
                      style={[
                        styles.transactionIcon,
                        t.isRecurring && styles.transactionIconRecurring,
                      ]}
                    >
                      <Text style={styles.transactionIconText}>
                        {t.isRecurring ? '🔄' : '📅'}
                      </Text>
                    </View>
                    <View style={styles.transactionInfo}>
                      <Text style={styles.transactionName} numberOfLines={1}>
                        {t.payee_name || 'Bilinmeyen'}
                      </Text>
                      <Text style={styles.transactionMeta}>
                        {new Date(t.date).toLocaleDateString('tr-TR', {
                          day: 'numeric',
                          month: 'short',
                        })}
                        {' • '}
                        {t.category_name || 'Kategorisiz'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.transactionRight}>
                    <Text style={styles.transactionAmount}>
                      -{formatCurrency(Math.abs(t.amount) / 1000)}
                    </Text>
                    {t.isRecurring && (
                      <Text style={styles.recurringBadge}>TEKRARLAYAN</Text>
                    )}
                  </View>
                </View>
              ))}

              {next30DaysTransactions.length > 10 && (
                <View style={styles.moreInfo}>
                  <Text style={styles.moreInfoText}>
                    VE {next30DaysTransactions.length - 10} DİĞER ÖDEME
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Monthly Breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Aylık Dağılım</Text>

          {monthlyData.map((month) => {
            const isExpanded = expandedMonth === month.month;

            return (
              <View key={month.month} style={styles.monthCard}>
                <TouchableOpacity
                  onPress={() => handleMonthToggle(month.month)}
                  style={styles.monthHeader}
                  activeOpacity={0.7}
                >
                  <View>
                    <Text style={styles.monthLabel}>{month.label}</Text>
                    <Text style={styles.monthCount}>
                      {month.categories.length} kategori
                    </Text>
                  </View>
                  <Text style={styles.monthTotal}>
                    {formatCurrency(month.total)}
                  </Text>
                </TouchableOpacity>

                {isExpanded && (
                  <View style={styles.categoryList}>
                    {month.categories.map((cat) => (
                      <View key={cat.categoryId} style={styles.categoryItem}>
                        <View style={styles.categoryHeader}>
                          <View
                            style={[
                              styles.categoryDot,
                              { backgroundColor: cat.color },
                            ]}
                          />
                          <Text style={styles.categoryName}>
                            {cat.categoryName}
                          </Text>
                        </View>
                        <Text style={styles.categoryAmount}>
                          {formatCurrency(cat.amount)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </View>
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
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  content: {
    flex: 1,
    padding: 20,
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
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    opacity: 0.7,
    marginBottom: 20,
    lineHeight: 20,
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
  heroCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#999',
    letterSpacing: 2,
    marginBottom: 8,
  },
  heroAmount: {
    fontSize: 40,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  heroBadge: {
    backgroundColor: '#FF9500',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 1,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    padding: 4,
    marginBottom: 20,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  segmentButtonActive: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
  },
  segmentTextActive: {
    color: '#000',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#999',
    letterSpacing: 1,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  statSubValue: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FF9500',
    marginTop: 4,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  badge: {
    backgroundColor: '#FF9500',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },
  emptySection: {
    padding: 32,
    alignItems: 'center',
  },
  emptySectionText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  transactionList: {
    gap: 8,
  },
  transactionItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  transactionIconRecurring: {
    backgroundColor: '#FFF3E0',
  },
  transactionIconText: {
    fontSize: 18,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  transactionMeta: {
    fontSize: 11,
    color: '#999',
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  recurringBadge: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FF9500',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  moreInfo: {
    padding: 16,
    alignItems: 'center',
  },
  moreInfoText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#999',
    letterSpacing: 1,
  },
  monthCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  monthLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  monthCount: {
    fontSize: 11,
    color: '#999',
  },
  monthTotal: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  categoryList: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    padding: 16,
    gap: 12,
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    fontSize: 13,
    flex: 1,
  },
  categoryAmount: {
    fontSize: 13,
    fontWeight: '600',
  },
});
