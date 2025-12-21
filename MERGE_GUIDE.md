# Merge Resolution Guide

When resolving merge conflicts between this branch and upstream, prefer the **current changes** for the sections shown below. These preserve the iOS 26 design compliance and animation fixes added in the latest work.

## React imports
Keep the version that imports `useMemo` alongside `React` when the file uses memoized values:

```ts
import React, { useMemo } from 'react';
```

Dropping `useMemo` will reintroduce type errors and unnecessary recomputation in chart components.

## App entrypoint (YNAB auth + loading guard)
When resolving conflicts in `App.tsx`, keep the variant that:

- Imports `useRef` from React **and** `TimeoutError` from `./services/ynabService`:

```ts
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AuthError, TimeoutError, YNABService } from './services/ynabService';
```

- Retains the `LOADING_TIMEOUT_MS`/`LOADING_TIMEOUT_MESSAGE` constants and the `loadingTimeoutRef` watchdog effect that resets auth after 15s and surfaces the timeout error:

```ts
const LOADING_TIMEOUT_MS = 15000;
const LOADING_TIMEOUT_MESSAGE = 'Bağlantı kurulamadı. Lütfen tokenınızı yeniden girin.';

const loadingTimeoutRef = useRef<number | null>(null);

useEffect(() => {
  if (!isLoading) {
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
      loadingTimeoutRef.current = null;
    }
    return;
  }

  loadingTimeoutRef.current = window.setTimeout(() => {
    resetForAuth(LOADING_TIMEOUT_MESSAGE);
    setLastError(new TimeoutError('Bağlantı kurulamadı. Lütfen tekrar deneyin.'));
    setIsLoading(false);
  }, LOADING_TIMEOUT_MS);

  return () => {
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
      loadingTimeoutRef.current = null;
    }
  };
}, [isLoading, resetForAuth]);
```

Choosing this version preserves the iOS-friendly loading guard that prevents users from being stuck on the spinner when auth/report requests stall.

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
