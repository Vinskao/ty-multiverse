export type PresenterId = 'maya' | 'chin' | 'uiobbeci' | 'duo' | 'trio' | 'cast';

export function dailyReadingTitle(presenterNames: string[], language: 'zh' | 'en' = 'en'): string {
  const names = presenterNames.filter(Boolean).join(language === 'zh' ? '與' : ' & ');
  return language === 'zh' ? `${names}研究員每日精讀` : `${names} Daily Reading`;
}

// Date is the audio record creation time, interpreted in Taipei.
// `presenter` is who actually read it, stored at recording time (2026-12-09); it always wins over guessing from the voice.
// `cast` (since 2026-12-24): two researchers, each reading her own field; the names come from the voice timeline.
const RECORDED: readonly string[] = ['maya', 'chin', 'uiobbeci', 'duo', 'trio', 'cast'];
export const MAYA_VOICE = 'zh-CN-XiaoxiaoNeural';  // Maya in Chinese; maya-sawa config/market-presenters.json
export function presenterForAudio(createdAt?: string, voice?: string, presenter?: string | null): PresenterId {
  if (typeof presenter === 'string' && RECORDED.includes(presenter)) return presenter as PresenterId;
  if (typeof voice === 'string' && voice.startsWith('trio:')) return 'trio';
  if (typeof voice === 'string' && voice.startsWith('cast:')) return 'cast';
  if (voice === MAYA_VOICE) return 'maya';
  if (voice === 'duo:maya+uiobbeci' || voice === 'test:duo' || voice === 'duo:uiobbeci:maya-pending') return 'duo';
  if (voice === 'zh-CN-XiaoyiNeural' || voice === 'zh-CN-Xiaoxiao2:DragonHDFlashLatestNeural' || voice === 'test:uiobbeci') return 'uiobbeci';
  // Since 2026-12-08 the Xiaoqi voice belongs to 陳子晴 (Chin); Maya only reads the Japanese version.
  if (voice === 'test:maya') return 'maya';
  if (typeof voice === 'string' && voice) return 'chin';
  const date = createdAt ? new Date(createdAt) : new Date(NaN);
  if (Number.isNaN(date.getTime())) return 'chin';
  const day = new Date(date.getTime() + 8 * 60 * 60 * 1000).getUTCDay();
  return (['duo', 'chin', 'duo', 'chin', 'uiobbeci', 'chin', 'uiobbeci'] as const)[day];
}
