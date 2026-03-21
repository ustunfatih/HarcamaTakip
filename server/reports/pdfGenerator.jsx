/**
 * PDF Report Generator using @react-pdf/renderer.
 * Generates a 3-page weekly spending report as a PDF buffer.
 */

import React from 'react';
import { Document, Page, Text, View, StyleSheet, renderToBuffer, Svg, G, Path, Font } from '@react-pdf/renderer';
import { aggregatePayees } from './reportData.js';

// ── Font Registration (Turkish character support) ────────────────────────────
Font.register({
  family: 'Inter',
  fonts: [
    {
      src: 'https://cdn.jsdelivr.net/npm/@fontsource/inter/files/inter-all-400-normal.woff',
      fontWeight: 'normal',
    },
    {
      src: 'https://cdn.jsdelivr.net/npm/@fontsource/inter/files/inter-all-700-normal.woff',
      fontWeight: 'bold',
    },
  ],
});

// Disable hyphenation (causes issues with Turkish text)
Font.registerHyphenationCallback(word => [word]);

// ── Color Palette ──────────────────────────────────────────────────────────
const COLORS = {
  primary: '#1e293b',      // slate-800
  secondary: '#475569',    // slate-600
  accent: '#3b82f6',       // blue-500
  success: '#10b981',      // emerald-500
  warning: '#f59e0b',      // amber-500
  danger: '#ef4444',       // red-500
  muted: '#94a3b8',        // slate-400
  bg: '#f8fafc',           // slate-50
  white: '#ffffff',
  chartColors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'],
};

// ── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'Inter',
    backgroundColor: COLORS.white,
    fontSize: 10,
    color: COLORS.primary,
  },
  // Header
  header: {
    marginBottom: 24,
    borderBottom: `2px solid ${COLORS.accent}`,
    paddingBottom: 12,
  },
  title: {
    fontSize: 22,
    fontFamily: 'Inter', fontWeight: 700,
    color: COLORS.primary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 11,
    color: COLORS.secondary,
  },
  dateRange: {
    fontSize: 11,
    color: COLORS.accent,
    marginTop: 2,
  },

  // Summary cards
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderRadius: 8,
    padding: 14,
    borderLeft: `3px solid ${COLORS.accent}`,
  },
  summaryLabel: {
    fontSize: 9,
    color: COLORS.muted,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryValue: {
    fontSize: 20,
    fontFamily: 'Inter', fontWeight: 700,
    color: COLORS.primary,
  },
  summarySubtext: {
    fontSize: 8,
    color: COLORS.secondary,
    marginTop: 2,
  },

  // Category table
  sectionTitle: {
    fontSize: 14,
    fontFamily: 'Inter', fontWeight: 700,
    color: COLORS.primary,
    marginBottom: 10,
    marginTop: 16,
  },
  categoryRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderBottom: `1px solid #e2e8f0`,
    alignItems: 'center',
  },
  categoryRowAlt: {
    backgroundColor: COLORS.bg,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  categoryName: {
    flex: 1,
    fontSize: 10,
  },
  categoryAmount: {
    fontSize: 10,
    fontFamily: 'Inter', fontWeight: 700,
    width: 80,
    textAlign: 'right',
  },
  categoryPct: {
    fontSize: 9,
    color: COLORS.muted,
    width: 45,
    textAlign: 'right',
  },

  // Insights
  insightBox: {
    backgroundColor: COLORS.bg,
    borderRadius: 6,
    padding: 10,
    marginBottom: 8,
    borderLeft: `3px solid ${COLORS.accent}`,
  },
  insightTitle: {
    fontSize: 10,
    fontFamily: 'Inter', fontWeight: 700,
    marginBottom: 2,
  },
  insightDesc: {
    fontSize: 9,
    color: COLORS.secondary,
    lineHeight: 1.4,
  },

  // Comparison
  comparisonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderBottom: `1px solid #e2e8f0`,
  },
  comparisonLabel: {
    fontSize: 9,
    flex: 1,
  },
  comparisonValue: {
    fontSize: 9,
    fontFamily: 'Inter', fontWeight: 700,
    width: 70,
    textAlign: 'right',
  },
  comparisonChange: {
    fontSize: 9,
    width: 60,
    textAlign: 'right',
  },

  // AI summary
  aiBox: {
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    padding: 14,
    marginTop: 16,
    borderLeft: `3px solid ${COLORS.accent}`,
  },
  aiLabel: {
    fontSize: 9,
    color: COLORS.accent,
    fontFamily: 'Inter', fontWeight: 700,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  aiText: {
    fontSize: 10,
    color: COLORS.secondary,
    lineHeight: 1.5,
  },

  // Transaction details
  txGroupHeader: {
    backgroundColor: COLORS.bg,
    paddingVertical: 6,
    paddingHorizontal: 8,
    marginTop: 10,
    borderRadius: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  txGroupName: {
    fontSize: 11,
    fontFamily: 'Inter', fontWeight: 700,
  },
  txGroupTotal: {
    fontSize: 11,
    fontFamily: 'Inter', fontWeight: 700,
    color: COLORS.accent,
  },
  txRow: {
    flexDirection: 'row',
    paddingVertical: 3,
    paddingHorizontal: 12,
    borderBottom: `0.5px solid #f1f5f9`,
  },
  txPayee: {
    flex: 1,
    fontSize: 9,
  },
  txAmount: {
    fontSize: 9,
    fontFamily: 'Inter', fontWeight: 700,
    width: 70,
    textAlign: 'right',
  },

  // Footer
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 40,
    right: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTop: `1px solid #e2e8f0`,
    paddingTop: 8,
  },
  footerText: {
    fontSize: 7,
    color: COLORS.muted,
  },
  pageNumber: {
    fontSize: 7,
    color: COLORS.muted,
  },
});

// ── Helper ──────────────────────────────────────────────────────────────────
const formatTRY = (amount) => {
  const formatted = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
  return `₺${formatted}`;
};

const formatDate = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' }).format(date);
};

const formatChangePercent = (pct) => {
  if (pct === null || pct === undefined) return '—';
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(0)}%`;
};

const getChangeColor = (pct) => {
  if (pct === null || pct === undefined) return COLORS.muted;
  if (pct > 10) return COLORS.danger;
  if (pct < -10) return COLORS.success;
  return COLORS.secondary;
};

const getInsightBorderColor = (type) => {
  switch (type) {
    case 'warning': return COLORS.warning;
    case 'success': return COLORS.success;
    case 'danger': return COLORS.danger;
    default: return COLORS.accent;
  }
};

// ── SVG Pie Chart ───────────────────────────────────────────────────────────
const PieChart = ({ categories, totalSpent, size = 120 }) => {
  if (!categories || categories.length === 0) return null;

  const top5 = categories.slice(0, 5);
  const otherTotal = categories.slice(5).reduce((s, c) => s + c.totalAmount, 0);
  const items = [...top5.map(c => ({ name: c.categoryName, value: c.totalAmount }))];
  if (otherTotal > 0) items.push({ name: 'Diğer', value: otherTotal });

  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 4;
  let currentAngle = -90; // start from top

  const slices = items.map((item, i) => {
    const pct = item.value / totalSpent;
    const angle = pct * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    currentAngle = endAngle;

    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;

    const x1 = cx + r * Math.cos(startRad);
    const y1 = cy + r * Math.sin(startRad);
    const x2 = cx + r * Math.cos(endRad);
    const y2 = cy + r * Math.sin(endRad);

    const largeArc = angle > 180 ? 1 : 0;

    const d = [
      `M ${cx} ${cy}`,
      `L ${x1} ${y1}`,
      `A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`,
      'Z',
    ].join(' ');

    return (
      <Path key={i} d={d} fill={COLORS.chartColors[i % COLORS.chartColors.length]} />
    );
  });

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <G>{slices}</G>
    </Svg>
  );
};

// ── Page 1: Summary ─────────────────────────────────────────────────────────
const SummaryPage = ({ reportData, userName }) => {
  const { totalSpent, categories, startDate, endDate } = reportData;
  const categoryCount = categories.length;
  const txCount = categories.reduce((sum, c) => sum + c.transactions.length, 0);

  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>Haftalık Harcama Raporu</Text>
        <Text style={styles.subtitle}>{userName}</Text>
        <Text style={styles.dateRange}>
          {formatDate(startDate)} — {formatDate(endDate)}
        </Text>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Toplam Harcama</Text>
          <Text style={styles.summaryValue}>{formatTRY(totalSpent)}</Text>
          <Text style={styles.summarySubtext}>{txCount} işlem</Text>
        </View>
        <View style={[styles.summaryCard, { borderLeftColor: COLORS.success }]}>
          <Text style={styles.summaryLabel}>Kategori Sayısı</Text>
          <Text style={styles.summaryValue}>{categoryCount}</Text>
          <Text style={styles.summarySubtext}>aktif kategori</Text>
        </View>
        <View style={[styles.summaryCard, { borderLeftColor: COLORS.warning }]}>
          <Text style={styles.summaryLabel}>Günlük Ortalama</Text>
          <Text style={styles.summaryValue}>{formatTRY(totalSpent / 7)}</Text>
          <Text style={styles.summarySubtext}>günde</Text>
        </View>
      </View>

      {/* Pie Chart + Legend */}
      <View style={{ flexDirection: 'row', marginBottom: 20, alignItems: 'flex-start' }}>
        <View style={{ marginRight: 20 }}>
          <PieChart categories={categories} totalSpent={totalSpent} size={140} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.sectionTitle, { marginTop: 0 }]}>Kategori Dağılımı</Text>
          {categories.slice(0, 8).map((cat, i) => {
            const pct = (cat.totalAmount / totalSpent) * 100;
            return (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                <View style={[styles.categoryDot, { backgroundColor: COLORS.chartColors[i % COLORS.chartColors.length] }]} />
                <Text style={{ flex: 1, fontSize: 9 }}>{cat.categoryName}</Text>
                <Text style={{ fontSize: 9, fontFamily: 'Inter', fontWeight: 700, marginRight: 8 }}>{formatTRY(cat.totalAmount)}</Text>
                <Text style={{ fontSize: 8, color: COLORS.muted }}>{pct.toFixed(1)}%</Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Category Table */}
      <Text style={styles.sectionTitle}>Kategori Detayları</Text>
      <View style={[styles.categoryRow, { backgroundColor: COLORS.primary, borderRadius: 4 }]}>
        <Text style={[styles.categoryName, { color: COLORS.white, fontSize: 9, fontFamily: 'Inter', fontWeight: 700 }]}>Kategori</Text>
        <Text style={[styles.categoryAmount, { color: COLORS.white, fontSize: 9 }]}>Tutar</Text>
        <Text style={[styles.categoryPct, { color: COLORS.white, fontSize: 9 }]}>Oran</Text>
      </View>
      {categories.map((cat, i) => (
        <View key={i} style={[styles.categoryRow, i % 2 === 0 ? styles.categoryRowAlt : {}]}>
          <View style={[styles.categoryDot, { backgroundColor: COLORS.chartColors[i % COLORS.chartColors.length] }]} />
          <Text style={styles.categoryName}>{cat.categoryName}</Text>
          <Text style={styles.categoryAmount}>{formatTRY(cat.totalAmount)}</Text>
          <Text style={styles.categoryPct}>{((cat.totalAmount / totalSpent) * 100).toFixed(1)}%</Text>
        </View>
      ))}

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>HarcamaTakip — Haftalık Rapor</Text>
        <Text style={styles.pageNumber}>Sayfa 1/3</Text>
      </View>
    </Page>
  );
};

// ── Page 2: Analysis & Comparisons ──────────────────────────────────────────
const AnalysisPage = ({ reportData, weekComparison, monthComparison, ytdComparison, insights, geminiSummary, userName }) => {
  const renderComparison = (title, comparison) => {
    if (!comparison) return null;
    return (
      <View style={{ marginBottom: 14 }}>
        <Text style={{ fontSize: 11, fontFamily: 'Inter', fontWeight: 700, marginBottom: 6, color: COLORS.primary }}>{title}</Text>
        <View style={[styles.comparisonRow, { backgroundColor: COLORS.bg, borderRadius: 4 }]}>
          <Text style={[styles.comparisonLabel, { fontFamily: 'Inter', fontWeight: 700, fontSize: 9 }]}>Toplam</Text>
          <Text style={styles.comparisonValue}>{formatTRY(comparison.previousTotal)}</Text>
          <Text style={styles.comparisonValue}>{formatTRY(comparison.currentTotal)}</Text>
          <Text style={[styles.comparisonChange, { color: getChangeColor(comparison.overallChange) }]}>
            {formatChangePercent(comparison.overallChange)}
          </Text>
        </View>
        {comparison.categoryChanges.slice(0, 5).map((c, i) => (
          <View key={i} style={styles.comparisonRow}>
            <Text style={styles.comparisonLabel}>{c.categoryName}</Text>
            <Text style={styles.comparisonValue}>{formatTRY(c.previousAmount)}</Text>
            <Text style={styles.comparisonValue}>{formatTRY(c.currentAmount)}</Text>
            <Text style={[styles.comparisonChange, { color: getChangeColor(c.changePercent) }]}>
              {formatChangePercent(c.changePercent)}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>Analiz & Karşılaştırma</Text>
        <Text style={styles.subtitle}>{userName}</Text>
      </View>

      {/* Column headers for comparison tables */}
      <View style={{ flexDirection: 'row', marginBottom: 4, paddingHorizontal: 8 }}>
        <Text style={{ flex: 1, fontSize: 8, color: COLORS.muted }}></Text>
        <Text style={{ width: 70, textAlign: 'right', fontSize: 8, color: COLORS.muted }}>Önceki</Text>
        <Text style={{ width: 70, textAlign: 'right', fontSize: 8, color: COLORS.muted }}>Şimdi</Text>
        <Text style={{ width: 60, textAlign: 'right', fontSize: 8, color: COLORS.muted }}>Değişim</Text>
      </View>

      {renderComparison('Haftalık Karşılaştırma (Bu Hafta vs Geçen Hafta)', weekComparison)}
      {renderComparison('Aylık Karşılaştırma (Ay İçi)', monthComparison)}
      {renderComparison('Yıllık Karşılaştırma (YTD)', ytdComparison)}

      {/* Insights */}
      {insights && insights.length > 0 && (
        <View style={{ marginTop: 10 }}>
          <Text style={styles.sectionTitle}>Öne Çıkan Bulgular</Text>
          {insights.slice(0, 6).map((insight, i) => (
            <View key={i} style={[styles.insightBox, { borderLeftColor: getInsightBorderColor(insight.type) }]}>
              <Text style={styles.insightTitle}>{insight.title}</Text>
              <Text style={styles.insightDesc}>{insight.description}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Gemini AI Summary */}
      {geminiSummary && (
        <View style={styles.aiBox}>
          <Text style={styles.aiLabel}>Yapay Zeka Analizi</Text>
          <Text style={styles.aiText}>{geminiSummary}</Text>
        </View>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>HarcamaTakip — Haftalık Rapor</Text>
        <Text style={styles.pageNumber}>Sayfa 2/3</Text>
      </View>
    </Page>
  );
};

// ── Page 3: Transaction Details ─────────────────────────────────────────────
const TransactionsPage = ({ reportData, userName }) => {
  const { categories, totalSpent } = reportData;

  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>İşlem Detayları</Text>
        <Text style={styles.subtitle}>{userName}</Text>
      </View>

      {categories.map((cat, catIdx) => {
        const payees = aggregatePayees(cat.transactions);
        return (
          <View key={catIdx} wrap={false}>
            <View style={styles.txGroupHeader}>
              <Text style={styles.txGroupName}>{cat.categoryName}</Text>
              <Text style={styles.txGroupTotal}>{formatTRY(cat.totalAmount)}</Text>
            </View>
            {payees.map((p, pIdx) => (
              <View key={pIdx} style={styles.txRow}>
                <Text style={styles.txPayee}>{p.name}</Text>
                <Text style={styles.txAmount}>{formatTRY(p.total)}</Text>
              </View>
            ))}
          </View>
        );
      })}

      {/* Grand Total */}
      <View style={[styles.txGroupHeader, { marginTop: 16, backgroundColor: COLORS.primary, borderRadius: 4 }]}>
        <Text style={[styles.txGroupName, { color: COLORS.white }]}>Genel Toplam</Text>
        <Text style={[styles.txGroupTotal, { color: COLORS.white }]}>{formatTRY(totalSpent)}</Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>HarcamaTakip — Haftalık Rapor</Text>
        <Text style={styles.pageNumber}>Sayfa 3/3</Text>
      </View>
    </Page>
  );
};

// ── Main Document ───────────────────────────────────────────────────────────
const WeeklyReportDocument = ({ reportData, userName, weekComparison, monthComparison, ytdComparison, insights, geminiSummary }) => (
  <Document
    title={`Haftalık Harcama Raporu — ${userName}`}
    author="HarcamaTakip"
    subject={`${reportData.startDate} — ${reportData.endDate}`}
    language="tr"
  >
    <SummaryPage reportData={reportData} userName={userName} />
    <AnalysisPage
      reportData={reportData}
      weekComparison={weekComparison}
      monthComparison={monthComparison}
      ytdComparison={ytdComparison}
      insights={insights}
      geminiSummary={geminiSummary}
      userName={userName}
    />
    <TransactionsPage reportData={reportData} userName={userName} />
  </Document>
);

/**
 * Generate a PDF buffer for a user's weekly report.
 */
export const generateReportPDF = async ({
  reportData,
  userName,
  weekComparison,
  monthComparison,
  ytdComparison,
  insights,
  geminiSummary,
}) => {
  const buffer = await renderToBuffer(
    <WeeklyReportDocument
      reportData={reportData}
      userName={userName}
      weekComparison={weekComparison}
      monthComparison={monthComparison}
      ytdComparison={ytdComparison}
      insights={insights}
      geminiSummary={geminiSummary}
    />
  );

  return buffer;
};
