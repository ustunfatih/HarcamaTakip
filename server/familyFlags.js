/**
 * Canonical family member (flag) list — the single source of truth shared by
 * the mobile bootstrap payload. The web app still keeps its own copy in
 * App.tsx (FLAGS); this module exists so the iOS app never hardcodes family
 * members and instead reads them from the API.
 *
 * value '' = Tümü (everyone). Other values map to a YNAB flag/person.
 */
export const FAMILY_FLAGS = [
  { value: '', label: 'Tümü' },
  { value: 'orange', label: 'Barış' },
  { value: 'purple', label: 'Şengül' },
  { value: 'fatih', label: 'Fatih' },
];
