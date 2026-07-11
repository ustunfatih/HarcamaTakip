import LZString from 'lz-string';
import { ReportData } from '../types';

// v2: full-fidelity ReportData (v1 reused the lossy share-URL format, which
// restored a gutted report — missing transactions, cash flow, intelligence).
const LOCAL_SNAPSHOT_VERSION = 2;

export const LOCAL_SNAPSHOT_STORAGE_KEY = 'harcama-takip:last-report-snapshot';

export const serializeLocalSnapshot = (data: ReportData): string =>
  LZString.compressToUTF16(JSON.stringify({ v: LOCAL_SNAPSHOT_VERSION, data }));

export const parseLocalSnapshot = (raw: string): ReportData | null => {
  try {
    const json = LZString.decompressFromUTF16(raw);
    if (!json) return null;
    const parsed = JSON.parse(json);
    if (parsed?.v !== LOCAL_SNAPSHOT_VERSION || !Array.isArray(parsed.data?.categories)) return null;
    return parsed.data as ReportData;
  } catch {
    return null;
  }
};
