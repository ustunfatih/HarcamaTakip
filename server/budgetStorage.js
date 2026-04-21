import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const DATA_DIR = normalize(join(__dirname, '..', 'data'));
const BUDGETS_FILE = join(DATA_DIR, 'budgets.json');

const DEFAULT_BUDGETS = [
  { id: 'baris',  flagValue: 'orange', label: 'Barış',  monthlyTotal: 0, categories: {}, updatedAt: '' },
  { id: 'sengul', flagValue: 'purple', label: 'Şengül', monthlyTotal: 0, categories: {}, updatedAt: '' },
  { id: 'fatih',  flagValue: 'fatih',  label: 'Fatih',  monthlyTotal: 0, categories: {}, updatedAt: '' },
];

async function ensureDataDir() {
  await mkdir(DATA_DIR, { recursive: true });
}

export async function getBudgets() {
  try {
    const raw = await readFile(BUDGETS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    const byId = new Map(parsed.map((b) => [b.id, b]));
    return DEFAULT_BUDGETS.map((def) => byId.get(def.id) ?? { ...def });
  } catch {
    return DEFAULT_BUDGETS.map((b) => ({ ...b }));
  }
}

export async function saveBudgets(budgets) {
  await ensureDataDir();
  await writeFile(BUDGETS_FILE, JSON.stringify(budgets, null, 2), 'utf-8');
}
