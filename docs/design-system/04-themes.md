# Accent Themes

> Runtime note (2026-09-04): the app currently ships nine selectable theme families, with Kağıt as the default. See the authoritative [mobile foundation theme table](./08-mobile-foundation.md#all-selectable-theme-families). The palette records below are historical and are not the current runtime set.

The historical theme notes below are retained for migration context. All current themes share the Ledger token foundation and are stored in `utils/themes.ts`.

---

## Dusk — Alacakaranlık 🌅

**Mood:** Warm near-black, vivid coral-amber. Sunset over water.
**Mode:** Dark

| Property | Value |
|----------|-------|
| Accent | `#E8855A` (coral-amber) |
| Accent RGB | `232, 133, 90` |
| Background | `#0E0A06` |
| Surface | `rgba(26, 18, 10, 0.75)` |
| Text Primary | `#FFF3EC` |
| Text Secondary | `#FDBA8A` |
| Hero Gradient | `linear-gradient(135deg, #1C1208 0%, #7A3415 50%, #C2541E 100%)` |
| Chart Palette | `#E8855A` `#2EC4B6` `#FFE45E` `#EF6351` `#9B5DE5` `#00BBF9` `#F7B267` `#7BC67E` |

---

## Void — Karanlık ⚡

**Mood:** True black, acid lime. Maximum contrast. Cyberpunk-lite.
**Mode:** Dark

| Property | Value |
|----------|-------|
| Accent | `#BAFF29` (acid lime) |
| Accent RGB | `186, 255, 41` |
| Background | `#060606` |
| Surface | `rgba(12, 14, 10, 0.82)` |
| Text Primary | `#F0FFD4` |
| Text Secondary | `#8ECC1F` |
| Hero Gradient | `linear-gradient(135deg, #0C0E0A 0%, #1E3300 50%, #3A6600 100%)` |
| Chart Palette | `#BAFF29` `#FF29BA` `#29BAFF` `#FFD700` `#FF6B29` `#29FFD4` `#D429FF` `#FFFFFF` |

---

## Midnight Rose — Gece Gülü 🌹

**Mood:** Deep night purple, rose gold. Luxurious and dramatic.
**Mode:** Dark

| Property | Value |
|----------|-------|
| Accent | `#D4628A` (rose gold) |
| Accent RGB | `212, 98, 138` |
| Background | `#0A0510` |
| Surface | `rgba(20, 10, 28, 0.78)` |
| Text Primary | `#FFE8F0` |
| Text Secondary | `#D490B0` |
| Hero Gradient | `linear-gradient(135deg, #160818 0%, #620830 50%, #A01858 100%)` |
| Chart Palette | `#D4628A` `#E8B845` `#4ABCD4` `#D46262` `#6A5ACD` `#45D4A8` `#E87B45` `#C4A8D4` |

---

## Sakura — Kiraz 🌸

**Mood:** Warm blush white, cherry pink. Soft and seasonal.
**Mode:** Light

| Property | Value |
|----------|-------|
| Accent | `#C2678D` (cherry pink) |
| Accent RGB | `194, 103, 141` |
| Background | `#FDF4F7` |
| Surface | `rgba(253, 244, 247, 0.88)` |
| Text Primary | `#3A1020` |
| Text Secondary | `#9B4870` |
| Hero Gradient | `linear-gradient(135deg, #7A1840 0%, #B04070 50%, #C2678D 100%)` |
| Chart Palette | `#C2678D` `#6DBFB8` `#F5A623` `#C26767` `#5B9BD5` `#95C462` `#C299C4` `#F0C040` |

---

## Glacier — Buzul 🧊

**Mood:** Cool white, ice blue. Clinical precision.
**Mode:** Light

| Property | Value |
|----------|-------|
| Accent | `#4A9EBA` (ice blue) |
| Accent RGB | `74, 158, 186` |
| Background | `#F5F9FC` |
| Surface | `rgba(245, 249, 252, 0.90)` |
| Text Primary | `#0E2836` |
| Text Secondary | `#3A7A96` |
| Hero Gradient | `linear-gradient(135deg, #1A5870 0%, #2E7FA0 50%, #4A9EBA 100%)` |
| Chart Palette | `#4A9EBA` `#E87C4A` `#7CBF7C` `#BA9E4A` `#7C4ABE` `#4ABAB0` `#BE4A7C` `#9EBA4A` |

---

## Serenity — Huzur 🕊️

**Mood:** Off-white, muted pastel blue. Light, airy, calm.
**Mode:** Light

| Property | Value |
|----------|-------|
| Accent | `#7BAFD4` (muted blue) |
| Accent RGB | `123, 175, 212` |
| Background | `#F0F4F7` |
| Surface | `rgba(240, 246, 250, 0.88)` |
| Text Primary | `#2A3C50` |
| Text Secondary | `#6B90AB` |
| Hero Gradient | `linear-gradient(135deg, #4D8AB0 0%, #6BAED4 50%, #7BAFD4 100%)` |
| Chart Palette | `#7BAFD4` `#D4A87B` `#8DC87B` `#D4C47B` `#CB7BB0` `#7BD4C4` `#B07BD4` `#D4A455` |

---

## How Themes Are Applied

```ts
// utils/themes.ts
applyTheme('dusk'); // sets CSS custom properties on :root
```

Properties written to `:root` at runtime:

```
--theme-accent        --theme-accent-rgb
--theme-bg            --theme-surface
--theme-text-primary  --theme-text-secondary
--theme-blob-1/2/3    --theme-gradient
--theme-hero-gradient
```

The `data-theme` attribute (`light` | `dark`) and the `dark` class are also toggled on `<html>` to switch the Ledger dark-mode token set.

---

## Theme + Ledger Token Interaction

`--ledger-bar` (progress bar accent) points to `var(--theme-accent)` — so the hero segment bar, budget bars, and category progress bars all automatically adopt the active accent color.

Chart colors use the theme's `chartPalette` array (8 slots). If fewer than 8 categories exist, slots cycle from index 0.
