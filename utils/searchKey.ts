/**
 * Search key: case- and diacritic-folded, locale-independent.
 *
 * A plain `.toLowerCase()` folds using the invariant (English) casing rules, so
 * Turkish text stops matching itself: `"ULAŞIM".toLowerCase()` yields "ulaşim"
 * (dotted i) while `"Ulaşım".toLowerCase()` yields "ulaşım" (dotless ı), and the
 * two never compare equal. Stripping diacritics instead makes matching
 * deterministic *and* lets users type plain ASCII — "ulasim" finds "Ulaşım",
 * which is what people actually type in a hurry.
 *
 * `ı` (U+0131) needs an explicit mapping: unlike ş/ğ/ü/ö/ç it is a distinct base
 * letter rather than a decomposable diacritic, so NFD leaves it untouched and
 * "ULASIM" would still miss "Ulaşım". `İ` (U+0130) does decompose (to `I` plus a
 * combining dot above) but is listed alongside it so the mapping stays correct
 * regardless of how the input was normalized upstream.
 *
 * Mirrors `MobileReportBootstrap.searchKey` in the iOS app
 * (apps/ios-native/Sources/Models.swift) — keep the two in sync.
 */
export const searchKey = (value: string | null | undefined): string =>
  (value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[ıİ]/g, 'i')
    .toLowerCase();

export default searchKey;
