#!/usr/bin/env node
/**
 * Imports phone-verified facility/agency prices from a CSV file into
 * src/data/care/price-overrides.json and applies them to the dataset JSON files
 * without requiring any code changes.
 *
 * Expected CSV header:
 *   id,price_confirmed,price_confirmed_on,price_notes
 *
 * Usage:
 *   node scripts/import-price-csv.mjs path/to/prices.csv
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../src/data/care');

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

async function run() {
  const csvPath = process.argv[2];
  if (!csvPath) {
    console.error('Usage: node scripts/import-price-csv.mjs <path-to-csv>');
    process.exit(1);
  }

  const rawCsv = await fs.readFile(path.resolve(csvPath), 'utf8');
  const lines = rawCsv.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    console.error('CSV must contain a header row and at least one data row.');
    process.exit(1);
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idxId = headers.indexOf('id');
  const idxPrice = headers.indexOf('price_confirmed');
  const idxDate = headers.indexOf('price_confirmed_on');
  const idxNotes = headers.indexOf('price_notes');

  if (idxId === -1 || idxPrice === -1) {
    console.error('CSV header must include at least "id" and "price_confirmed".');
    process.exit(1);
  }

  const overridesPath = path.join(DATA_DIR, 'price-overrides.json');
  const doc = JSON.parse(await fs.readFile(overridesPath, 'utf8'));
  doc.overrides = doc.overrides || {};
  const today = new Date().toISOString().slice(0, 10);

  let imported = 0;
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const id = cols[idxId];
    const price = cols[idxPrice];
    if (!id || !price) continue;
    doc.overrides[id] = {
      price_confirmed: price,
      price_confirmed_on: (idxDate !== -1 && cols[idxDate]) ? cols[idxDate] : today,
      price_notes: (idxNotes !== -1 && cols[idxNotes]) ? cols[idxNotes] : null,
    };
    imported++;
  }
  doc.updated_on = today;
  await fs.writeFile(overridesPath, JSON.stringify(doc, null, 2) + '\n');

  // Apply overrides to dataset JSON files
  const targets = ['nursing-homes.json', 'hogares-sulme.json', 'home-care-support.json', 'home-health.json'];
  let matched = 0;
  for (const filename of targets) {
    const filePath = path.join(DATA_DIR, filename);
    const records = JSON.parse(await fs.readFile(filePath, 'utf8'));
    let changed = false;
    for (const rec of records) {
      const ov = doc.overrides[rec.id];
      if (ov) {
        rec.price_confirmed = ov.price_confirmed;
        rec.price_confirmed_on = ov.price_confirmed_on;
        rec.price_notes = ov.price_notes;
        changed = true;
        matched++;
      }
    }
    if (changed) {
      await fs.writeFile(filePath, JSON.stringify(records, null, 2) + '\n');
    }
  }

  console.log(`Imported ${imported} price override(s); applied to ${matched} dataset record(s).`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
