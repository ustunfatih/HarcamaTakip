import { ReportParityPlaceholder } from '@/src/components/report-parity-placeholder';

export default function FutureScreen() {
  return (
    <ReportParityPlaceholder
      body="Web uygulamasındaki zamanlanmış işlem ve nakit akışı görünümü iPhone için ayrı bir ekrana taşınacak."
      iconName="clock.fill"
      items={[
        'Önümüzdeki 3, 6 ve 12 ay aralığı seçimi',
        'Aylık toplam ve nakit akışı grafiği',
        'Yaklaşan 30 gün işlem listesi',
        'Tekrarlayan ve tek seferlik ödeme ayrımı',
      ]}
      kicker="Gelecek"
      title="Planlanan ödemeler ve yaklaşan nakit çıkışı"
    />
  );
}
