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
  /** manual / manual-reverse / derived / none */
  source: string;
};

export type Tone = 'love' | 'lust' | 'friendship' | 'neutral';
export type StatKey = 'friendship' | 'love' | 'lust';

/** 最強的那個值到這個門檻才上色（參考遊戲：好感 15 起算「相處中」）。 */
const TONE_THRESHOLD = 15;
export type Lang = 'en' | 'zh';

/** 顏色看最強的那個值；平手時愛 > 慾望 > 友誼；都低於門檻就是中性。 */
export function toneOf(r: Pick<Relationship, 'lust' | 'love' | 'friendship'>): Tone {
  const top = Math.max(r.lust, r.love, r.friendship);
  if (top < TONE_THRESHOLD) return 'neutral';
  if (r.love === top) return 'love';
  if (r.lust === top) return 'lust';
  return 'friendship';
}

/** 要畫的三條進度條；三個值都是 0 時不畫。 */
export function barsOf(r: Pick<Relationship, 'lust' | 'love' | 'friendship'>): { key: StatKey; value: number }[] {
  if (!r.lust && !r.love && !r.friendship) return [];
  return [
    { key: 'friendship', value: r.friendship },
    { key: 'love', value: r.love },
    { key: 'lust', value: r.lust },
  ];
}

export function labelFor(r: Relationship, lang: Lang): string {
  return lang === 'en' && r.labelEn ? r.labelEn : r.label;
}

/** 預設只看「有往來」的人；「顯示全部」才包含完全沒有關係的人。 */
export function visibleRelationships(list: Relationship[], showAll: boolean): Relationship[] {
  return showAll ? list : list.filter((r) => r.source !== 'none');
}

export function parseRelationships(body: unknown): Relationship[] {
  const data = (body as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) return [];
  const out: Relationship[] = [];
  for (const row of data) {
    if (!row || typeof row !== 'object' || typeof (row as Relationship).name !== 'string' || !(row as Relationship).name) continue;
    const r = row as Relationship;
    const clamp = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : 0);
    out.push({ ...r, lust: clamp(r.lust), love: clamp(r.love), friendship: clamp(r.friendship), label: String(r.label ?? ''), kind: String(r.kind ?? 'none'), source: String(r.source ?? 'none') });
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
