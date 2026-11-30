export type DressLength = 'mini' | 'knee' | 'midi' | 'maxi';
export type SleeveType = 'none' | 'short' | 'long';
export type NecklineType = 'scoop' | 'v' | 'round' | 'collar' | 'square';

export interface DressSpec {
  id: string;
  name: string;
  length: DressLength;
  flare: number;
  sleeve: SleeveType;
  neckline: NecklineType;
  color: string;
  glbUrl?: string;
}

export const SAMPLE_CATALOG: DressSpec[] = [
  { id: 'aurora', name: 'Aurora A-Line', length: 'midi', flare: 0.6, sleeve: 'none', neckline: 'scoop', color: '#CDAA6B' },
  { id: 'midnight', name: 'Midnight Slip', length: 'maxi', flare: 0.25, sleeve: 'none', neckline: 'v', color: '#1B1A2E' },
  { id: 'ember', name: 'Ember Bodycon', length: 'knee', flare: 0.05, sleeve: 'short', neckline: 'round', color: '#8C2F1F' },
  { id: 'ivory', name: 'Ivory Shirt Dress', length: 'midi', flare: 0.35, sleeve: 'long', neckline: 'collar', color: '#F5ECD9' },
  { id: 'emerald', name: 'Emerald Maxi', length: 'maxi', flare: 0.7, sleeve: 'short', neckline: 'v', color: '#1F5B4A' },
  { id: 'noir', name: 'Noir Mini', length: 'mini', flare: 0.4, sleeve: 'none', neckline: 'square', color: '#111111' },
];

export const FABRIC_SWATCHES: string[] = [
  '#CDAA6B',
  '#F5ECD9',
  '#1B1A2E',
  '#8C2F1F',
  '#1F5B4A',
  '#111111',
  '#6C583E',
];

export async function loadCatalogManifest(): Promise<DressSpec[]> {
  try {
    const res = await fetch('/garments/garments.json');
    if (!res.ok) return SAMPLE_CATALOG;
    const json = await res.json();
    if (Array.isArray(json?.garments) && json.garments.length > 0) {
      return json.garments as DressSpec[];
    }
  } catch {
    // Fallback to hardcoded SAMPLE_CATALOG
  }
  return SAMPLE_CATALOG;
}
