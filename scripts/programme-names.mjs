/**
 * programme-names.mjs — read docs/notations/programme.json with the event's real names put back.
 *
 * This repo is public, so programme.json carries neutral labels for private names (a venue is
 * "Club Venue"). A build for the real event points NOTATIONS_NAMES at a private JSON file kept
 * outside this repo:
 *
 *   { "Club Venue": "<real name>", "CLUB VENUE": "<REAL NAME>" }
 *
 * Every string in the programme is rewritten with it (exact text, longest label first) BEFORE
 * project ids are made, so ids, labels and texts are what the event published.
 * NOTATIONS_NAMES unset: the neutral labels are used as they are.
 * NOTATIONS_NAMES set but unreadable or not a JSON object: the build stops and says so.
 */
import fs from 'node:fs/promises'

/** [[label, real], ...] from the file named by env.NOTATIONS_NAMES, longest label first; [] when unset. */
export const loadNames = async (env = process.env) => {
  const file = env.NOTATIONS_NAMES
  if (!file) return []
  let map
  try {
    map = JSON.parse(await fs.readFile(file, 'utf8'))
  } catch (e) {
    throw new Error(`NOTATIONS_NAMES: cannot read ${file} as JSON (${e.code || e.message})`)
  }
  if (!map || typeof map !== 'object' || Array.isArray(map)) throw new Error('NOTATIONS_NAMES: the file must hold one JSON object { "label": "name" }')
  return Object.entries(map)
    .filter(([k, v]) => k && typeof v === 'string')
    .sort((a, b) => b[0].length - a[0].length)
}

/** The same value with every label replaced in every string (objects and arrays walked). */
export const applyNames = (value, pairs) => {
  if (!pairs.length) return value
  if (typeof value === 'string') return pairs.reduce((s, [k, v]) => s.split(k).join(v), value)
  if (Array.isArray(value)) return value.map((x) => applyNames(x, pairs))
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, applyNames(v, pairs)]))
  return value
}

/** programme.json parsed, with the private names applied when NOTATIONS_NAMES is set. */
export const readProgramme = async (file, env = process.env) =>
  applyNames(JSON.parse(await fs.readFile(file, 'utf8')), await loadNames(env))
