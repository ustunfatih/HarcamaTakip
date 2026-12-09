# One More Think Liquid Glass UI

MIT-licensed upstream files imported from the selected card, button, tabs and switch registries on 2026-12-09. See LICENSE and registry-integrity.json for the original payload digests; shared files were deduplicated. No other registry components were installed.

The only downstream change in this directory is a same-origin guard in dom-snapshot.ts: an effect may not re-request a third-party image. See CamGlass.tsx and WebReportLayout.tsx for the app's Cam-only integration, lazy fallbacks and snapshot exclusions.
