#!/usr/bin/env node
/**
 * Generates (or rotates) personal page tokens in the Blob-backed family settings.
 *
 * Usage:
 *   node scripts/generate-personal-tokens.mjs            # generate for all flags missing a token
 *   node scripts/generate-personal-tokens.mjs orange      # rotate a single flag's token
 */
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { loadFamilySettings, saveFamilySettings } from '../server/familySettings.js';

const FLAGS = ['orange', 'purple', 'fatih'];
const targetFlag = process.argv[2];

if (targetFlag && !FLAGS.includes(targetFlag)) {
  console.error(`Unknown flag "${targetFlag}". Expected one of: ${FLAGS.join(', ')}`);
  process.exit(1);
}

const current = await loadFamilySettings({ bypassCache: true });
const flagsToGenerate = targetFlag ? [targetFlag] : FLAGS;
const personalTokens = { ...current.personalTokens };

for (const flag of flagsToGenerate) {
  personalTokens[flag] = randomUUID();
}

const saved = await saveFamilySettings({ personalTokens });

console.log('Personal tokens updated:');
for (const flag of flagsToGenerate) {
  console.log(`  ${flag}: /kisi/${saved.personalTokens[flag]}`);
}
