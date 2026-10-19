import React from 'react';
import type { GameMood } from './gamePhrases';

/** A small, original mascot. The expression follows the round, never the amount spent. */
export const CatMascot: React.FC<{ mood?: 'curious' | GameMood }> =
  ({ mood = 'curious' }) => (
    <svg
      className={`ht2-cat ht2-cat-${mood}`}
      viewBox='0 0 240 200'
      role='img'
      aria-label={{
        curious: 'Meraklı tahmin kedisi',
        laughing: 'Kahkahalar atan tahmin kedisi',
        happy: 'Mutlu tahmin kedisi',
        sad: 'Üzgün tahmin kedisi',
        angry: 'Şaşkınlıkla kızan tahmin kedisi',
      }[mood]}
    >
      <ellipse
        cx='120'
        cy='184'
        rx='67'
        ry='9'
        fill='currentColor'
        opacity='.08'
      />
      <path
        d='M174 164 Q225 171 211 131 Q202 114 193 132'
        fill='none'
        stroke='#d99e65'
        strokeWidth='17'
        strokeLinecap='round'
      />
      <path
        d='M75 151 Q73 111 120 109 Q166 112 164 164 Q148 187 83 173Z'
        fill='#efbe87'
      />
      <path d='M99 153 Q119 132 140 155 L145 175 L96 175Z' fill='#fff0d5' />
      <path
        d='M60 85 L56 27 Q57 17 68 24 L100 47 Q120 40 145 48 L177 23 Q186 17 184 32 L180 91 Q193 137 121 144 Q50 137 60 85Z'
        fill='#efbe87'
        stroke='#704937'
        strokeWidth='3'
        strokeLinejoin='round'
      />
      <path d='M65 37 L70 69 L88 51Z M174 37 L153 52 L175 67Z' fill='#dc8e87' />
      <path
        d='M104 45 L111 64 M124 44 L124 63 M143 47 L137 65'
        stroke='#d99e65'
        strokeWidth='7'
        strokeLinecap='round'
      />
      <ellipse cx='87' cy='112' rx='12' ry='7' fill='#dc8e87' opacity='.55' />
      <ellipse cx='155' cy='112' rx='12' ry='7' fill='#dc8e87' opacity='.55' />
      {mood === 'laughing'
        ? (
          <path
            d='M82 96 Q91 82 100 96 M140 96 Q149 82 158 96'
            fill='none'
            stroke='#493e39'
            strokeWidth='5'
            strokeLinecap='round'
          />
        )
        : mood === 'sad'
        ? (
          <g>
            <path
              d='M82 89 Q91 96 100 91 M140 91 Q149 96 158 89'
              fill='none'
              stroke='#493e39'
              strokeWidth='4'
              strokeLinecap='round'
            />
            <ellipse cx='92' cy='98' rx='5' ry='7' fill='#493e39' />
            <ellipse cx='150' cy='98' rx='5' ry='7' fill='#493e39' />
          </g>
        )
        : mood === 'angry'
        ? (
          <g>
            <path
              d='M82 91 L100 98 M140 98 L158 91'
              fill='none'
              stroke='#493e39'
              strokeWidth='5'
              strokeLinecap='round'
            />
            <ellipse cx='92' cy='101' rx='5' ry='6' fill='#493e39' />
            <ellipse cx='150' cy='101' rx='5' ry='6' fill='#493e39' />
          </g>
        )
        : (
          <g fill='#493e39'>
            <ellipse cx='92' cy='95' rx='5' ry='8' />
            <ellipse cx='150' cy='95' rx='5' ry='8' />
          </g>
        )}
      <path d='M116 107 Q121 103 126 107 L121 112Z' fill='#704937' />
      <path
        d={mood === 'happy'
          ? 'M110 119 Q121 130 133 119'
          : mood === 'laughing'
          ? 'M109 117 Q121 140 134 117 Q133 136 121 135 Q110 134 109 117Z'
          : mood === 'sad'
          ? 'M110 126 Q121 114 133 126'
          : mood === 'angry'
          ? 'M110 127 Q121 117 133 127'
          : 'M110 119 Q116 124 121 115 Q126 124 133 119'}
        fill={mood === 'laughing' ? '#704937' : 'none'}
        stroke='#704937'
        strokeWidth='2.5'
        strokeLinecap='round'
      />
      {mood === 'laughing'
        ? <path d='M116 127 Q121 132 127 127 Q125 135 121 135 Q117 134 116 127Z' fill='#e8888c' />
        : null}
      {mood === 'sad'
        ? <path d='M153 108 Q146 119 153 122 Q160 119 153 108Z' fill='#83c9e6' />
        : null}
      <path
        d='M75 112 L45 105 M75 120 L44 122 M165 112 L195 105 M165 120 L196 122'
        stroke='#704937'
        strokeWidth='2'
        strokeLinecap='round'
      />
      <ellipse
        cx='87'
        cy='166'
        rx='17'
        ry='11'
        fill='#efbe87'
        stroke='#d99e65'
        strokeWidth='2'
      />
      <ellipse
        cx='155'
        cy='166'
        rx='17'
        ry='11'
        fill='#efbe87'
        stroke='#d99e65'
        strokeWidth='2'
      />
      <g className='ht2-cat-sparkles' fill='var(--theme-accent-2)'>
        <path d='M27 64 L31 74 L41 78 L31 82 L27 93 L23 82 L13 78 L23 74Z' />
        <path d='M208 35 L211 42 L218 45 L211 48 L208 55 L205 48 L198 45 L205 42Z' />
      </g>
    </svg>
  );
