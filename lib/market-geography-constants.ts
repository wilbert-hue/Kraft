/**
 * Geography tree for the Absorbent Kraft market model:
 * - Europe groups European countries
 * - U.S. is a standalone top-level region (not under North America)
 */
export const MARKET_REGION_TO_COUNTRIES: Record<string, string[]> = {
  Europe: ['U.K.', 'Germany', 'Italy', 'France', 'Spain', 'Russia', 'Rest of Europe'],
  'U.S.': ['U.S.'],
}

export const MARKET_REGION_PARENT_KEYS = Object.keys(MARKET_REGION_TO_COUNTRIES)

const countrySet = new Set(Object.values(MARKET_REGION_TO_COUNTRIES).flat())

/** Region parent keys + all country keys + Global (for "By Region" / chart heuristics) */
export const MARKET_GEOGRAPHY_KEYS_FOR_REGIONAL_UI: string[] = [
  ...MARKET_REGION_PARENT_KEYS,
  ...countrySet,
  'Global',
]

/** When only Global rows exist but the user picked regions — proportional split (fallback) */
export const MARKET_GLOBAL_TO_REGION_FALLBACK_SHARES: Record<string, number> = {
  Europe: 0.42,
  'U.S.': 0.58,
  'U.K.': 0.09,
  Germany: 0.11,
  Italy: 0.06,
  France: 0.08,
  Spain: 0.05,
  Russia: 0.04,
  'Rest of Europe': 0.07,
}

/**
 * Roll a country into its parent region for chart grouping only when the parent is
 * selected and the country is not explicitly selected — so "Europe + Russia + Spain"
 * stays multiple series instead of collapsing countries into Europe.
 */
export function rollupChildGeographyUnderSelectedParent(
  geography: string,
  selectedGeographies: string[],
  regionToCountries: Record<string, string[]> = MARKET_REGION_TO_COUNTRIES
): string {
  for (const [region, countries] of Object.entries(regionToCountries)) {
    if (
      countries.includes(geography) &&
      selectedGeographies.includes(region) &&
      !selectedGeographies.includes(geography)
    ) {
      return region
    }
  }
  return geography
}
