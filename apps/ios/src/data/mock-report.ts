import { MobileReportBootstrap } from '@/src/types/mobile';

export const mockReportBootstrap: MobileReportBootstrap = {
  session: {
    userId: 'fatih',
    displayName: 'Fatih',
    tenantKey: 'family-budget',
    defaultBudgetId: 'primary',
    roles: ['owner'],
  },
  periodLabel: 'Bu ay',
  lastSyncedAtLabel: 'Demo veri · canlı bağlantı için Ayarlar ekranında token kaydedin',
  metrics: [
    { label: 'Aylık harcama', value: '48.250 TL', detail: 'Önceki aralığa göre +8%', tone: 'blue' },
    { label: 'Günlük ortalama', value: '1.930 TL', detail: '25 günlük seçili aralık', tone: 'green' },
    { label: 'İşlem', value: '186', detail: 'En büyük kategori: Market', tone: 'amber' },
  ],
  comparison: {
    title: 'Aylık kümülatif',
    subtitle: 'Bu ay vs geçen ay',
    currentLabel: 'Bu ay',
    previousLabel: 'Geçen ay',
    currentTotal: '48.250 TL',
    previousTotal: '44.700 TL',
    deltaLabel: '3.550 TL daha fazla',
    deltaTone: 'bad',
    points: Array.from({ length: 31 }, (_, index) => {
      const day = index + 1;
      const current = day <= 25 ? Math.round((day / 25) * 48250) : null;
      const previous = Math.round((day / 31) * 44700);

      return {
        index: day,
        label: String(day),
        current,
        previous,
      };
    }),
  },
  weekdayRhythm: {
    title: 'Haftalık dağılım',
    subtitle: 'Günlere göre harcama ritmi',
    averageLabel: '6.893 TL ortalama',
    busiestDayLabel: 'Cumartesi en yoğun gün',
    points: [
      { index: 0, shortLabel: 'PAZ', fullLabel: 'Pazar', amount: '4.250 TL', amountValue: 4250, transactionCount: 11, share: 43 },
      { index: 1, shortLabel: 'PZT', fullLabel: 'Pazartesi', amount: '6.180 TL', amountValue: 6180, transactionCount: 18, share: 63 },
      { index: 2, shortLabel: 'SAL', fullLabel: 'Salı', amount: '7.420 TL', amountValue: 7420, transactionCount: 22, share: 75 },
      { index: 3, shortLabel: 'ÇAR', fullLabel: 'Çarşamba', amount: '5.760 TL', amountValue: 5760, transactionCount: 16, share: 58 },
      { index: 4, shortLabel: 'PER', fullLabel: 'Perşembe', amount: '8.240 TL', amountValue: 8240, transactionCount: 25, share: 84 },
      { index: 5, shortLabel: 'CUM', fullLabel: 'Cuma', amount: '6.730 TL', amountValue: 6730, transactionCount: 19, share: 68 },
      { index: 6, shortLabel: 'CMT', fullLabel: 'Cumartesi', amount: '9.880 TL', amountValue: 9880, transactionCount: 29, share: 100 },
    ],
  },
  categories: [
    {
      id: 'market',
      name: 'Market',
      amount: '14.900 TL',
      transactionCount: 42,
      shareLabel: '%31',
      payees: [
        { name: 'Migros', amount: '6.200 TL' },
        { name: 'CarrefourSA', amount: '4.100 TL' },
        { name: 'Macrocenter', amount: '2.450 TL' },
      ],
    },
    {
      id: 'ulasim',
      name: 'Ulaşım',
      amount: '8.450 TL',
      transactionCount: 28,
      shareLabel: '%18',
      payees: [
        { name: 'Taksi', amount: '3.300 TL' },
        { name: 'Metro', amount: '1.850 TL' },
      ],
    },
    {
      id: 'restoran',
      name: 'Restoran',
      amount: '7.820 TL',
      transactionCount: 31,
      shareLabel: '%16',
      payees: [
        { name: 'Kahve', amount: '2.120 TL' },
        { name: 'Yemek', amount: '1.960 TL' },
      ],
    },
    {
      id: 'ev',
      name: 'Ev',
      amount: '6.700 TL',
      transactionCount: 12,
      shareLabel: '%14',
      payees: [
        { name: 'IKEA', amount: '2.700 TL' },
        { name: 'Koçtaş', amount: '1.450 TL' },
      ],
    },
  ],
  focusAreas: [
    {
      title: 'Kategori kırılımı',
      body: 'En yüksek harcama alanları canlı veride tutar, işlem adedi ve pay bilgisiyle gösterilecek.',
    },
    {
      title: 'Özet akışı',
      body: 'Raporun ana göstergeleri iPhone üzerinde hızlıca okunabilecek şekilde sadeleştiriliyor.',
    },
    {
      title: 'Paylaşım hazırlığı',
      body: 'PDF ve paylaşım adımı daha sonra yerel dosya ve iOS paylaşım ekranıyla eklenecek.',
    },
  ],
};

export const fetchMockReportBootstrap = async () => {
  await new Promise((resolve) => {
    setTimeout(resolve, 450);
  });
  return mockReportBootstrap;
};
