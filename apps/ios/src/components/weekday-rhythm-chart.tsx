import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ReportWeekdayRhythm } from '@/src/types/mobile';

type WeekdayRhythmChartProps = {
  rhythm: ReportWeekdayRhythm;
};

export function WeekdayRhythmChart({ rhythm }: WeekdayRhythmChartProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selectedPoint = selectedIndex === null ? null : rhythm.points[selectedIndex];

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.kicker}>{rhythm.title}</Text>
          <Text style={styles.title}>{rhythm.subtitle}</Text>
        </View>
        <View style={styles.averagePill}>
          <Text style={styles.averageText}>{rhythm.averageLabel}</Text>
        </View>
      </View>

      <View style={styles.chart}>
        {rhythm.points.map((point) => {
          const isSelected = selectedIndex === point.index;
          return (
            <Pressable
              accessibilityLabel={`${point.fullLabel}: ${point.amount}, ${point.transactionCount} işlem`}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              key={point.index}
              onPress={() => {
                setSelectedIndex(isSelected ? null : point.index);
              }}
              style={styles.dayColumn}>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.bar,
                    { height: `${Math.max(point.share, 8)}%` },
                    isSelected ? styles.barSelected : null,
                  ]}
                />
              </View>
              <Text style={[styles.dayLabel, isSelected ? styles.dayLabelSelected : null]}>
                {point.shortLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.detailPanel}>
        {selectedPoint ? (
          <>
            <View>
              <Text style={styles.detailTitle}>{selectedPoint.fullLabel}</Text>
              <Text style={styles.detailMeta}>{selectedPoint.transactionCount} işlem</Text>
            </View>
            <Text style={styles.detailAmount}>{selectedPoint.amount}</Text>
          </>
        ) : (
          <>
            <View>
              <Text style={styles.detailTitle}>Haftalık ritim</Text>
              <Text style={styles.detailMeta}>{rhythm.busiestDayLabel}</Text>
            </View>
            <Text style={styles.detailHint}>Bir güne dokun</Text>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(24,32,22,0.08)',
    borderRadius: 28,
    borderWidth: 1,
    marginTop: 18,
    padding: 18,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  headerCopy: {
    flex: 1,
  },
  kicker: {
    color: '#2F7D32',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  title: {
    color: '#182016',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.4,
    marginTop: 5,
  },
  averagePill: {
    backgroundColor: '#E8F6E9',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  averageText: {
    color: '#2F7D32',
    fontSize: 11,
    fontWeight: '900',
  },
  chart: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 9,
    height: 132,
    marginTop: 22,
  },
  dayColumn: {
    alignItems: 'center',
    flex: 1,
    height: 132,
    justifyContent: 'flex-end',
  },
  barTrack: {
    alignItems: 'center',
    backgroundColor: '#EFF3EA',
    borderRadius: 999,
    flex: 1,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    width: '100%',
  },
  bar: {
    backgroundColor: '#9ED67A',
    borderRadius: 999,
    width: '100%',
  },
  barSelected: {
    backgroundColor: '#2F7D32',
  },
  dayLabel: {
    color: '#8C9487',
    fontSize: 11,
    fontWeight: '900',
    marginTop: 9,
  },
  dayLabelSelected: {
    color: '#2F7D32',
  },
  detailPanel: {
    alignItems: 'center',
    backgroundColor: '#F7F9F5',
    borderRadius: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    padding: 14,
  },
  detailTitle: {
    color: '#182016',
    fontSize: 15,
    fontWeight: '900',
  },
  detailMeta: {
    color: '#6C7568',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 3,
  },
  detailAmount: {
    color: '#182016',
    fontSize: 18,
    fontWeight: '900',
  },
  detailHint: {
    color: '#0B5FFF',
    fontSize: 13,
    fontWeight: '900',
  },
});
