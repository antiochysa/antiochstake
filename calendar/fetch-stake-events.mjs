#!/usr/bin/env node
/**
 * Nightly calendar aggregator for antiochstake.org
 * Reads all Antioch California Stake units from src/_data/stake.yml,
 * queries local.churchofjesuschrist.org, and writes calendar/stake-events.json.
 *
 * Usage: node calendar/fetch-stake-events.mjs
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load as loadYaml } from 'js-yaml';

const ENDPOINT = 'https://local.churchofjesuschrist.org/api/yext/getUpcomingUnitEvents';
const TIMEZONE = 'America/Los_Angeles';
const BATCH_SIZE = 5;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.resolve(__dirname, '..', 'src', '_data', 'stake.yml');
const OUTPUT_PATH = path.resolve(__dirname, 'stake-events.json');

function normalizeEventUrl(rawUrl, fallbackUrl) {
  if (!rawUrl) return fallbackUrl;
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  return `https://local.churchofjesuschrist.org/${rawUrl.replace(/^\/+/, '')}`;
}

async function loadUnits() {
  const raw = await fs.readFile(DATA_PATH, 'utf8');
  const data = loadYaml(raw);
  const wardUnits = (data.meetinghouses || []).flatMap((mh) =>
    (mh.wards || []).map((w) => ({
      id: w.id,
      chqUnitId: w.chqUnitId,
      name: w.name,
      shortName: w.shortName || w.name,
      activityPageUrl: w.activityPageUrl,
      color: w.color,
      defaultAddress: mh.address || '',
    }))
  );
  return [
    {
      id: data.stake.id,
      chqUnitId: data.stake.chqUnitId,
      name: data.stake.name,
      shortName: data.stake.shortName || data.stake.name,
      activityPageUrl: data.stake.activityPageUrl,
      color: data.stake.color,
      defaultAddress: data.meetinghouses?.[0]?.address || '',
    },
    ...wardUnits,
  ];
}

async function fetchBatch(unitIds, endAfter) {
  const docs = [];
  let pageToken = '';
  for (let i = 0; i < 25; i++) {
    const qs = new URLSearchParams({ unitIds: unitIds.join(','), endAfter });
    if (pageToken) qs.set('pageToken', pageToken);
    const res = await fetch(`${ENDPOINT}?${qs}`);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${unitIds.join(',')}`);
    const json = await res.json();
    if (json.meta?.errors?.length) throw new Error(json.meta.errors[0].message);
    docs.push(...(json.response?.docs || []));
    pageToken = json.response?.nextPageToken || '';
    if (!pageToken) break;
  }
  return docs;
}

async function readExistingPayload() {
  try {
    return JSON.parse(await fs.readFile(OUTPUT_PATH, 'utf8'));
  } catch {
    return null;
  }
}

async function main() {
  const units = await loadUnits();
  const unitByChq = new Map(units.map((u) => [u.chqUnitId, u]));

  const endAfter = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const rawDocs = [];
  let succeededUnits = 0;

  for (let i = 0; i < units.length; i += BATCH_SIZE) {
    const batch = units.slice(i, i + BATCH_SIZE).map((u) => u.chqUnitId);
    try {
      rawDocs.push(...(await fetchBatch(batch, endAfter)));
      succeededUnits += batch.length;
    } catch (err) {
      console.error('Batch failed, retrying individually:', batch, err.message);
      for (const id of batch) {
        try {
          rawDocs.push(...(await fetchBatch([id], endAfter)));
          succeededUnits += 1;
        } catch (innerErr) {
          console.error('Unit failed:', id, innerErr.message);
        }
      }
    }
  }

  if (succeededUnits === 0) {
    throw new Error('All unit fetches failed; refusing to overwrite existing stake-events.json.');
  }

  const seen = new Map();
  for (const doc of rawDocs) {
    if (!doc.time?.start || !doc.name) continue;
    if ((doc.c_eventStatus || '').toUpperCase() === 'CANCELLED') continue;
    const unit = (doc.c_linkedUnits || []).map((u) => unitByChq.get(u.id)).find(Boolean);
    if (!unit) continue;
    const key = `${doc.id || doc.uid}:${doc.time.start}`;
    if (seen.has(key)) continue;

    seen.set(key, {
      id: doc.id || String(doc.uid),
      title: doc.name.replace(/\s+/g, ' ').trim(),
      start: doc.time.start,
      end: doc.time.end || doc.time.start,
      allDay: Boolean(doc.c_isAllDayEvent),
      url: normalizeEventUrl(doc.c_eventPagesURL, unit.activityPageUrl),
      unitId: unit.id,
      unitName: unit.name,
      unitShortName: unit.shortName,
      color: unit.color,
    });
  }

  const outputUnits = units.map(({ id, name, shortName, color }) => ({
    id,
    name,
    shortName,
    color,
  }));
  const events = Array.from(seen.values()).sort((a, b) => a.start.localeCompare(b.start));
  const existing = await readExistingPayload();

  if (
    existing &&
    JSON.stringify(existing.events) === JSON.stringify(events) &&
    JSON.stringify(existing.units) === JSON.stringify(outputUnits)
  ) {
    console.log(`No event changes (${events.length} activities across ${units.length} Antioch Stake units).`);
    return;
  }

  const payload = {
    stakeName: 'Antioch California Stake',
    timezone: TIMEZONE,
    syncedAt: new Date().toISOString(),
    units: outputUnits,
    events,
  };

  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`);
  console.log(`Synced ${events.length} activities across ${units.length} Antioch Stake units.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
