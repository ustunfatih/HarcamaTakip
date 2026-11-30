import { useMemo, useState } from 'react';
import { Button, Disclosure, DisclosurePanel, Heading, Switch, Tab, TabList, TabPanel, Tabs } from 'react-aria-components';
import { ChevronDown, CircleAlert, CircleCheck } from 'lucide-react';
import type { InflowItem, ReportData } from '../../types';
import { compressData, decompressData } from '../../utils';
import { parseCalendarDateKey } from '../../utils/scheduledDate.js';
import { dayLabel } from './ChartLab';
import { formatLabMoney as money, formatLabRange } from './approvedLabFormat';

const WEEKDAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'] as const;
const FETCHED_AT = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });

export function RecipientPreview({ report, symbol }: { report: ReportData; symbol: string }) {
  const [showMerchants, setShowMerchants] = useState(false);
  const preview = useMemo(() => decompressData(compressData(report, { summaryOnly: !showMerchants })), [report, showMerchants]);
  const previewSymbol = preview?.currencySymbol || symbol;
  const days = preview?.dayOfWeekStats;

  return (
    <div className='lab-review-stack'>
      <Switch isSelected={showMerchants} onChange={setShowMerchants} className='lab-review-switch'>
        <span className='lab-review-switch-track' aria-hidden='true' />
        Satıcı toplamları
      </Switch>
      {preview ? (
        <div className='lab-review-paper'>
          <div className='lab-review-hero'>
            <div>
              <p className='lab-review-muted'>{formatLabRange(preview.startDate, preview.endDate)}{preview.currencyCode ? ' · ' + preview.currencyCode : ''}</p>
              <strong className='lab-review-number'>{money(preview.totalSpent, previewSymbol)}</strong>
            </div>
            <span className='lab-review-badge'>{showMerchants ? 'Satıcılı özet' : 'Özet'}</span>
          </div>
          <ul className='lab-review-share-list' aria-label='Paylaşılan kategoriler'>
            {preview.categories.map((category, index) => (
              <li key={report.categories[index]?.categoryId ?? index}>
                <div className='lab-review-value-row'>
                  <span>{category.categoryName}</span>
                  <strong className='lab-review-money'>{money(category.totalAmount, previewSymbol)}</strong>
                </div>
                {showMerchants && category.transactions.length ? (
                  <details className='lab-review-disclosure'>
                    <summary>{category.categoryName} satıcıları</summary>
                    <dl className='lab-review-list'>
                      {category.transactions.map((merchant) => (
                        <div key={merchant.payee_name}>
                          <dt>{merchant.payee_name}</dt><dd className='lab-review-money'>{money(-merchant.amount / 1000, previewSymbol)}</dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                ) : null}
              </li>
            ))}
          </ul>
          {days?.length === 7 ? (
            <details className='lab-review-disclosure'>
              <summary>Haftanın günlerine göre toplam</summary>
              <dl className='lab-review-list'>
                {[1, 2, 3, 4, 5, 6, 0].map((index) => (
                  <div key={index}><dt>{WEEKDAYS[index]}</dt>
                    <dd className='lab-review-money'>{money(days[index], previewSymbol)}</dd></div>
                ))}
              </dl>
            </details>
          ) : null}
        </div>
      ) : <p className='lab-review-empty'>Bu rapor için önizleme oluşturulamadı.</p>}
      <p className='lab-review-muted' role='status'>
        {showMerchants ? 'Kategori başına en çok 10 satıcının toplamı dahil.' : 'Kategori ve hafta günü toplamları dahil.'}
      </p>
    </div>
  );
}

export function ReportDataChecks({ report, symbol }: { report: ReportData; symbol: string }) {
  const quality = report.dataQuality;
  const sync = report.syncMetadata;
  const parsedAt = sync?.sourceDataFetchedAt ? new Date(sync.sourceDataFetchedAt) : null;
  const fetchedAt = parsedAt && Number.isFinite(parsedAt.getTime()) ? FETCHED_AT.format(parsedAt) : null;
  const consistent = quality?.internallyConsistent;
  const stale = sync?.sourceIsStale;
  const tone = consistent === false ? 'negative' : !fetchedAt || stale || consistent === undefined ? 'warning' : 'positive';
  const headline = consistent === false ? 'Rapor kontrol edilmeli' :
    !fetchedAt ? 'Kaynak zamanı doğrulanamadı' :
    stale ? 'Önbellekteki veri' : consistent ? 'Kaynak güncel, toplamlar tutarlı' : 'Kaynak güncel';
  const StatusIcon = tone === 'positive' ? CircleCheck : CircleAlert;
  const difference = quality && Math.abs(quality.categoryExpenseDifference);

  return (
    <div className='lab-review-stack'>
      <div className='lab-review-signal' data-tone={tone}>
        <StatusIcon size={19} aria-hidden='true' />
        <div><strong>{headline}</strong><p>{fetchedAt ? 'Son YNAB alımı · ' + fetchedAt : 'Son YNAB alımı için zaman bilgisi yok.'}</p></div>
      </div>
      <Disclosure defaultExpanded={consistent === false} className='lab-review-disclosure'>
        <Heading className='lab-review-disclosure-heading'>
          <Button slot='trigger' className='lab-review-trigger'>Kontrol ayrıntıları <ChevronDown size={16} aria-hidden='true' /></Button>
        </Heading>
        <DisclosurePanel>
          {quality ? (
            <dl className='lab-review-list'>
              <div><dt>Kategori ve gider toplamı</dt><dd>{difference && difference > 0.001 ? money(difference, symbol) + ' fark' : 'Eşleşiyor'}</dd></div>
              <div><dt>Tekrarlanan işlem kimliği</dt><dd>{quality.duplicateTransactionIds}</dd></div>
              <div><dt>Kategorisi eksik gider</dt><dd>{quality.uncategorizedExpenseCount}</dd></div>
              <div><dt>Tarihi eksik gider</dt><dd>{quality.undatedExpenseCount}</dd></div>
            </dl>
          ) : <p className='lab-review-muted'>Bu raporda tutar ve işlem kontrolleri henüz yok.</p>}
        </DisclosurePanel>
      </Disclosure>
    </div>
  );
}

function InflowList({ items, symbol, empty }: { items: InflowItem[]; symbol: string; empty: string }) {
  return items.length ? (
    <ul className='lab-review-inflows'>
      {items.map((item, index) => (
        <li key={item.id + '-' + index} className='lab-review-value-row'>
          <div>
            <strong>{item.payee}</strong>
            <p className='lab-review-muted'>
              {parseCalendarDateKey(item.date) ? dayLabel(item.date) + ' · ' : ''}
              {item.refundEvidence === 'memo' ? 'İade etiketi' : item.refundEvidence === 'category' ? 'İade kategorisi' : item.category || 'Türü belirsiz'}
            </p>
          </div>
          <strong className='lab-review-money'>+{money(item.amount, symbol)}</strong>
        </li>
      ))}
    </ul>
  ) : <p className='lab-review-empty'>{empty}</p>;
}

export function RefundBreakdown({ report, symbol }: { report: ReportData; symbol: string }) {
  const inflows = (report.inflows ?? []).filter((item) => Number.isFinite(item.amount) && item.amount > 0);
  const tagged = inflows.filter((item) => item.refundEvidence);
  const uncertain = inflows.filter((item) => !item.refundEvidence);
  const refundTotal = Math.round(tagged.reduce((sum, item) => sum + item.amount * 1000, 0)) / 1000;
  const net = Math.round((report.totalSpent - refundTotal) * 1000) / 1000;

  return (
    <div className='lab-review-stack'>
      <div>
        <p className='lab-review-muted'>İşaretli iadeler sonrası harcama</p>
        <strong className='lab-review-number'>{money(net, symbol)}</strong>
      </div>
      <dl className='lab-review-list lab-review-refund-totals'>
        <div><dt>Brüt harcama</dt><dd className='lab-review-money'>{money(report.totalSpent, symbol)}</dd></div>
        <div><dt>İşaretli iadeler</dt><dd className='lab-review-money' data-tone='positive'>{money(-refundTotal, symbol)}</dd></div>
      </dl>
      <Tabs className='lab-review-tabs'>
        <TabList aria-label='Para girişleri' className='lab-review-options'>
          <Tab id='tagged'>İşaretli iadeler</Tab>
          <Tab id='uncertain'>Belirsiz girişler</Tab>
        </TabList>
        <TabPanel id='tagged'>
          <InflowList items={tagged} symbol={symbol} empty='Bu dönemde açıkça iade olarak işaretlenmiş giriş yok.' />
        </TabPanel>
        <TabPanel id='uncertain'>
          <InflowList items={uncertain} symbol={symbol} empty='Bu dönemde inceleme bekleyen para girişi yok.' />
        </TabPanel>
      </Tabs>
    </div>
  );
}
