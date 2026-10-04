export type GameMood = 'laughing' | 'happy' | 'sad' | 'angry';
export type GamePhraseKey = GameMood | 'zero';

export const GAME_PHRASE_GROUPS: {
  id: GamePhraseKey;
  label: string;
}[] = [
  { id: 'laughing', label: 'Harika tahmin' },
  { id: 'happy', label: 'Çok yakın' },
  { id: 'sad', label: 'Biraz uzak' },
  { id: 'angry', label: 'Fena şaştı' },
  { id: 'zero', label: 'Harcama sıfır' },
];

export const DEFAULT_GAME_PHRASES: Record<GamePhraseKey, string[]> = {
  laughing: [
    'Oha, kuruşu kuruşuna! Bu ayın fişlerini sen mi ezberledin?',
    'Bingo! Cüzdanın bütün sırlarını biliyorsun galiba.',
    'Nokta atışı! Kedi bile bu kadar tutturamazdı.',
  ],
  happy: [
    'Vay, bayağı yaklaşmışsın. Cüzdan hafızası çalışıyor!',
    'Az kalmıştı! Bir dahaki turda tam isabet gelir.',
    'Bunu aile grubuna yazalım, iyi bildin!',
  ],
  sad: [
    'Bu ay masraflar akılda kalmamış galiba. Bir tur daha?',
    'Biraz şaştık. Kedi de hesabı karıştırmış olabilir!',
    'Tahmin patileri kaydı ama sorun yok, yeni tur var.',
  ],
  angry: [
    'Eyvah, tahmin patileri fena kaydı! Bir daha deneyelim mi?',
    'Kedi bu tutarı hiç beklemiyordu! Başka bir ay seçelim.',
    'Aklımız başka yerdeymiş galiba, bir tur daha?',
  ],
  zero: [
    'Bu ay burada hiç harcama yokmuş; kedi bile sıfır beklemiyordu!',
    'Meğer bu ay burası bomboşmuş. Cüzdanı dinlendirmişiz.',
    'Sıfır çıktı! Bunu tahmin etmek de ayrı başarı.',
  ],
};

const STORAGE_KEY = 'harcamatakip-2.guessing-game-phrases.v1';
const MAX_MESSAGES_PER_GROUP = 8;
const MAX_MESSAGE_LENGTH = 160;

export type GamePhrases = Record<GamePhraseKey, string[]>;

const cleanMessages = (value: unknown, fallback: string[]): string[] => {
  if (typeof value !== 'string') return fallback;
  const messages = value.split('\n')
    .map((line) => line.trim().slice(0, MAX_MESSAGE_LENGTH))
    .filter(Boolean)
    .slice(0, MAX_MESSAGES_PER_GROUP);
  return messages.length ? messages : fallback;
};

export const loadGamePhrases = (): GamePhrases => {
  if (typeof window === 'undefined') return DEFAULT_GAME_PHRASES;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return DEFAULT_GAME_PHRASES;
    const parsed: unknown = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_GAME_PHRASES;
    const record = parsed as Partial<Record<GamePhraseKey, unknown>>;
    return Object.fromEntries(
      GAME_PHRASE_GROUPS.map(({ id }) => [
        id,
        cleanMessages(record[id], DEFAULT_GAME_PHRASES[id]),
      ]),
    ) as GamePhrases;
  } catch {
    return DEFAULT_GAME_PHRASES;
  }
};

export const saveGamePhrases = (phrases: GamePhrases): void => {
  if (typeof window === 'undefined') return;
  try {
    const clean = Object.fromEntries(
      GAME_PHRASE_GROUPS.map(({ id }) => [
        id,
        cleanMessages(phrases[id].join('\n'), DEFAULT_GAME_PHRASES[id]),
      ]),
    );
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Keep the game usable when local storage is unavailable.
  }
};

export const resetGamePhrases = (): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Keep the game usable when local storage is unavailable.
  }
};

export const chooseGamePhrase = (key: GamePhraseKey): string => {
  const messages = loadGamePhrases()[key];
  return messages[Math.floor(Math.random() * messages.length)];
};
