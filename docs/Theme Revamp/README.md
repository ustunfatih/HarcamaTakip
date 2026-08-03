# HarcamaTakip — Theme Revamp exploration

Status: implemented as the optional `Contra` web theme. The prototype alternatives remain here as the design reference.

This folder contains static desktop and mobile-web mockups inspired by the [Contra wireframe kit Community](https://www.figma.com/design/IpaONyfwc6g27OZlKHhEqi/contra-wireframe-kit--Community-?node-id=184-1007&p=f&t=pU23Xy0GrlGUc3px-0). The kit is mobile-first, so the mockups translate its visual language to HarcamaTakip's existing information architecture instead of copying the mobile frames literally.

## Direction explored

- White paper-like surfaces with near-black outlines.
- Offset hard shadows on summary cards and primary actions.
- Bold display typography with compact mono financial figures.
- Pastel semantic accents: mint, pink, yellow, lavender, and coral.
- Existing web navigation preserved: `Özet`, `Rapor`, `Analiz`, `Plan`, `Zeka`.
- Turkish sample copy and representative data only; no live data is used.
- Light paper, dark night, true-black AMOLED, rose, and glacier palette directions.
- Bold offset, soft elevation, flat/no-shadow, and quiet shadow treatments.
- A mobile-web layout with a viewport-level bottom navigation bar.

The mockup uses the repository's existing self-hosted font assets (`Bricolage Grotesque`, `Albert Sans`, and `IBM Plex Mono`) so the experiment stays compatible with the current web app's font inventory.

## Files

- [Interactive mockups](./index.html) — switch between the three screens with the left navigation.
- [Theme direction picker](./theme-playground.html) — compare Paper Bold, Night Soft, AMOLED Flat, Rose Bold, and Glacier Quiet.
- [Mobile web direction picker](./mobile-playground.html) — compare paper, dark, and AMOLED at a 390px viewport.
- [Overview screenshot](./screens/overview.png)
- [Transactions screenshot](./screens/transactions.png)
- [Analysis screenshot](./screens/analysis.png)
- [Theme comparison screenshots](./screens/theme-night-soft.png), [AMOLED](./screens/theme-amoled-flat.png), [Rose](./screens/theme-rose-bold.png), and [Glacier](./screens/theme-glacier-quiet.png)
- [Mobile screenshots](./screens/mobile-paper.png), [mobile dark](./screens/mobile-night.png), and [mobile AMOLED](./screens/mobile-amoled.png)
- [Mockup styles](./mockups.css)

## Screens

1. **Özet** — the primary dashboard with total spending, budget pace, trend, categories, upcoming payments, and an insight rail.
2. **Rapor** — searchable spending detail with category and transaction rows.
3. **Analiz** — rhythm, category mix, merchant concentration, and a plain-language insight.

## Direction trade-offs

| Direction | Axis | Best when | Cost |
|-----------|------|-----------|------|
| Paper Bold | Tactile offset shadows | The Contra kit personality should be unmistakable | More visual weight |
| Night Soft | Dark mode with soft elevation | The app is used daily in low light | Less tactile than the kit |
| AMOLED Flat | True black, thin outlines | OLED contrast and restrained chrome matter most | Less depth between surfaces |
| Rose Bold | Warm, personal palette with bold depth | The family-finance experience should feel more personal | Stronger emotional tone |
| Glacier Quiet | Cool, restrained palette with quiet shadows | Data clarity should lead the visual personality | Least distinctive |

## Implementation feasibility

The `Contra` theme is now available alongside the existing themes. Its Paper Bold light face, Night Soft dark face, and AMOLED Flat true-black face are driven by the web theme system's CSS variables; the existing theme IDs are preserved. The hard/soft/flat shadow choice remains a visual direction in the prototype reference rather than a separate copy of every production theme.

The iOS app is intentionally out of scope for this exploration and remains unchanged.

## Implementation notes

1. Select `Contra` from the existing theme picker, then choose `Aydınlık`, `Karanlık`, or `AMOLED`.
2. The mobile web uses the current PWA navigation and the same theme state as desktop.
