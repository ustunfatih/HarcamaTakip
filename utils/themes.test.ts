import { describe, expect, it } from '../scripts/vitest-lite.cjs';
import { PALETTES, PALETTE_IDS } from './themes';

const luminance = (hex: string) => {
  const rgb = hex.slice(1).match(/../g)!;
  return rgb.map((channel) => {
    const s = parseInt(channel, 16) / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
};
const contrast = (a: string, b: string) => {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

describe('report palette contrast', () => {
  for (const id of PALETTE_IDS) {
    it(`${id}: body, accent and pace labels work on their assigned surfaces`, () => {
      const p = PALETTES[id].colors;
      for (const [ink, surface] of [[p.ink3, p.sunken], [p.onAccent, p.accent], [p.pos, p.surface], [p.warn, p.surface], [p.neg, p.surface]]) {
        expect(contrast(ink, surface) >= 4.5).toBe(true);
      }
    });
  }
});
