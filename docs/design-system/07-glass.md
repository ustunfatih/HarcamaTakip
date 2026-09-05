# iOS 26 Liquid Glass System

> Historical reference (2026-09-04): Liquid Glass utilities remain in the project for controlled contextual use, but the active report baseline is opaque Ledger. Do not apply these materials to new report surfaces without an explicit design decision; see [10-handoff-checklist.md](./10-handoff-checklist.md).

Implemented in `styles/glass.css` (1029 lines). A web approximation of Apple's iOS 26 "Liquid Glass" material using `backdrop-filter: blur() saturate()` plus a specular highlight pseudo-element.

---

## Glass Opacity Levels

| Name | Variable | Opacity | Blur | Use |
|------|----------|---------|------|-----|
| Regular | `--glass-opacity-regular` | 0.72 | 20px | Standard panels, cards |
| Clear | `--glass-opacity-clear` | 0.45 | 12px | Overlays on media / photos |
| Prominent | `--glass-opacity-prominent` | 0.85 | 28px | Primary action sheets |
| Thick | `--glass-opacity-thick` | 0.90 | 32px | Opaque-leaning panels |

**Mobile performance clamp** (`max-width: 768px`): blur values are reduced ~20%:
- Regular: 16px, Clear: 10px, Prominent: 22px, Thick: 26px

---

## Glass Colors

### Light Mode

```css
--glass-bg-light:          rgba(255, 255, 255, 0.72)
--glass-bg-clear-light:    rgba(255, 255, 255, 0.45)
--glass-bg-prominent-light: rgba(255, 255, 255, 0.85)
--glass-border-light:      rgba(255, 255, 255, 0.35)
--glass-border-subtle-light: rgba(255, 255, 255, 0.20)
--glass-border-strong-light: rgba(255, 255, 255, 0.50)
```

### Dark Mode

```css
--glass-bg-light:   rgba(38, 38, 40, 0.72)
--glass-border-light: rgba(255, 255, 255, 0.12)
```

---

## Shadow Scale

| Token | Value | Use |
|-------|-------|-----|
| `--glass-shadow-sm` | `0 4px 16px rgba(0,0,0,0.08)` | Subtle card lift |
| `--glass-shadow-md` | `0 8px 32px rgba(0,0,0,0.12)` | Standard card |
| `--glass-shadow-lg` | `0 16px 48px rgba(0,0,0,0.16)` | Elevated sheet |
| `--glass-shadow-xl` | `0 24px 64px rgba(0,0,0,0.20)` | Modal / drawer |

---

## CSS Class Reference

### Surface Variants

| Class | Description |
|-------|-------------|
| `.glass` | Regular glass — blur 20px, opacity 0.72, specular highlight |
| `.glass-clear` | Light, see-through — for overlays on imagery |
| `.glass-prominent` | Dense primary surface — modals, bottom sheets |
| `.glass-tint-blue` | Glass with `--hig-blue` tint |
| `.glass-tint-green` | Glass with `--hig-green` tint |
| `.glass-tint-red` | Glass with `--hig-red` tint |
| `.glass-tint-orange` | Glass with `--hig-orange` tint |
| `.glass-tint-purple` | Glass with `--hig-purple` tint |

### Interactive

| Class | Description |
|-------|-------------|
| `.glass-interactive` | Hover/active scale + brightness transitions |
| `.glass-button-primary` | Primary CTA: accent-tinted glass, bold shadow |
| `.glass-button-secondary` | Secondary: neutral glass |
| `.glass-button-destructive` | Red-tinted glass, for destructive actions |
| `.glass-card` | Card container — glass + `--glass-shadow-md` |

### Performance

| Class | Description |
|-------|-------------|
| `.liquid-glass` | Base liquid glass (contains: paint) |
| `.liquid-glass-elevated` | Elevated layer (will-change: transform, opacity) |
| `.liquid-glass-translucent` | Translucent variant |
| `.liquid-glass-clear` | Clear variant |

---

## Specular Highlight

Every `.glass` surface gets a top-edge specular shine via `::before`:

```css
.glass::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(
    135deg,
    rgba(255,255,255,0.4) 0%,
    rgba(255,255,255,0.0) 50%
  );
  pointer-events: none;
}
```

This simulates the light refraction of real glass. Do not remove it.

---

## Accent Surfaces

Translucent tinted backgrounds for colored UI elements:

```css
--accent-surface-blue:   rgba(0, 122, 255, 0.12)
--accent-surface-green:  rgba(52, 199, 89, 0.12)
--accent-surface-red:    rgba(255, 59, 48, 0.12)
--accent-surface-orange: rgba(255, 149, 0, 0.12)
--accent-surface-purple: rgba(175, 82, 222, 0.12)
--accent-surface-pink:   rgba(255, 45, 85, 0.12)
```

---

## Accessibility Fallbacks

```css
@media (prefers-reduced-transparency: reduce) {
  .glass, .glass-clear, .glass-prominent {
    backdrop-filter: none;
    background: var(--hig-systemBackground);  /* solid fallback */
  }
}

@media (prefers-contrast: more) {
  .glass { border-width: 2px; --glass-opacity-regular: 0.95; }
}
```

---

## Usage Rules

1. Use at most **one glass layer** per visual surface — avoid stacking multiple blurring elements.
2. Never place a `.glass` inside another `.glass` without separating them in z-space.
3. On iOS Safari, always include `-webkit-backdrop-filter` alongside `backdrop-filter`.
4. Tab bars and nav elements use `contain: layout style` to prevent blur repaints from propagating.
5. Don't apply `will-change: transform` to cards at rest — use `translateZ(0)` instead to avoid compositing layer explosion on mobile Safari.
