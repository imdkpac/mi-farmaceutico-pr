/**
 * Refresh Puerto Rico flu figures from CDC open data.
 *
 *   node scripts/update-flu-data.mjs
 *
 * Writes src/data/flu-pr.json. The weekly GitHub Action runs this and opens
 * a pull request. It does not push to main.
 *
 * Admissions: NHSN vdzy-6i9v, jurisdiction PR, weeks ending on or after
 * 2026-04-18. A week is incomplete when fewer than 25% of hospitals reported.
 * Vaccination: FluVaxView vh55-3he6, geography Puerto Rico, May (month 5)
 * end-of-season estimates for the three newest seasons that have both age groups.
 */

import { writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'src/data/flu-pr.json');

const SERIES_START = '2026-04-18';
const LOW_REPORTING_BELOW_PCT = 25;
const SEASONS_TO_KEEP = 3;
const ESTIMATE_MONTH = '5';

const AGE_65 = ['>=65 Years', 'Greater 65'];
const AGE_18_64 = ['18-64 Years'];

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: {
      accept: 'application/json',
      'user-agent': 'mi-farmaceutico-pr-flu-update',
    },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) {
    throw new Error(`${url} responded ${response.status}`);
  }
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error(`${url} did not return a JSON array`);
  }
  return data;
}

function socrata(resource, params) {
  const url = new URL(`https://data.cdc.gov/resource/${resource}.json`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return url;
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

function parseCi(raw) {
  const text = String(raw ?? '');
  const match = text.match(/([\d.]+)\s+to\s+([\d.]+)/);
  if (!match) return null;
  return {
    low: Number(match[1]),
    high: Number(match[2]),
    unreliable: text.includes('‡'),
  };
}

async function loadAdmissions() {
  const url = socrata('vdzy-6i9v', {
    $select: 'weekendingdate,totalconfflunewadm,totalconfflunewadmhosprep,totalconfflunewadmperchosprep',
    $where: `jurisdiction='PR' AND weekendingdate >= '${SERIES_START}'`,
    $order: 'weekendingdate',
    $limit: '500',
  });
  const rows = await fetchJson(url);
  if (rows.length === 0) throw new Error('CDC returned no Puerto Rico admission weeks');
  if (rows.length >= 500) throw new Error('Admission query hit the row cap');

  const weeks = rows.map((row) => {
    const admissions = Number(row.totalconfflunewadm);
    if (!Number.isFinite(admissions)) {
      throw new Error(`Missing admissions for ${row.weekendingdate}`);
    }
    const hospitalsRaw = row.totalconfflunewadmhosprep;
    const percentRaw = row.totalconfflunewadmperchosprep;
    const hospitalsReporting = hospitalsRaw == null || hospitalsRaw === '' ? null : Number(hospitalsRaw);
    const percentReporting = percentRaw == null || percentRaw === '' ? null : round2(Number(percentRaw));
    if (hospitalsReporting != null && !Number.isFinite(hospitalsReporting)) {
      throw new Error(`Bad hospital count for ${row.weekendingdate}`);
    }
    if (percentReporting != null && !Number.isFinite(percentReporting)) {
      throw new Error(`Bad reporting percent for ${row.weekendingdate}`);
    }
    return {
      weekEnding: row.weekendingdate,
      admissions: Math.round(admissions),
      hospitalsReporting: hospitalsReporting == null ? null : Math.round(hospitalsReporting),
      percentReporting,
      lowReporting: percentReporting != null && percentReporting < LOW_REPORTING_BELOW_PCT,
    };
  });

  weeks.sort((a, b) => a.weekEnding.localeCompare(b.weekEnding));
  return weeks;
}

function pickAge(rows, names) {
  for (const name of names) {
    const row = rows.find((item) => item.dimension === name);
    if (!row) continue;
    const estimate = Number(row.coverage_estimate);
    const ci = parseCi(row._95_ci);
    if (!Number.isFinite(estimate) || !ci) continue;
    return {
      sourceDimension: name,
      estimate: round2(estimate),
      ciLow: round2(ci.low),
      ciHigh: round2(ci.high),
      sampleSize: Number(row.population_sample_size) || null,
      unreliable: ci.unreliable,
    };
  }
  return null;
}

async function loadVaccination() {
  const url = socrata('vh55-3he6', {
    $where: `geography='Puerto Rico' AND vaccine='Seasonal Influenza' AND dimension_type='Age' AND month='${ESTIMATE_MONTH}'`,
    $order: 'year_season,dimension',
    $limit: '2000',
  });
  const rows = await fetchJson(url);
  if (rows.length >= 2000) throw new Error('Vaccination query hit the row cap');

  const bySeason = new Map();
  for (const row of rows) {
    if (!bySeason.has(row.year_season)) bySeason.set(row.year_season, []);
    bySeason.get(row.year_season).push(row);
  }

  const seasons = [...bySeason.keys()].sort();
  const complete = [];
  for (const season of seasons) {
    const group = bySeason.get(season);
    const older = pickAge(group, AGE_65);
    const younger = pickAge(group, AGE_18_64);
    if (!older || !younger) continue;
    complete.push({ season, older, younger });
  }

  const chosen = complete.slice(-SEASONS_TO_KEEP);
  if (chosen.length < SEASONS_TO_KEEP) {
    throw new Error(`Expected ${SEASONS_TO_KEEP} seasons with May estimates, found ${chosen.length}`);
  }

  const flat = [];
  for (const item of chosen) {
    flat.push({ season: item.season, ageKey: '65plus', ...item.older });
    flat.push({ season: item.season, ageKey: '18to64', ...item.younger });
  }
  return flat;
}

async function main() {
  const [weeks, vaccinationRows] = await Promise.all([loadAdmissions(), loadVaccination()]);
  const consultedOn = new Date().toISOString().slice(0, 10);
  const payload = {
    consultedOn,
    admissions: {
      datasetId: 'vdzy-6i9v',
      datasetName:
        'Weekly Hospital Respiratory Admission Levels and Rates by Jurisdiction, National Healthcare Safety Network (NHSN)',
      datasetUrl: 'https://data.cdc.gov/d/vdzy-6i9v',
      apiUrl: 'https://data.cdc.gov/resource/vdzy-6i9v.json',
      jurisdiction: 'PR',
      seriesStart: SERIES_START,
      lowReportingBelowPct: LOW_REPORTING_BELOW_PCT,
      fields: {
        admissions: 'totalconfflunewadm',
        hospitalsReporting: 'totalconfflunewadmhosprep',
        percentReporting: 'totalconfflunewadmperchosprep',
      },
      weeks,
    },
    vaccination: {
      datasetId: 'vh55-3he6',
      datasetName: 'Influenza Vaccination Coverage for All Ages (6+ Months)',
      datasetUrl: 'https://data.cdc.gov/d/vh55-3he6',
      apiUrl: 'https://data.cdc.gov/resource/vh55-3he6.json',
      infoUrl: 'https://www.cdc.gov/flu/fluvaxview/index.htm',
      geography: 'Puerto Rico',
      vaccine: 'Seasonal Influenza',
      estimateMonth: Number(ESTIMATE_MONTH),
      estimateMonthMeaning: 'May end-of-season cumulative coverage',
      rows: vaccinationRows,
    },
  };

  const peak = weeks.filter((week) => !week.lowReporting).reduce((best, week) => {
    if (!best || week.admissions > best.admissions) return week;
    return best;
  }, null);
  const incomplete = weeks.filter((week) => week.lowReporting).map((week) => week.weekEnding);
  console.log(
    `consulted ${consultedOn}; weeks ${weeks.length}; peak ${peak?.weekEnding} ${peak?.admissions}; incomplete ${incomplete.join(', ') || 'none'}; seasons ${[...new Set(vaccinationRows.map((row) => row.season))].join(', ')}`,
  );

  const tmp = `${OUT}.tmp`;
  await writeFile(tmp, `${JSON.stringify(payload, null, 2)}\n`);
  await rename(tmp, OUT);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
