# Motion

> Runtime note (2026-09-04): this file retains the general and historical motion scale. Active mobile and desktop Ledger motion contracts are recorded in [08-mobile-foundation.md](./08-mobile-foundation.md) and [09-desktop-foundation.md](./09-desktop-foundation.md), including reduced-motion behavior.

## Principles

- Motion communicates hierarchy, state changes, and feedback — not decoration.
- Every animation must have a clear semantic purpose.
- Default duration range: **180–260ms**
- Always respect `prefers-reduced-motion: reduce` — disable all non-essential animations.

---

## Easing Functions

| Name | Curve | Use |
|------|-------|-----|
| `smooth` | `cubic-bezier(0.16, 1, 0.3, 1)` | Standard enter/exit (ease-out-expo feel) |
| `bounce` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Playful pop-in for cards and badges |
| Standard ease-out | `ease-out` | Simple hover states |

---

## Duration Scale

| Use | Duration |
|-----|----------|
| Micro (badge, pill) | 100–130ms |
| Standard (card, tab) | 180–220ms |
| Modal / sheet | 240–280ms |
| Page transition | 260–320ms |
| Slow (background blob) | 8–12s |

---

## Named Animations (tailwind.config.js keyframes)

| Name | Effect | Typical Use |
|------|--------|------------|
| `fade-in` | opacity 0→1 | Component mount |
| `fade-out` | opacity 1→0 | Component unmount |
| `slide-up` | translateY 8px→0 + fade | Sheet, bottom card entrance |
| `slide-down` | translateY -8px→0 + fade | Top notification entrance |
| `slide-left` | translateX 8px→0 + fade | Right-to-left tab switch |
| `slide-right` | translateX -8px→0 + fade | Left-to-right tab switch |
| `scale-in` | scale 0.95→1 + fade | Modal, popover entrance |
| `scale-out` | scale 1→0.95 + fade | Modal, popover exit |
| `bounce-subtle` | scale 1→1.03→1 | Success confirmation |
| `pulse-soft` | opacity 0.7↔1 | Loading placeholder pulse |
| `shimmer` | bg-position sweep | Skeleton loading |
| `skeleton` | opacity cycle | Skeleton alternative |
| `progress-fill` | width 0→value | Budget bar fill on mount |
| `success-bounce` | scale pop | Checkmark confirmation |
| `spin-slow` | 360° rotation | Loading spinner (slow) |
| `spin-fast` | 360° rotation | Loading spinner (fast) |
| `page-enter` | slide + fade | Full page transition |
| `page-exit` | slide + fade | Full page exit |
| `stagger-1/2/3` | delay variants | Staggered list appearance |
| `glass-morph` | glass surface morph | iOS 26 glass reveal |
| `glass-glow` | glow pulse | Glass surface emphasis |

---

## Glass-Specific Animations (glass.css)

```css
@keyframes glassFadeIn   /* opacity + blur-in entrance */
@keyframes glassSlideUp  /* translateY + fade for sheets */
@keyframes glassGlow     /* box-shadow pulse */
```

Utility classes: `.animate-glass-fade-in`, `.animate-glass-slide-up`, `.animate-glass-glow`

---

## Press / Haptic States

Cards and buttons use scale transforms for press feedback:

```css
.haptic-card:active  { transform: scale(0.97); transition: transform 80ms ease-out; }
.haptic-press:active { transform: scale(0.95); transition: transform 60ms ease-out; }
```

Use `translateZ(0)` (not `will-change: transform`) on cards to create a single GPU layer without persistent compositing cost on mobile Safari.

---

## Tab Swipe Gesture

The mobile Vault layout uses `framer-motion` drag for horizontal tab swipe:

```tsx
<motion.div drag="x" dragConstraints={{ left: 0, right: 0 }}
  onDragEnd={(_, info) => {
    if (info.offset.x < -50) goToNextTab();
    if (info.offset.x > 50)  goToPrevTab();
  }}
>
```

TAB_ORDER: `['ana', 'deneysel', 'gelecek', 'yapayzeka']`
Swipe right on Özet → Analiz; swipe left on Zeka → Gelecek.

---

## Reduced Motion

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

Glass effects also fall back to solid backgrounds under `prefers-reduced-transparency: reduce`.
