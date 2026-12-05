/** 人物關係：型別、分類與取資料（純邏輯，不碰 DOM）。後端見 PeopleRelationshipController。 */

export type Relationship = {
  name: string;
  codeName?: string | null;
  kind: string;
  label: string;
  labelEn?: string | null;
  /** 慾望／愛／友誼，各 0~100，基礎 0。 */
  lust: number;
  love: number;
  friendship: number;
  hatred: number;
  /** manual / manual-reverse / derived / none */
  source: string;
};

export type Tone = 'love' | 'lust' | 'friendship' | 'hatred' | 'neutral';
export type StatKey = 'friendship' | 'love' | 'lust' | 'hatred';

/** 最強的那個值到這個門檻才上色（參考遊戲：好感 15 起算「相處中」）。 */
const TONE_THRESHOLD = 15;
export type Lang = 'en' | 'zh';

/** 顏色看最強的那個值；平手時愛 > 慾望 > 友誼；都低於門檻就是中性。 */
export function toneOf(r: Pick<Relationship, StatKey>): Tone {
  const top = Math.max(r.lust, r.love, r.friendship, r.hatred);
  if (top < TONE_THRESHOLD) return 'neutral';
  if (r.love === top) return 'love';
  if (r.lust === top) return 'lust';
  return r.friendship === top ? 'friendship' : 'hatred';
}

/** 四項分數都顯示，包含零分。 */
export function barsOf(r: Pick<Relationship, StatKey>): { key: StatKey; value: number }[] {
  return [
    { key: 'friendship', value: r.friendship },
    { key: 'love', value: r.love },
    { key: 'lust', value: r.lust },
    { key: 'hatred', value: r.hatred },
  ];
}

export function labelFor(r: Relationship, lang: Lang): string {
  return lang === 'en' && r.labelEn ? r.labelEn : r.label;
}

export function strongestRelationships(list: Relationship[], limit: number): Relationship[] {
  const total = (r: Relationship) => r.love + r.lust + r.friendship + r.hatred;
  return [...list].sort((a, b) => total(b) - total(a)).slice(0, limit);
}

export function parseRelationships(body: unknown): Relationship[] {
  const data = (body as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) return [];
  const out: Relationship[] = [];
  for (const row of data) {
    if (!row || typeof row !== 'object' || typeof (row as Relationship).name !== 'string' || !(row as Relationship).name) continue;
    const r = row as Relationship;
    const clamp = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : 0);
    out.push({ ...r, lust: clamp(r.lust), love: clamp(r.love), friendship: clamp(r.friendship), hatred: clamp(r.hatred), label: String(r.label ?? ''), kind: String(r.kind ?? 'none'), source: String(r.source ?? 'none') });
  }
  return out;
}

export async function fetchRelationships(
  name: string,
  apiBase: string,
  fetcher: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<Relationship[]> {
  const res = await fetcher(`${apiBase}/people/relationships/${encodeURIComponent(name)}`, { signal });
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`relationships request failed: ${res.status}`);
  return parseRelationships(await res.json());
}
