export type AudioItem = { productType: string; code: string; revision: number; day?: string; createdAt?: string };

/** The Chinese recording of a day's reading, or null while it is still being made. */
export function audioOf(items: AudioItem[], day: string): string | null {
  const item = items.find(row => row.productType === 'daily' && row.day === day);
  return item ? `/api/market/audio/${encodeURIComponent(item.productType)}/${encodeURIComponent(item.code)}/${item.revision}` : null;
}
