/** Accept Turkish grouping and either comma or ungrouped decimal input. */
export const parseGuessAmount = (input: string): number | null => {
  const value = input.trim().replace(/\s/g, '');
  const turkish = /^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/.test(value);
  const decimal = /^\d+(?:\.\d{1,2})?$/.test(value);
  if (!turkish && !decimal) return null;
  const parsed = Number(
    turkish ? value.replace(/\./g, '').replace(',', '.') : value,
  );
  return Number.isFinite(parsed) && parsed <= 1e12 ? parsed : null;
};

export const scoreGuess = (guess: number, actual: number) => {
  if (
    !Number.isFinite(guess) || !Number.isFinite(actual) || guess < 0 ||
    actual < 0
  ) {
    throw new Error('Tahmin ve harcama sıfır veya daha büyük olmalı.');
  }
  const difference = Math.round((guess - actual) * 100) / 100;
  const errorPercent = actual === 0
    ? (guess === 0 ? 0 : null)
    : Math.abs(difference) / actual * 100;
  const accuracy = errorPercent === null ? 0 : Math.max(0, 100 - errorPercent);
  const stars = errorPercent !== null && errorPercent <= 5
    ? 3
    : errorPercent !== null && errorPercent <= 15
    ? 2
    : errorPercent !== null && errorPercent <= 30
    ? 1
    : 0;
  const title = difference === 0
    ? 'Tam isabet!'
    : stars === 3
    ? 'Pati kadar fark!'
    : stars === 2
    ? 'Çok yaklaştın!'
    : stars === 1
    ? 'İyi bir başlangıç!'
    : 'Kedi bile şaşırdı!';
  const message = stars >= 2
    ? 'Harcama hafızan oldukça güçlü. Yeni bir tur atalım mı?'
    : 'Bu tur bir keşifti. Başka bir ayla hafızanı yokla!';
  return { difference, errorPercent, accuracy, stars, title, message };
};

export const monthRange = (month: string, today = new Date()) => {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new Error('Geçerli bir ay seç.');
  }
  const [year, number] = month.split('-').map(Number);
  const current = `${today.getFullYear()}-${
    String(today.getMonth() + 1).padStart(2, '0')
  }`;
  if (year < 2000 || month > current) {
    throw new Error('Gelecekteki bir ay için tahmin yapılamaz.');
  }
  const day = month === current
    ? today.getDate()
    : new Date(year, number, 0).getDate();
  return {
    start: `${month}-01`,
    end: `${month}-${String(day).padStart(2, '0')}`,
    partial: month === current,
  };
};
