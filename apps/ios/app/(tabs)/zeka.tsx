import { ReportParityPlaceholder } from '@/src/components/report-parity-placeholder';

export default function IntelligenceScreen() {
  return (
    <ReportParityPlaceholder
      body="Yapay Zeka sekmesi sunucu destekli özet, soru-cevap ve kategori derin analizleriyle iOS tarafında yeniden kurulacak."
      iconName="sparkles"
      items={[
        'Türkçe dönem özeti ve öneriler',
        'Kategori bazlı derin analiz',
        'Kullanıcı sorusu yanıtlama',
        'AI çalışmadığında deterministik yedek özet',
      ]}
      kicker="Zeka"
      title="Raporu yorumlayan yardımcı katman"
    />
  );
}
