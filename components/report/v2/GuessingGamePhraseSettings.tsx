import React, { useState } from 'react';
import {
  DEFAULT_GAME_PHRASES,
  GAME_PHRASE_GROUPS,
  loadGamePhrases,
  resetGamePhrases,
  saveGamePhrases,
} from './gamePhrases';
import type { GamePhraseKey, GamePhrases } from './gamePhrases';

const asDrafts = (phrases: GamePhrases): Record<GamePhraseKey, string> =>
  Object.fromEntries(
    GAME_PHRASE_GROUPS.map(({ id }) => [id, phrases[id].join('\n')]),
  ) as Record<GamePhraseKey, string>;

export const GuessingGamePhraseSettings: React.FC = () => {
  const [drafts, setDrafts] = useState(() => asDrafts(loadGamePhrases()));

  const update = (id: GamePhraseKey, value: string) => {
    const nextDrafts = { ...drafts, [id]: value };
    setDrafts(nextDrafts);
    saveGamePhrases(
      Object.fromEntries(
        GAME_PHRASE_GROUPS.map(({ id: group }) => [
          group,
          [nextDrafts[group]],
        ]),
      ) as GamePhrases,
    );
  };

  const reset = () => {
    resetGamePhrases();
    setDrafts(asDrafts(DEFAULT_GAME_PHRASES));
  };

  return (
    <section className='ht2-card ht2-phrase-settings'>
      <h2>Tahmin oyunu sözleri</h2>
      <p className='ht2-muted'>
        Her kutuya birkaç seçenek yaz. Kedi sonuçlarda birini seçsin.
      </p>
      {GAME_PHRASE_GROUPS.map(({ id, label }) => (
        <label className='ht2-phrase-field' key={id} htmlFor={`phrase-${id}`}>
          <span>{label}</span>
          <textarea
            id={`phrase-${id}`}
            rows={3}
            maxLength={1200}
            value={drafts[id]}
            onChange={(event) => update(id, event.target.value)}
            aria-describedby='ht2-phrase-hint'
          />
        </label>
      ))}
      <p className='ht2-muted' id='ht2-phrase-hint'>
        Her satır ayrı bir seçenek. Bu sözler yalnızca bu cihazdaki tarayıcıda
        saklanır.
      </p>
      <button className='ht2-button' type='button' onClick={reset}>
        Varsayılan sözlere dön
      </button>
    </section>
  );
};
