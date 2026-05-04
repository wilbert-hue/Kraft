/**
 * One-time migration: old organ-perfusion segments → Kraft absorbent paper segments,
 * and trim geographies to Europe + EU countries + solo U.S.
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..')

const KEEP_GEOGRAPHIES = new Set([
  'Europe',
  'U.K.',
  'Germany',
  'Italy',
  'France',
  'Spain',
  'Russia',
  'Rest of Europe',
  'U.S.',
])

const PRODUCT_TYPES = [
  'Unbleached / Natural Brown Absorbent Kraft Paper',
  'Bleached Absorbent Kraft Paper',
  'Semi-Bleached Absorbent Kraft Paper',
  'Specialty Treated Absorbent Kraft Paper',
]
const OLD_ORGANS = ['Liver', 'Heart', 'Lung', 'Kidney']

const BASIS_WEIGHT = [
  'Below 80 GSM',
  '80–120 GSM',
  '121–180 GSM',
  '181–250 GSM',
  'Above 250 GSM',
]
const OLD_APP = [
  'Organ Preservation',
  'Viability Assessment',
  'Physiologic Transport',
  'Reconditioning Marginal Organs',
  'Others (Research Use / Protocol development)',
]

const LAMINATE = [
  'High Pressure Laminates',
  'Compact Laminates',
  'Continuous Pressure Laminates',
  'Technical & Industrial Laminates',
  'Electrical & Electrotechnical Laminates',
  'Other (Specialty Decorative Surface Laminates, etc.)',
]

const END_USE_INDUSTRY = [
  'Building & Construction',
  'Furniture & Interior Fit-Out',
  'Electrical & Electronics',
  'Transportation Interiors',
  'Other (Industrial Surfaces, etc.)',
]

const DISTRIBUTION = ['Direct Sales', 'Indirect (via Distributors)']
const OLD_PERF_TYPES = [
  'Sub-Normothermic Perfusion (20–34°C)',
  'Warm or Normothermic Perfusion (35–37°C)',
]

const END_USER_OTHERS =
  'Others (Research Institutes/Centers, Organ Procurement Organizations, etc.)'

function cloneYearObject(src) {
  if (!src || typeof src !== 'object') return {}
  const o = {}
  for (const [k, v] of Object.entries(src)) {
    if (/^\d{4}$/.test(k) || k === 'CAGR') o[k] = v
  }
  return JSON.parse(JSON.stringify(o))
}

function transformSegmentBlock(block) {
  const out = {}

  out['By Product Type'] = {}
  for (let i = 0; i < 4; i++) {
    out['By Product Type'][PRODUCT_TYPES[i]] = cloneYearObject(block['By Organ Type']?.[OLD_ORGANS[i]])
  }

  out['By Basis Weight'] = {}
  for (let i = 0; i < 5; i++) {
    out['By Basis Weight'][BASIS_WEIGHT[i]] = cloneYearObject(block['Application / Use Case']?.[OLD_APP[i]])
  }

  const eu = block['By End User'] || {}
  const app = block['Application / Use Case'] || {}
  out['By Laminate Application'] = {}
  out['By Laminate Application'][LAMINATE[0]] = cloneYearObject(eu['Hospitals & Clinics'])
  out['By Laminate Application'][LAMINATE[1]] = cloneYearObject(eu['Specialty Clinic/Centers'])
  out['By Laminate Application'][LAMINATE[2]] = cloneYearObject(eu['Transplant Centers'])
  out['By Laminate Application'][LAMINATE[3]] = cloneYearObject(app['Physiologic Transport'])
  out['By Laminate Application'][LAMINATE[4]] = cloneYearObject(app['Reconditioning Marginal Organs'])
  out['By Laminate Application'][LAMINATE[5]] = cloneYearObject(eu[END_USER_OTHERS])

  out['By End-Use Industry'] = {}
  for (let i = 0; i < 5; i++) {
    out['By End-Use Industry'][END_USE_INDUSTRY[i]] = cloneYearObject(block['Application / Use Case']?.[OLD_APP[i]])
  }

  out['By Distribution Channel'] = {}
  out['By Distribution Channel'][DISTRIBUTION[0]] = cloneYearObject(block['By Type']?.[OLD_PERF_TYPES[0]])
  out['By Distribution Channel'][DISTRIBUTION[1]] = cloneYearObject(block['By Type']?.[OLD_PERF_TYPES[1]])

  return out
}

function migrateFile(relPath) {
  const fp = path.join(ROOT, relPath)
  const raw = JSON.parse(fs.readFileSync(fp, 'utf8'))
  const next = {}

  for (const geo of Object.keys(raw)) {
    if (!KEEP_GEOGRAPHIES.has(geo)) continue
    next[geo] = transformSegmentBlock(raw[geo])
  }

  fs.writeFileSync(fp, JSON.stringify(next, null, 2))
  console.log('Wrote', relPath, 'keys:', Object.keys(next).join(', '))
}

migrateFile(path.join('public', 'data', 'value.json'))
migrateFile(path.join('public', 'data', 'volume.json'))

const segPath = path.join(ROOT, 'public', 'data', 'segmentation_analysis.json')
const segmentationGlobal = {
  'By Product Type': Object.fromEntries(PRODUCT_TYPES.map((s) => [s, {}])),
  'By Basis Weight': Object.fromEntries(BASIS_WEIGHT.map((s) => [s, {}])),
  'By Laminate Application': Object.fromEntries(LAMINATE.map((s) => [s, {}])),
  'By End-Use Industry': Object.fromEntries(END_USE_INDUSTRY.map((s) => [s, {}])),
  'By Distribution Channel': Object.fromEntries(DISTRIBUTION.map((s) => [s, {}])),
  'By Region': {
    Europe: {
      'U.K.': {},
      Germany: {},
      Italy: {},
      France: {},
      Spain: {},
      Russia: {},
      'Rest of Europe': {},
    },
    'U.S.': { 'U.S.': {} },
  },
}

fs.writeFileSync(segPath, JSON.stringify({ Global: segmentationGlobal }, null, 2))
console.log('Wrote segmentation_analysis.json')
