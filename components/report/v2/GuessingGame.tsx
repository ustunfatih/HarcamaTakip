import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, RotateCcw, Star, Trophy } from 'lucide-react';
import { YNABService } from '../../../services/ynabService';
import {
  applyMerchantRules,
  loadMerchantRules,
} from '../../../utils/merchantRules';
import { formatCurrency } from '../../../utils';
import Loader from '../../ui/Loader';
import { CatMascot } from './CatMascot';
import { monthRange, parseGuessAmount, scoreGuess } from './gameLogic';
import { summarizeGameSpending } from './gameSpending';
import { chooseGamePhrase } from './gamePhrases';

interface GuessingGameProps {
  budgetId: string;
  accountId: string;
  flag: string;
  personLabel: string;
  currencySymbol: string;
  onSelectPerson: () => void;
}

export const GuessingGame: React.FC<GuessingGameProps> = (
  { budgetId, accountId, flag, personLabel, currencySymbol, onSelectPerson },
) => {
  const [month, setMonth] = useState(() => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - 1);
    return `${date.getFullYear()}-${
      String(date.getMonth() + 1).padStart(2, '0')
    }`;
  });
  const [scope, setScope] = useState('total');
  const [categoryId, setCategoryId] = useState('');
  const [guess, setGuess] = useState('');
  const [attempt, setAttempt] = useState<number | null>(null);
  const [resultMessage, setResultMessage] = useState('');
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState('');
  const [validation, setValidation] = useState('');
  const [data, setData] = useState<
    ReturnType<typeof summarizeGameSpending> | null
  >(null);
  const [stale, setStale] = useState(false);
  const [loadedMonth, setLoadedMonth] = useState<string | null>(null);
  const now = new Date();
  const maxMonth = `${now.getFullYear()}-${
    String(now.getMonth() + 1).padStart(2, '0')
  }`;
  const range = useMemo(() => {
    try {
      return monthRange(month);
    } catch {
      return null;
    }
  }, [month]);

  useEffect(() => {
    setAttempt(null);
    setResultMessage('');
    setGuess('');
    setData(null);
    setLoadedMonth(null);
    setError('');
    setValidation('');
    setCategoryId('');
    if (!flag || !range) return;
    const controller = new AbortController();
    const service = new YNABService();
    service.getTransactions(budgetId, accountId, range.start, range.end, flag, {
      signal: controller.signal,
    })
      .then((transactions) => {
        if (controller.signal.aborted) return;
        setData(
          summarizeGameSpending(
            applyMerchantRules(transactions, loadMerchantRules()),
          ),
        );
        setLoadedMonth(month);
        setStale(service.servedStaleData);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'Bu ayın verileri yüklenemedi.',
          );
        }
      });
    return () => controller.abort();
  }, [accountId, budgetId, flag, month, range, retry]);

  const selectedCategory = data?.categories.find((category) =>
    category.id === categoryId
  );
  const actual = loadedMonth === month
    ? (scope === 'total' ? data?.total : selectedCategory?.amount)
    : undefined;
  const result = attempt !== null && actual !== undefined
    ? scoreGuess(attempt, actual)
    : null;
  const clearRound = () => {
    setAttempt(null);
    setResultMessage('');
    setGuess('');
    setValidation('');
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = parseGuessAmount(guess);
    if (parsed === null) {
      setValidation('Sıfır ya da daha büyük bir tutar yaz bakalım.');
      return;
    }
    if (actual === undefined) {
      setValidation('Önce bir kategori seçelim.');
      return;
    }
    setValidation('');
    setResultMessage(chooseGamePhrase(scoreGuess(parsed, actual).phraseKey));
    setAttempt(parsed);
  };

  return (
    <section className='ht2-game' aria-label='Harcama tahmin oyunu'>
      <div className='ht2-game-scene'>
        <span className='ht2-game-badge'>
          <Star size={14} aria-hidden='true' /> TAHMİN PATİLERİ
        </span>
        <CatMascot mood={result?.mood || 'curious'} />
        <h1>{result ? result.title : 'Bakalım, aklında kalmış mı?'}</h1>
        <p>
          {result
            ? resultMessage
            : 'Bir ay seç, tahminini yap. Bakalım bu ay cüzdan nasılmış!'}
        </p>
      </div>
      {!flag
        ? (
          <div className='ht2-game-card'>
            <h2>Bu tur kimin?</h2>
            <p>Önce kendi profilini seçelim, sonra başlayalım.</p>
            <button className='ht2-play' onClick={onSelectPerson}>
              Profilimi seç <ArrowRight size={18} />
            </button>
          </div>
        )
        : result && actual !== undefined
        ? (
          <div className='ht2-game-card ht2-result' aria-live='polite'>
            <div
              className='ht2-stars'
              aria-label={`${result.stars} / 3 yıldız`}
            >
              {[1, 2, 3].map((star) => (
                <Star
                  key={star}
                  size={38}
                  fill={star <= result.stars ? 'currentColor' : 'none'}
                  style={{ opacity: star <= result.stars ? 1 : .24 }}
                />
              ))}
            </div>
            <p className='ht2-eyebrow'>
              {personLabel} ·{' '}
              {new Date(`${month}-01T12:00:00`).toLocaleDateString('tr-TR', {
                month: 'long',
                year: 'numeric',
              })} ·{' '}
              {scope === 'total' ? 'Toplam harcama' : selectedCategory?.name}
            </p>
            <div className='ht2-result-score'>
              <Trophy size={24} aria-hidden='true' />{' '}
              {result.errorPercent === null
                ? 'Bu ay harcama yokmuş!'
                : `Tahminin %${Math.round(result.accuracy)} yakın!`}
            </div>
            <div className='ht2-result-pair'>
              <div>
                <span>Senin tahminin</span>
                <strong>{formatCurrency(attempt!, currencySymbol)}</strong>
              </div>
              <div>
                <span>Gerçekte harcanan</span>
                <strong>{formatCurrency(actual, currencySymbol)}</strong>
              </div>
            </div>
            <p>
              {result.difference === 0
                ? 'Kuruşu kuruşuna bildin.'
                : result.difference > 0
                ? `Biraz yüksekten uçmuşsun; gerçekte ${
                  formatCurrency(Math.abs(result.difference), currencySymbol)
                } daha az harcanmış.`
                : `Gerçekte tahmininden ${
                  formatCurrency(Math.abs(result.difference), currencySymbol)
                } daha fazla gitmiş!`}
            </p>
            <p className='ht2-muted'>
              {result.errorPercent === null
                ? 'Sıfır harcamada yüzde hesabı olmaz; kedi de buna biraz şaşırdı.'
                : `Gerçek tutardan %${
                  result.errorPercent.toLocaleString('tr-TR', {
                    maximumFractionDigits: 1,
                  })
                }`}
            </p>
            {range?.partial
              ? (
                <p className='ht2-muted'>
                  Devam eden ay · {range.end} tarihine kadar
                </p>
              )
              : null}
            <button className='ht2-play' onClick={clearRound}>
              <RotateCcw size={18} /> Bir tur daha
            </button>
          </div>
        )
        : (
          <form className='ht2-game-card' onSubmit={submit}>
            <div className='ht2-round-heading'>
              <span className='ht2-round-token'>?</span>
              <div>
                <h2>Gizli tutarı bul</h2>
                <p>{personLabel} için oynuyorsun</p>
              </div>
            </div>
            <label htmlFor='guess-month'>Hangi ayı hatırlayalım?</label>
            <input
              id='guess-month'
              type='month'
              min='2000-01'
              max={maxMonth}
              value={month}
              onChange={(event) => {
                setMonth(event.target.value);
                clearRound();
              }}
              required
            />
            {!range
              ? (
                <p role='alert'>
                  Geçerli bir geçmiş ay veya içinde bulunduğumuz ayı seç.
                </p>
              )
              : range.partial
              ? (
                <p className='ht2-muted'>
                  Bu ay daha bitmedi; bugüne kadar gideni tahmin et.
                </p>
              )
              : null}
            <fieldset>
              <legend>Ne kadar gitmiş dersin?</legend>
              <div className='ht2-choice'>
                <button
                  type='button'
                  aria-pressed={scope === 'total'}
                  onClick={() => {
                    setScope('total');
                    clearRound();
                  }}
                >
                  Bu ay toplam ne gitmiş?
                </button>
                <button
                  type='button'
                  aria-pressed={scope === 'category'}
                  onClick={() => {
                    setScope('category');
                    clearRound();
                  }}
                >
                  Bir kategori
                </button>
              </div>
            </fieldset>
            {scope === 'category'
              ? (
                <>
                  <label htmlFor='guess-category'>Hangi kategori?</label>
                  <select
                    id='guess-category'
                    value={categoryId}
                    onChange={(event) => {
                      setCategoryId(event.target.value);
                      clearRound();
                    }}
                    disabled={!data}
                  >
                    <option value=''>Kategori seç</option>
                    {data?.categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  {data?.categories.length === 0
                    ? (
                      <p className='ht2-muted'>
                        Bu ay kategoriler bomboşmuş. Toplam harcamada sıfırı
                        deneyelim mi?
                      </p>
                    )
                    : null}
                </>
              )
              : null}
            {error
              ? (
                <div role='alert'>
                  <p>{error}</p>
                  <button
                    type='button'
                    className='ht2-button'
                    onClick={() => setRetry((value) => value + 1)}
                  >
                    Tekrar dene
                  </button>
                </div>
              )
              : !data && range
              ? (
                <div className='ht2-game-loading'>
                  <Loader size={28} />
                  <span>Gizli tutar hazırlanıyor…</span>
                </div>
              )
              : data?.total === 0
              ? (
                <p className='ht2-muted'>
                  Bu ay hiç harcama olmamış. İstersen toplam için sıfırı tahmin
                  et; bakalım!
                </p>
              )
              : null}
            <label htmlFor='guess-amount'>
              Sence ne kadar? ({currencySymbol})
            </label>
            <input
              id='guess-amount'
              className='ht2-guess-input'
              type='text'
              inputMode='decimal'
              autoComplete='off'
              placeholder='Örn. 45.000'
              value={guess}
              onChange={(event) => setGuess(event.target.value)}
              aria-describedby={validation ? 'guess-validation' : undefined}
            />
            {validation
              ? <p id='guess-validation' role='alert'>{validation}</p>
              : null}
            <button
              className='ht2-play'
              type='submit'
              disabled={!data || loadedMonth !== month || !range ||
                (scope === 'category' && !selectedCategory)}
            >
              Cevabı gör <ArrowRight size={19} />
            </button>
            <p className='ht2-game-hint'>
              3 yıldız: en fazla %5 hata · 2 yıldız: %15 · 1 yıldız: %30
            </p>
          </form>
        )}
      {stale && data
        ? (
          <p className='ht2-muted'>
            Son kaydedilen veriler kullanılıyor; yeni işlemler henüz dahil
            olmayabilir.
          </p>
        )
        : null}
    </section>
  );
};
