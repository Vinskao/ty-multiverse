/** Trio episodes (Wednesday): voice is "trio:maya@0,chin@7.4,uiobbeci@60.2,..." — who speaks from which second. */
export type TrioSpeaker = 'maya' | 'chin' | 'uiobbeci';
export type TrioTurn = { speaker: TrioSpeaker; start: number };

const BASE = 'https://tymultiverse.cc/images/people/';
const CLIPS: Record<TrioSpeaker, string[]> = {
  maya: ['reporterTrioMaya.mp4'],
  chin: ['reporterTrio陳子晴.mp4', 'reporterTrio陳子晴2.mp4'],
  uiobbeci: ['reporterTrioUiobbeci.mp4'],
};
export const TRIO_POSTER = `${BASE}reporterTrio.png`;

export function parseTrioTimeline(voice: string | undefined): TrioTurn[] {
  if (!voice?.startsWith('trio:')) return [];
  return voice.slice(5).split(',').flatMap(mark => {
    const [speaker, start] = mark.split('@');
    const seconds = Number(start);
    return speaker in CLIPS && Number.isFinite(seconds) ? [{ speaker: speaker as TrioSpeaker, start: seconds }] : [];
  });
}

/** Index of the turn playing at `time` (seconds). */
export function trioTurnAt(turns: TrioTurn[], time: number): number {
  let index = 0;
  turns.forEach((turn, i) => { if (turn.start <= time) index = i; });
  return index;
}

/** A speaker's clips alternate across that speaker's turns (陳子晴 has two). */
export function trioClipUrl(turns: TrioTurn[], index: number): string {
  const speaker = turns[index]?.speaker ?? 'maya';
  const ownTurn = turns.slice(0, index).filter(turn => turn.speaker === speaker).length;
  const clips = CLIPS[speaker];
  return BASE + encodeURIComponent(clips[ownTurn % clips.length]);
}

/** Loop the speaking presenter's clip and switch when the narration reaches the next turn. */
export function bindTrioPlayback(list: HTMLElement, audio: HTMLAudioElement, video: HTMLVideoElement, voice: string) {
  const turns = parseTrioTimeline(voice);
  video.poster = TRIO_POSTER;
  video.loop = true;
  let current = -1;
  const show = () => {
    const index = trioTurnAt(turns, audio.currentTime);
    if (index === current) return;
    current = index;
    video.src = trioClipUrl(turns, index);
    if (!audio.paused) void video.play().catch(() => {});
  };
  show();
  audio.addEventListener('timeupdate', show);
  audio.addEventListener('seeked', show);
  audio.addEventListener('play', () => list.querySelectorAll('audio').forEach(other => { if (other !== audio) other.pause(); }));
  audio.addEventListener('playing', () => { show(); void video.play().catch(() => {}); });
  for (const event of ['pause', 'waiting', 'ended', 'error']) audio.addEventListener(event, () => video.pause());
}
