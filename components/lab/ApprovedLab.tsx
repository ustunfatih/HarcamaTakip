import { I18nProvider } from 'react-aria-components';
import type { ReportData } from '../../types';
import { Card, type Expense } from './ChartLab';
import { InstallmentFinishMap, RecurringPriceWatch, SpendChangeBridge } from './ApprovedLabCharts';
import { ReportShortcuts, StatementDatePicker, type LabReviewControls } from './ApprovedLabControls';
import { RecipientPreview, RefundBreakdown, ReportDataChecks } from './ApprovedLabDetails';
import './approved-lab.css';

export default function ApprovedLab({
  report, expenses, controls, sampleHistory,
}: { report: ReportData; expenses: Expense[]; controls: LabReviewControls; sampleHistory?: Expense[] }) {
  const symbol = report.currencySymbol || '₺';

  return (
    <I18nProvider locale='tr-TR'>
      <section className='lab-review-section' aria-labelledby='lab-beta-title'>
        <div className='ht2-page-heading'>
          <h1 id='lab-beta-title'>Beta denemeleri</h1>
          <p className='lab-intro'>Seçili raporu ve planlı ödemeleri yeni görünümlerde incele.</p>
        </div>
        <div className='lab-grid'>
          <Card index={64} title='Harcama farkı' source='Recharts · Köprü grafik'
            idea='Eşit süreli iki dönemin farkını kategorilere ayırır. Bir adım seçerek iki tutarı incele.'>
            <SpendChangeBridge comparison={report.labSpendComparison} symbol={symbol} />
          </Card>
          <Card index={65} title='Ekstre aralığı' source='React Aria · Tarih seçici'
            idea='Ekstreyi seç veya kendi tarih aralığını gir. Uygula düğmesi raporu seçilen profille yeniler.'>
            <StatementDatePicker report={report} controls={controls} />
          </Card>
          <Card index={66} title='Taksit bitiş haritası' source='Ledger · Aylık ödeme planı'
            idea='Planlı taksitleri altı aya yayar. “Son taksit” veya örneğin “Taksit 3/3” yazan tarihli tek seferlik kayıtlar bitişi işaretler.'>
            <InstallmentFinishMap months={report.futurePaymentsByMonth} symbol={symbol} />
          </Card>
          <Card index={67} title='Düzenli ödeme takibi' source='Recharts · Sparkline'
            idea='Aynı hesap ve kategoride düzenli görülen ödemelerin son tutarlarını karşılaştırır.'>
            <RecurringPriceWatch report={report} inRange={expenses} symbol={symbol} sampleHistory={sampleHistory} />
          </Card>
          <Card index={68} title='Paylaşım önizlemesi' source='React Aria · Anahtar'
            idea='Özetin içinde yer alacak alanları gösterir. Satıcı toplamlarını dahil edip sonucu incele.'>
            <RecipientPreview report={report} symbol={symbol} />
          </Card>
          <Card index={69} title='Rapor kısayolları' source='React Aria · Komut menüsü'
            idea='Raporlar ve dönemler arasında klavyeyle veya dokunarak geçiş yap.'>
            <ReportShortcuts controls={controls} />
          </Card>
          <Card index={70} title='Raporun veri kontrolleri' source='React Aria · Ayrıntı paneli'
            idea='Kaynak verinin ne zaman alındığını ve raporun hangi tutarlılık kontrollerinden geçtiğini gösterir.'>
            <ReportDataChecks report={report} symbol={symbol} />
          </Card>
          <Card index={71} title='İade dökümü' source='React Aria · Sekmeler'
            idea='Açık iade kategorisi veya #iade ve #refund etiketli girişler düşülür. Diğer girişleri ayrı sekmede incele.'>
            <RefundBreakdown report={report} symbol={symbol} />
          </Card>
        </div>
      </section>
    </I18nProvider>
  );
}
