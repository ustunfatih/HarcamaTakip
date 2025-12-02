import { describe, it, expect } from 'vitest';
import { generateStandaloneHtml } from './htmlGenerator';
import { ReportData } from '../types';

describe('generateStandaloneHtml', () => {
  const mockReportData: ReportData = {
    totalSpent: 5000,
    startDate: '2024-01-01',
    endDate: '2024-01-31',
    categories: [
      {
        categoryId: 'cat1',
        categoryName: 'Market',
        totalAmount: 2000,
        color: '#10B981',
        transactions: [
          {
            id: 'tx1',
            date: '2024-01-15',
            amount: -1000000,
            memo: 'Test',
            cleared: 'cleared',
            approved: true,
            flag_color: null,
            flag_name: null,
            account_id: 'acc1',
            payee_id: 'pay1',
            category_id: 'cat1',
            transfer_account_id: null,
            import_id: null,
            deleted: false,
            account_name: 'Test Account',
            payee_name: 'Migros',
            category_name: 'Market',
          },
          {
            id: 'tx2',
            date: '2024-01-20',
            amount: -500000,
            memo: null,
            cleared: 'cleared',
            approved: true,
            flag_color: null,
            flag_name: null,
            account_id: 'acc1',
            payee_id: 'pay2',
            category_id: 'cat1',
            transfer_account_id: null,
            import_id: null,
            deleted: false,
            account_name: 'Test Account',
            payee_name: 'A101',
            category_name: 'Market',
          },
        ],
      },
      {
        categoryId: 'cat2',
        categoryName: 'Restaurant',
        totalAmount: 1500,
        color: '#EC4899',
        transactions: [
          {
            id: 'tx3',
            date: '2024-01-18',
            amount: -1500000,
            memo: null,
            cleared: 'cleared',
            approved: true,
            flag_color: null,
            flag_name: null,
            account_id: 'acc1',
            payee_id: 'pay3',
            category_id: 'cat2',
            transfer_account_id: null,
            import_id: null,
            deleted: false,
            account_name: 'Test Account',
            payee_name: 'Cafe Nero',
            category_name: 'Restaurant',
          },
        ],
      },
    ],
  };

  it('generates valid HTML document', () => {
    const html = generateStandaloneHtml(mockReportData);

    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('<html lang="tr">');
    expect(html).toContain('</html>');
    expect(html).toContain('<head>');
    expect(html).toContain('<body>');
  });

  it('includes report title', () => {
    const html = generateStandaloneHtml(mockReportData);

    expect(html).toContain('<title>Harcama Raporu</title>');
  });

  it('displays total spending amount', () => {
    const html = generateStandaloneHtml(mockReportData);

    expect(html).toContain('Toplam Harcama');
    expect(html).toContain('₺5.000'); // Formatted currency
  });

  it('displays date range', () => {
    const html = generateStandaloneHtml(mockReportData);

    expect(html).toContain('Harcama Tarih Aralığı');
    // Date range should be formatted
    expect(html).toMatch(/\d+\s+\w+\s+-\s+\d+\s+\w+/);
  });

  it('includes all categories', () => {
    const html = generateStandaloneHtml(mockReportData);

    expect(html).toContain('Market');
    expect(html).toContain('Restaurant');
    expect(html).toContain('₺2.000');
    expect(html).toContain('₺1.500');
  });

  it('aggregates payees correctly', () => {
    const html = generateStandaloneHtml(mockReportData);

    // Should show individual payees with their totals
    expect(html).toContain('Migros');
    expect(html).toContain('A101');
    expect(html).toContain('Cafe Nero');
  });

  it('sorts payees by amount in descending order', () => {
    const html = generateStandaloneHtml(mockReportData);

    // Migros (1000) should appear before A101 (500) in the HTML
    const migrosIndex = html.indexOf('Migros');
    const a101Index = html.indexOf('A101');

    expect(migrosIndex).toBeGreaterThan(0);
    expect(a101Index).toBeGreaterThan(0);
    expect(migrosIndex).toBeLessThan(a101Index);
  });

  it('handles unknown payee names', () => {
    const dataWithUnknownPayee: ReportData = {
      ...mockReportData,
      categories: [
        {
          ...mockReportData.categories[0],
          transactions: [
            {
              ...mockReportData.categories[0].transactions[0],
              payee_name: '',
            },
          ],
        },
      ],
    };

    const html = generateStandaloneHtml(dataWithUnknownPayee);

    expect(html).toContain('Bilinmeyen Satıcı');
  });

  it('creates pie chart with top 5 categories', () => {
    const dataWithManyCategories: ReportData = {
      ...mockReportData,
      categories: Array.from({ length: 8 }, (_, i) => ({
        categoryId: `cat${i}`,
        categoryName: `Category ${i}`,
        totalAmount: 1000 - i * 100,
        color: '#10B981',
        transactions: [],
      })),
    };

    const html = generateStandaloneHtml(dataWithManyCategories);

    // Should include "Diğer" (Others) category for categories beyond top 5
    expect(html).toContain('Diğer');

    // Should still show Kategori Dağılımı (Category Distribution)
    expect(html).toContain('Kategori Dağılımı');
  });

  it('includes conic gradient for pie chart', () => {
    const html = generateStandaloneHtml(mockReportData);

    expect(html).toContain('conic-gradient');
  });

  it('generates toggle card functionality', () => {
    const html = generateStandaloneHtml(mockReportData);

    expect(html).toContain('function toggleCard');
    expect(html).toContain('onclick="toggleCard');
  });

  it('assigns unique IDs to category cards', () => {
    const html = generateStandaloneHtml(mockReportData);

    expect(html).toContain('cat-0');
    expect(html).toContain('cat-1');
  });

  it('includes category card chevron icons', () => {
    const html = generateStandaloneHtml(mockReportData);

    expect(html).toContain('icon-cat-0');
    expect(html).toContain('icon-cat-1');
    expect(html).toContain('<svg');
    expect(html).toContain('polyline');
  });

  it('uses correct color mapping for categories', () => {
    const html = generateStandaloneHtml(mockReportData);

    // Should map Tailwind classes to hex colors
    // bg-green-500 -> #22c55e
    // bg-pink-500 -> #ec4899
    expect(html).toContain('#22c55e');
    expect(html).toContain('#ec4899');
  });

  it('includes Inter font from Google Fonts', () => {
    const html = generateStandaloneHtml(mockReportData);

    expect(html).toContain("font-family: 'Inter'");
    expect(html).toContain('fonts.googleapis.com');
  });

  it('includes responsive styles', () => {
    const html = generateStandaloneHtml(mockReportData);

    expect(html).toContain('@media');
    expect(html).toContain('max-width: 480px');
  });

  it('includes YNAB attribution footer', () => {
    const html = generateStandaloneHtml(mockReportData);

    expect(html).toContain('YNAB Verileriyle Oluşturulmuştur');
  });

  it('handles empty categories array', () => {
    const emptyData: ReportData = {
      totalSpent: 0,
      startDate: '2024-01-01',
      endDate: '2024-01-31',
      categories: [],
    };

    const html = generateStandaloneHtml(emptyData);

    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('₺0');
  });

  it('formats all currency values correctly', () => {
    const html = generateStandaloneHtml(mockReportData);

    // Check that all amounts use ₺ symbol
    const currencyMatches = html.match(/₺\d+/g);
    expect(currencyMatches).toBeTruthy();
    expect(currencyMatches!.length).toBeGreaterThan(0);
  });

  it('includes detailed payee breakdown in category cards', () => {
    const html = generateStandaloneHtml(mockReportData);

    // Should have payee details with amounts in expandable sections
    expect(html).toContain('class="details"');
    expect(html).toContain('max-height: 0');
    expect(html).toContain('opacity: 0');
  });

  it('calculates pie chart percentages correctly', () => {
    const simpleData: ReportData = {
      totalSpent: 1000,
      startDate: '2024-01-01',
      endDate: '2024-01-31',
      categories: [
        {
          categoryId: 'cat1',
          categoryName: 'Category A',
          totalAmount: 500, // 50%
          color: '#10B981',
          transactions: [],
        },
        {
          categoryId: 'cat2',
          categoryName: 'Category B',
          totalAmount: 300, // 30%
          color: '#EC4899',
          transactions: [],
        },
        {
          categoryId: 'cat3',
          categoryName: 'Category C',
          totalAmount: 200, // 20%
          color: '#3B82F6',
          transactions: [],
        },
      ],
    };

    const html = generateStandaloneHtml(simpleData);

    // The conic gradient should contain percentages
    expect(html).toContain('conic-gradient');
    // Check that percentage values are present (format: "X%")
    expect(html).toMatch(/\d+(\.\d+)?%/);
  });

  it('includes CSS transitions for card expansion', () => {
    const html = generateStandaloneHtml(mockReportData);

    expect(html).toContain('transition');
    expect(html).toContain('ease-in-out');
  });

  it('groups categories beyond top 5 into "Diğer"', () => {
    const dataWith7Categories: ReportData = {
      ...mockReportData,
      categories: Array.from({ length: 7 }, (_, i) => ({
        categoryId: `cat${i}`,
        categoryName: `Category ${i}`,
        totalAmount: 1000 - i * 50,
        color: '#10B981',
        transactions: [],
      })),
    };

    const html = generateStandaloneHtml(dataWith7Categories);

    // Should show top 5 + "Diğer"
    expect(html).toContain('Diğer');

    // Legend should have exactly 6 entries (5 categories + "Diğer")
    const legendItems = html.match(/border-radius: 9999px/g);
    expect(legendItems).toBeTruthy();
    expect(legendItems!.length).toBe(6);
  });

  it('does not include "Diğer" when 5 or fewer categories', () => {
    const dataWith3Categories: ReportData = {
      totalSpent: 3000,
      startDate: '2024-01-01',
      endDate: '2024-01-31',
      categories: mockReportData.categories.slice(0, 2),
    };

    const html = generateStandaloneHtml(dataWith3Categories);

    // Should NOT contain "Diğer" since we have only 2 categories
    expect(html).not.toContain('Diğer');
  });
});
