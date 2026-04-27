import { ReportParityPlaceholder } from '@/src/components/report-parity-placeholder';

export default function AnalysisScreen() {
  return (
    <ReportParityPlaceholder
      body="Deneysel sekmesindeki tahmin, anomali, abonelik, bütçe ve öneri modülleri parça parça native kartlara dönüşecek."
      iconName="testtube.2"
      items={[
        'Harcama tahmini ve dönem sonu projeksiyonu',
        'Anomali, uyarı ve risk merkezi',
        'Abonelik ve fatura merkezi',
        'Satıcı zekası, kurallar ve tasarruf önerileri',
      ]}
      kicker="Analiz"
      title="Derin finans sinyalleri için çalışma alanı"
    />
  );
}
