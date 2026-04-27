import { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';

import { ReportComparisonChart } from '@/src/types/mobile';

type CumulativeComparisonChartProps = {
  comparison: ReportComparisonChart;
};

const lineChartHeight = 150;

type ChartPoint = {
  x: number;
  y: number;
};

type LineSegmentProps = {
  color: string;
  dashed?: boolean;
  end: ChartPoint;
  start: ChartPoint;
  thickness: number;
};

function LineSegment({ color, dashed = false, end, start, thickness }: LineSegmentProps) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.sqrt((dx * dx) + (dy * dy));
  const angle = Math.atan2(dy, dx);

  return (
    <View
      pointerEvents="none"
      style={[
        styles.lineSegment,
        {
          borderColor: color,
          borderStyle: dashed ? 'dashed' : 'solid',
          borderTopWidth: thickness,
          left: start.x + (dx / 2) - (length / 2),
          top: start.y + (dy / 2) - (thickness / 2),
          transform: [{ rotate: `${angle}rad` }],
          width: length,
        },
      ]}
    />
  );
}

export function CumulativeComparisonChart({ comparison }: CumulativeComparisonChartProps) {
  const [chartWidth, setChartWidth] = useState(0);
  const values = comparison.points.flatMap((point) => [
    point.current ?? 0,
    point.previous,
  ]);
  const maxValue = Math.max(...values, 1);
  const currentPoints = useMemo(() => (
    comparison.points.filter((point) => point.current !== null)
  ), [comparison.points]);

  const getChartPoint = (index: number, value: number): ChartPoint => {
    const horizontalPadding = 6;
    const usableWidth = Math.max(chartWidth - (horizontalPadding * 2), 1);
    const x = horizontalPadding + ((index - 1) / 30) * usableWidth;
    const y = lineChartHeight - Math.max((value / maxValue) * lineChartHeight, 2);
    return { x, y };
  };

  const onChartLayout = (event: LayoutChangeEvent) => {
    setChartWidth(event.nativeEvent.layout.width);
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.kicker}>{comparison.title}</Text>
          <Text style={styles.title}>{comparison.subtitle}</Text>
        </View>
        <View
          style={[
            styles.deltaPill,
            comparison.deltaTone === 'good' ? styles.deltaPillGood : null,
            comparison.deltaTone === 'bad' ? styles.deltaPillBad : null,
          ]}>
          <Text
            style={[
              styles.deltaText,
              comparison.deltaTone === 'good' ? styles.deltaTextGood : null,
              comparison.deltaTone === 'bad' ? styles.deltaTextBad : null,
            ]}>
            {comparison.deltaLabel}
          </Text>
        </View>
      </View>

      <View onLayout={onChartLayout} style={styles.chart}>
        {chartWidth > 0 ? (
          <>
            {comparison.points.slice(1).map((point, pointIndex) => {
              const previousPoint = comparison.points[pointIndex];
              return (
                <LineSegment
                  color="#C6CDC1"
                  dashed
                  end={getChartPoint(point.index, point.previous)}
                  key={`previous-${point.index}`}
                  start={getChartPoint(previousPoint.index, previousPoint.previous)}
                  thickness={2}
                />
              );
            })}

            {currentPoints.slice(1).map((point, pointIndex) => {
              const previousPoint = currentPoints[pointIndex];
              if (point.current === null || previousPoint.current === null) return null;

              return (
                <LineSegment
                  color="#0B5FFF"
                  end={getChartPoint(point.index, point.current)}
                  key={`current-${point.index}`}
                  start={getChartPoint(previousPoint.index, previousPoint.current)}
                  thickness={4}
                />
              );
            })}

            {currentPoints.length > 0 ? (
              <View
                style={[
                  styles.currentEndpoint,
                  {
                    left: getChartPoint(
                      currentPoints[currentPoints.length - 1].index,
                      currentPoints[currentPoints.length - 1].current ?? 0,
                    ).x - 5,
                    top: getChartPoint(
                      currentPoints[currentPoints.length - 1].index,
                      currentPoints[currentPoints.length - 1].current ?? 0,
                    ).y - 5,
                  },
                ]}
              />
            ) : null}
          </>
        ) : null}
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, styles.currentDot]} />
          <Text style={styles.legendText}>
            {comparison.currentLabel}: {comparison.currentTotal}
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, styles.previousDot]} />
          <Text style={styles.legendText}>
            {comparison.previousLabel}: {comparison.previousTotal}
          </Text>
        </View>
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
    color: '#0B5FFF',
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
  deltaPill: {
    backgroundColor: '#EFF3EA',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  deltaPillGood: {
    backgroundColor: '#E8F6E9',
  },
  deltaPillBad: {
    backgroundColor: '#FFF1E8',
  },
  deltaText: {
    color: '#6C7568',
    fontSize: 11,
    fontWeight: '900',
  },
  deltaTextGood: {
    color: '#2F7D32',
  },
  deltaTextBad: {
    color: '#B15C00',
  },
  chart: {
    borderBottomColor: 'rgba(24,32,22,0.12)',
    borderBottomWidth: 1,
    height: lineChartHeight + 8,
    marginTop: 22,
    position: 'relative',
  },
  lineSegment: {
    height: 0,
    position: 'absolute',
  },
  currentEndpoint: {
    backgroundColor: '#0B5FFF',
    borderColor: '#FFFFFF',
    borderRadius: 999,
    borderWidth: 2,
    height: 10,
    position: 'absolute',
    width: 10,
  },
  legend: {
    gap: 8,
    marginTop: 16,
  },
  legendItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  legendDot: {
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  currentDot: {
    backgroundColor: '#0B5FFF',
  },
  previousDot: {
    backgroundColor: '#CED5C9',
  },
  legendText: {
    color: '#6C7568',
    fontSize: 13,
    fontWeight: '800',
  },
});
