import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconSymbol } from '@/components/ui/icon-symbol';
import { CumulativeComparisonChart } from '@/src/components/cumulative-comparison-chart';
import { WeekdayRhythmChart } from '@/src/components/weekday-rhythm-chart';
import { useReportBootstrap } from '@/src/hooks/use-report-bootstrap';

const metricToneColor = {
  blue: '#0B5FFF',
  green: '#2F7D32',
  amber: '#B15C00',
};

export default function ReportScreen() {
  const { data, error, isLoading, isRefreshing, source, refresh } = useReportBootstrap();
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(null);
  const session = data?.session;
  const sourceLabel = source === 'backend' ? 'Canlı veri' : 'Demo veri';

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.brandMark}>
            <IconSymbol name="chart.bar.fill" color="#0B5FFF" size={26} />
          </View>
          <View style={styles.headerCopy}>
            <Text style={styles.kicker}>Aylık rapor</Text>
            <Text style={styles.title}>HarcamaTakip</Text>
            {session ? (
              <Text style={styles.sessionLine}>
                {session.displayName} · {session.roles.includes('owner') ? 'Yönetici' : 'Görüntüleyici'} · {sourceLabel}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroTopLine}>
            <Text style={styles.heroEyebrow}>{data?.periodLabel ?? 'Önce temel rapor paritesi'}</Text>
            <Pressable
              accessibilityRole="button"
              disabled={isRefreshing || isLoading}
              onPress={() => {
                void refresh();
              }}
              style={({ pressed }) => [
                styles.refreshButton,
                pressed && !isRefreshing ? styles.refreshButtonPressed : null,
              ]}>
              {isRefreshing ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <IconSymbol name="arrow.clockwise" color="#FFFFFF" size={18} />
              )}
            </Pressable>
          </View>
          <Text style={styles.heroTitle}>Aynı finans raporu, iPhone için yeniden kuruluyor.</Text>
          <Text style={styles.heroBody}>
            {data?.lastSyncedAtLabel ??
              'Rapor verisi hazırlanıyor. Canlı bağlantı için Ayarlar ekranında token kaydedin.'}
          </Text>
        </View>

        {error ? (
          <View style={styles.errorPanel}>
            <Text style={styles.errorTitle}>Rapor yüklenemedi</Text>
            <Text style={styles.errorBody}>{error}</Text>
          </View>
        ) : null}

        {isLoading ? (
          <View style={styles.loadingPanel}>
            <ActivityIndicator color="#0B5FFF" size="small" />
            <Text style={styles.loadingText}>Rapor kabuğu hazırlanıyor...</Text>
          </View>
        ) : null}

        <View style={styles.statsGrid}>
          {(data?.metrics ?? []).map((stat) => (
            <View key={stat.label} style={styles.statPanel}>
              <Text style={[styles.statLabel, { color: metricToneColor[stat.tone] }]}>{stat.label}</Text>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statDetail}>{stat.detail}</Text>
            </View>
          ))}
        </View>

        {data?.comparison ? (
          <CumulativeComparisonChart comparison={data.comparison} />
        ) : null}

        {data?.weekdayRhythm ? (
          <WeekdayRhythmChart rhythm={data.weekdayRhythm} />
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Kategori dağılımı</Text>
          <Text style={styles.sectionBody}>
            Bu dönemde en çok harcama yapılan kategoriler, toplam içindeki paylarıyla birlikte.
          </Text>
        </View>

        <View style={styles.categoryList}>
          {(data?.categories ?? []).map((category) => {
            const isExpanded = expandedCategoryId === category.id;
            return (
              <View key={category.id} style={styles.categoryBlock}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isExpanded }}
                  onPress={() => {
                    setExpandedCategoryId(isExpanded ? null : category.id);
                  }}
                  style={({ pressed }) => [
                    styles.categoryRow,
                    pressed ? styles.categoryRowPressed : null,
                  ]}>
                  <View style={styles.categoryText}>
                    <Text style={styles.categoryName}>{category.name}</Text>
                    <Text style={styles.categoryMeta}>
                      {category.transactionCount} işlem · {category.payees.length} satıcı
                    </Text>
                  </View>
                  <View style={styles.categoryAmountColumn}>
                    <Text style={styles.categoryAmount}>{category.amount}</Text>
                    <Text style={styles.categoryShare}>{category.shareLabel}</Text>
                  </View>
                  <Text style={[styles.categoryChevron, isExpanded ? styles.categoryChevronExpanded : null]}>
                    ›
                  </Text>
                </Pressable>

                {isExpanded ? (
                  <View style={styles.payeeList}>
                    {category.payees.map((payee) => (
                      <View key={`${category.id}-${payee.name}`} style={styles.payeeRow}>
                        <Text style={styles.payeeName}>{payee.name}</Text>
                        <Text style={styles.payeeAmount}>{payee.amount}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Sıradaki iyileştirmeler</Text>
          <Text style={styles.sectionBody}>
            Rapor akışı canlı veriyle çalışıyor; bundan sonra detay ekranları, paylaşım ve yerel
            önbellek adımları eklenecek.
          </Text>
        </View>

        <View style={styles.focusList}>
          {(data?.focusAreas ?? []).map((area, index) => (
            <View key={area.title} style={styles.focusRow}>
              <View style={styles.focusIndex}>
                <Text style={styles.focusIndexText}>{index + 1}</Text>
              </View>
              <View style={styles.focusText}>
                <Text style={styles.focusTitle}>{area.title}</Text>
                <Text style={styles.focusBody}>{area.body}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F5F7F2',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 36,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    paddingBottom: 22,
    paddingTop: 10,
  },
  brandMark: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(11, 95, 255, 0.12)',
    borderRadius: 18,
    borderWidth: 1,
    height: 52,
    justifyContent: 'center',
    shadowColor: '#0B5FFF',
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    width: 52,
  },
  headerCopy: {
    flex: 1,
  },
  kicker: {
    color: '#6C7568',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  title: {
    color: '#182016',
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -1.2,
  },
  sessionLine: {
    color: '#6C7568',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  hero: {
    backgroundColor: '#182016',
    borderRadius: 34,
    overflow: 'hidden',
    padding: 26,
  },
  heroTopLine: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  heroEyebrow: {
    color: '#B8E986',
    flex: 1,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  refreshButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: 16,
    borderWidth: 1,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  refreshButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.96 }],
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -1.4,
    lineHeight: 37,
  },
  heroBody: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
    marginTop: 16,
  },
  errorPanel: {
    backgroundColor: '#FFF2F0',
    borderColor: 'rgba(196, 43, 28, 0.18)',
    borderRadius: 24,
    borderWidth: 1,
    marginTop: 16,
    padding: 16,
  },
  errorTitle: {
    color: '#A22214',
    fontSize: 15,
    fontWeight: '900',
  },
  errorBody: {
    color: '#7B342C',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    marginTop: 4,
  },
  loadingPanel: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(24,32,22,0.08)',
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
    padding: 16,
  },
  loadingText: {
    color: '#6C7568',
    fontSize: 14,
    fontWeight: '700',
  },
  statsGrid: {
    gap: 12,
    marginTop: 18,
  },
  statPanel: {
    backgroundColor: 'rgba(255,255,255,0.86)',
    borderColor: 'rgba(24,32,22,0.08)',
    borderRadius: 26,
    borderWidth: 1,
    padding: 18,
  },
  statLabel: {
    color: '#6C7568',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
  statValue: {
    color: '#182016',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.9,
    marginTop: 8,
  },
  statDetail: {
    color: '#6C7568',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  categoryList: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(24,32,22,0.08)',
    borderRadius: 28,
    borderWidth: 1,
    marginTop: 16,
    overflow: 'hidden',
  },
  categoryBlock: {
    borderBottomColor: 'rgba(24,32,22,0.08)',
    borderBottomWidth: 1,
  },
  categoryRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  categoryRowPressed: {
    backgroundColor: 'rgba(11,95,255,0.04)',
  },
  categoryText: {
    flex: 1,
  },
  categoryName: {
    color: '#182016',
    fontSize: 16,
    fontWeight: '900',
  },
  categoryMeta: {
    color: '#6C7568',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  categoryAmountColumn: {
    alignItems: 'flex-end',
  },
  categoryAmount: {
    color: '#182016',
    fontSize: 16,
    fontWeight: '900',
  },
  categoryShare: {
    color: '#0B5FFF',
    fontSize: 13,
    fontWeight: '900',
    marginTop: 4,
  },
  categoryChevron: {
    color: '#8C9487',
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 28,
    transform: [{ rotate: '0deg' }],
  },
  categoryChevronExpanded: {
    transform: [{ rotate: '90deg' }],
  },
  payeeList: {
    backgroundColor: '#F7F9F5',
    paddingBottom: 10,
    paddingHorizontal: 18,
  },
  payeeRow: {
    alignItems: 'center',
    borderTopColor: 'rgba(24,32,22,0.08)',
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
  },
  payeeName: {
    color: '#3B4437',
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    marginRight: 14,
  },
  payeeAmount: {
    color: '#182016',
    fontSize: 14,
    fontWeight: '900',
  },
  sectionHeader: {
    marginTop: 28,
  },
  sectionTitle: {
    color: '#182016',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.7,
  },
  sectionBody: {
    color: '#6C7568',
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
    marginTop: 8,
  },
  focusList: {
    gap: 12,
    marginTop: 16,
  },
  focusRow: {
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(24,32,22,0.08)',
    borderRadius: 26,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    padding: 16,
  },
  focusIndex: {
    alignItems: 'center',
    backgroundColor: '#E9F7D8',
    borderRadius: 16,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  focusIndexText: {
    color: '#275B10',
    fontSize: 14,
    fontWeight: '900',
  },
  focusText: {
    flex: 1,
  },
  focusTitle: {
    color: '#182016',
    fontSize: 16,
    fontWeight: '900',
  },
  focusBody: {
    color: '#6C7568',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    marginTop: 4,
  },
});
