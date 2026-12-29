/** Episodes with several researchers: voice is "trio:maya@0,chin@7.4,..." or "cast:chin@0,uiobbeci@60.2" — who speaks from which second. */
type Assistant = 'kagura' | 'shuan' | 'yui' | 'doire';
export type TrioSpeaker = 'maya' | 'chin' | 'uiobbeci' | Assistant;
export type TrioTurn = { speaker: TrioSpeaker; start: number };

const BASE = 'https://tymultiverse.cc/images/people/';
type ClipSet = Partial<Record<TrioSpeaker, string[]>>;
// Mirrors castClips in maya-sawa config/market-presenters.json: YouTube must show the same people.
const TRIO: ClipSet = {
  maya: ['reporterTrioMaya.mp4'],
  chin: ['reporterTrio陳子晴.mp4', 'reporterTrio陳子晴2.mp4'],
  uiobbeci: ['reporterTrioUiobbeci.mp4'],
};
const MAYA_AND_UIOBBECI: ClipSet = {
  maya: ['reporterDuoMaya.mp4', 'reporterDuoMaya2.mp4', 'reporterDuoMaya3.mp4'],
  uiobbeci: ['reporterDuoUiobbeci.mp4'],
};
const SOLO: ClipSet = {
  maya: ['reporterMaya.mp4', 'reporterMaya2.mp4', 'reporterMaya3.mp4'],
  chin: ['reporter陳子晴.mp4'],
  uiobbeci: ['reporterUiobbeci.mp4'],
  kagura: ['reporterKagura.mp4'],
  shuan: ['reporterShuan.mp4', 'reporterShuan2.mp4'],
  yui: ['reporterYui.mp4'],
  doire: ['reporterDoire.mp4', 'reporterDoire2.mp4'],
};
/** Shown until an assistant's clip has loaded: head and shoulders of the business picture (public/assets/reporter-<id>.webp). */
const ASSISTANTS: readonly string[] = ['kagura', 'shuan', 'yui', 'doire'];
/** Shown closer to anybody without full permission, because the clothes leave the belly bare (2026-12-29). The rows are in learn.css
 *  ([data-speaker]) and in maya-sawa's market-presenters.json (publicRows); the cover is drawn for the same rows. */
const CLOSER: readonly string[] = ['kagura', 'doire'];
export const SPEAKER_NAMES: Record<TrioSpeaker, string> = {
  maya: 'Maya', chin: '陳子晴', uiobbeci: 'Uiobbeci', kagura: 'Kagura', shuan: 'Shuan', yui: 'Yui', doire: 'Doire',
};

/** Everyone in the episode, in order of first appearance. */
export const speakersIn = (turns: TrioTurn[]): TrioSpeaker[] => [...new Set(turns.map(turn => turn.speaker))];

/** Names for the title; a full team would not fit in one. */
export function castNames(voice: string | undefined): string {
  const people = speakersIn(parseTrioTimeline(voice));
  return people.length > 3 ? 'TY Multiverse Research' : people.map(who => SPEAKER_NAMES[who]).join(' & ');
}

function clipSet(turns: TrioTurn[], trio: boolean): ClipSet {
  const people = speakersIn(turns);
  // The three sit in the studio; the picture cuts to an assistant outside and back.
  if (people.some(who => ASSISTANTS.includes(who))) return { ...SOLO, ...TRIO };
  if (trio || people.length === 3) return TRIO;
  return people.length === 2 && !people.includes('chin') ? MAYA_AND_UIOBBECI : SOLO;
}
/** The picture behind a turn's clip: an assistant's own head, the three together in a trio episode, otherwise none. */
export function turnPoster(speaker: TrioSpeaker, trio: boolean, full = false): string {
  return ASSISTANTS.includes(speaker) ? `/assets/reporter-${speaker}${CLOSER.includes(speaker) && !full ? '-close' : ''}.webp` : trio ? TRIO_POSTER : '';
}
export const TRIO_POSTER = `${BASE}reporterTrio.png`;

export function parseTrioTimeline(voice: string | undefined): TrioTurn[] {
  if (!voice?.startsWith('trio:') && !voice?.startsWith('cast:')) return [];
  return voice.slice(5).split(',').flatMap(mark => {
    const [speaker, start] = mark.split('@');
    const seconds = Number(start);
    return speaker in SPEAKER_NAMES && Number.isFinite(seconds) ? [{ speaker: speaker as TrioSpeaker, start: seconds }] : [];
  });
}

/** Index of the turn playing at `time` (seconds). */
export function trioTurnAt(turns: TrioTurn[], time: number): number {
  let index = 0;
  turns.forEach((turn, i) => { if (turn.start <= time) index = i; });
  return index;
}

/** A speaker's clips alternate across that speaker's turns; which clips depends on who is in the episode. */
export function trioClipUrl(turns: TrioTurn[], index: number, trio = false): string {
  const speaker = turns[index]?.speaker ?? 'maya';
  const ownTurn = turns.slice(0, index).filter(turn => turn.speaker === speaker).length;
  const clips = clipSet(turns, trio)[speaker] ?? TRIO[speaker]!;
  // An assistant often speaks once an episode, so the second in which the turn starts decides which clip comes first.
  const first = ASSISTANTS.includes(speaker) ? Math.floor(turns[index].start) : 0;
  return BASE + encodeURIComponent(clips[(first + ownTurn) % clips.length]);
}

/** Play the speaker's clip forward, then backward, and switch when the narration reaches the next turn. */
export function bindTrioPlayback(list: HTMLElement, audio: HTMLAudioElement, video: HTMLVideoElement, voice: string) {
  const turns = parseTrioTimeline(voice);
  const trio = voice.startsWith('trio:');
  const studio = trio || turns.some(turn => ASSISTANTS.includes(turn.speaker));
  video.loop = false;
  let current = -1;
  let reversing: ReturnType<typeof setInterval> | undefined;
  const stopReverse = () => { clearInterval(reversing); reversing = undefined; };
  video.addEventListener('ended', () => {
    if (audio.paused || reversing !== undefined) return;
    let last = performance.now();
    reversing = setInterval(() => {
      const now = performance.now();
      video.currentTime = Math.max(0, video.currentTime - Math.min((now - last) / 1000, .2));
      last = now;
      if (video.currentTime > 0) return;
      stopReverse();
      if (!audio.paused) void video.play().catch(() => {});
    }, 50);
  });
  const show = () => {
    const index = trioTurnAt(turns, audio.currentTime);
    if (index === current) return;
    current = index;
    stopReverse();
    const frame = video.closest<HTMLElement>('.presenter-frame');
    const speaker = turns[index]?.speaker ?? 'maya';
    if (frame) { frame.dataset.outside = String(ASSISTANTS.includes(speaker)); frame.dataset.speaker = speaker; }
    video.poster = turnPoster(speaker, studio, frame?.dataset.full === 'true');
    video.src = trioClipUrl(turns, index, trio);
    if (!audio.paused) void video.play().catch(() => {});
  };
  show();
  audio.addEventListener('timeupdate', show);
  audio.addEventListener('seeked', show);
  // Fetched when playback starts: asked for only at an assistant's turn, the picture came seconds late over an empty frame.
  audio.addEventListener('play', () => {
    for (const who of speakersIn(turns)) if (ASSISTANTS.includes(who)) new Image().src = turnPoster(who, trio, video.closest<HTMLElement>('.presenter-frame')?.dataset.full === 'true');
  }, { once: true });
  audio.addEventListener('play', () => list.querySelectorAll('audio').forEach(other => { if (other !== audio) other.pause(); }));
  audio.addEventListener('playing', () => { show(); void video.play().catch(() => {}); });
  for (const event of ['pause', 'waiting', 'ended', 'error']) audio.addEventListener(event, () => { stopReverse(); video.pause(); });
}
