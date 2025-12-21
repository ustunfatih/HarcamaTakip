# Merge Resolution Guide

When resolving merge conflicts between this branch and upstream, prefer the **current changes** for the sections shown below. These preserve the iOS 26 design compliance and animation fixes added in the latest work.

## React imports
Keep the version that imports `useMemo` alongside `React` when the file uses memoized values:

```ts
import React, { useMemo } from 'react';
```

Dropping `useMemo` will reintroduce type errors and unnecessary recomputation in chart components.

## Glass and chart tokens
Retain the current theme-aware chart and tooltip tokens in `styles/glass.css`:

```css
--chart-surface: rgba(255, 255, 255, 0.92);
--glass-tooltip-bg: rgba(255, 255, 255, 0.92);
--glass-tooltip-border: rgba(0, 0, 0, 0.06);
--glass-tooltip-text: #1c1c1e;
--glass-tooltip-subtle: #8e8e93;
```

and the dark-mode counterparts:

```css
--chart-surface: rgba(28, 28, 30, 0.88);
--glass-tooltip-bg: rgba(28, 28, 30, 0.88);
--glass-tooltip-border: rgba(255, 255, 255, 0.12);
--glass-tooltip-text: #f2f2f7;
--glass-tooltip-subtle: #aeaeb2;
```

These values ensure Liquid Glass alignment across light/dark themes and avoid the dark-glass-on-light-mode regression that the latest changes fixed.
