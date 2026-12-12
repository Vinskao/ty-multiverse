// The overview videos play in rounds, with no repeats within a round,
// joined by a cross-fade: the next clip starts under the current one while the current one fades out.
// iOS (low-power mode, data saver) blocks autoplay and shows a native play button, so we force
// muted + play() and retry on the first touch / scroll / tab return.
export const CATALOG_FADE_SECONDS = 1;
const START_GRACE_SECONDS = 2;
const BROKEN_RETRY_MS = 30_000;
const WATCHDOG_MS = 3000;

export const CATALOG_CLIP_BASE = 'https://tymultiverse.cc/images/people/walking';
export const CATALOG_MAX_NUMBERED_CLIPS = 200;
/** prison.mp4, palais.mp4 series (and their numbered successors) only join the rotation for viewers allowed to see the full presenter (data-full="true"). */
export const RESTRICTED_CLIP_BASES = [
  'https://tymultiverse.cc/images/people/prison',
  'https://tymultiverse.cc/images/people/palais',
];
export const RESTRICTED_CLIP_BASE = RESTRICTED_CLIP_BASES[0];

/** Finds one restricted series: name.mp4, then name2.mp4 through the first missing number. */
export async function discoverRestrictedClips(
  exists: (url: string) => Promise<boolean>,
  base = RESTRICTED_CLIP_BASE,
  max = CATALOG_MAX_NUMBERED_CLIPS,
): Promise<string[]> {
  const clips: string[] = [];
  for (let number = 1; number <= max; number += 1) {
    const url = number === 1 ? `${base}.mp4` : `${base}${number}.mp4`;
    try {
      if (!await exists(url)) break;
      clips.push(url);
    } catch {
      break;
    }
  }
  return clips;
}

/** Finds the consecutive numbered playlist (walking2.mp4 through the first missing number). */
export async function discoverNumberedClips(
  exists: (url: string) => Promise<boolean>,
  base = CATALOG_CLIP_BASE,
  max = CATALOG_MAX_NUMBERED_CLIPS,
): Promise<string[]> {
  const clips: string[] = [];
  for (let number = 2; number <= max; number += 1) {
    try {
      if (!await exists(`${base}${number}.mp4`)) break;
      clips.push(`${base}${number}.mp4`);
    } catch {
      break;
    }
  }
  return clips;
}

/** The image server labels mp4 files text/plain, so only a missing file or an HTML error page counts as absent. */
export async function clipExists(url: string): Promise<boolean> {
  const response = await fetch(url, { method: 'HEAD' });
  return response.ok && !/html/i.test(response.headers.get('Content-Type') || '');
}

export function keepCatalogVideoPlaying(root: ParentNode = document, fadeSeconds = CATALOG_FADE_SECONDS): { add(url: string, options?: { restricted?: boolean }): void } | undefined {
  const all = Array.from(root.querySelectorAll<HTMLVideoElement>('.learn-catalog-video video'));
  if (!all.length) return undefined;
  const container = all[0].parentElement;
  const broken = new Set<HTMLVideoElement>();
  const restricted = new Set<HTMLVideoElement>();
  const allowed = (video: HTMLVideoElement) => !restricted.has(video) || (container as HTMLElement | null)?.dataset.full === 'true';
  let active = all[0];
  let fading = false;
  const played = new Set([active]);
  const preloaded = new Set<HTMLVideoElement>();
  const preload = (video: HTMLVideoElement) => {
    if (!allowed(video) || preloaded.has(video)) return;
    preloaded.add(video);
    video.preload = 'auto';
    if (video !== active) video.load();
  };

  const prepare = (video: HTMLVideoElement, visible: boolean) => {
    video.muted = true;
    video.defaultMuted = true;
    video.loop = false;
    video.controls = false;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.style.opacity = visible ? '1' : '0';
    video.addEventListener('error', () => {
      broken.add(video);
      video.style.opacity = '0';
      setTimeout(() => broken.delete(video), BROKEN_RETRY_MS); // a clip that failed once (network, low power) gets another chance
      if (video === active) recover();
      else if (active.ended) advance();
    });
  };
  all.forEach((video, index) => prepare(video, index === 0));

  const play = (video: HTMLVideoElement) => {
    const result = video.play();
    if (result && typeof result.catch === 'function') result.catch(() => {});
  };
  const nextPlayable = (): HTMLVideoElement | undefined => {
    const candidates = all.filter(video => video !== active && !broken.has(video) && allowed(video));
    if (!candidates.length) return active;
    candidates.forEach(preload);
    let remaining = candidates.filter(video => !played.has(video));
    if (!remaining.length) {
      played.clear();
      played.add(active);
      remaining = candidates;
    }
    const ready = remaining.filter(video => video.readyState >= 2);
    return ready[Math.floor(Math.random() * ready.length)];
  };
  const advance = () => {
    if (fading) return;
    const incoming = nextPlayable();
    if (!incoming) return; // keep the outgoing frame until an unplayed clip has data
    if (incoming === active) { active.currentTime = 0; play(active); return; } // only one clip works: plain loop
    fading = true;
    const outgoing = active;
    incoming.currentTime = 0;
    play(incoming);
    incoming.style.opacity = '1';
    outgoing.style.opacity = '0';
    active = incoming;
    played.add(incoming);
    setTimeout(() => {
      outgoing.pause();
      outgoing.currentTime = 0;
      fading = false;
    }, fadeSeconds * 1000);
    // The switch is only real once the new clip moves: if it never started, bring the old one back instead of leaving a black frame.
    setTimeout(() => {
      if (active !== incoming || (incoming.currentTime >= 0.1 && !incoming.paused)) return;
      broken.add(incoming);
      setTimeout(() => broken.delete(incoming), BROKEN_RETRY_MS);
      incoming.style.opacity = '0';
      outgoing.style.opacity = '1';
      outgoing.currentTime = 0;
      active = outgoing;
      play(outgoing);
    }, (fadeSeconds + START_GRACE_SECONDS) * 1000);
  };
  /** The active clip failed: fade to another one that works, or, when none does, show the poster behind the frame. */
  const recover = () => {
    const other = all.find(video => video !== active && !broken.has(video) && allowed(video));
    if (!other) return;
    fading = false;
    active = other;
    played.add(other);
    other.currentTime = 0;
    other.style.opacity = '1';
    play(other);
  };

  const wire = (video: HTMLVideoElement) => {
    video.addEventListener('timeupdate', () => {
      if (video !== active || fading || !Number.isFinite(video.duration) || video.duration <= 0) return;
      if (video.duration - video.currentTime <= fadeSeconds) advance();
    });
    video.addEventListener('ended', () => { if (video === active) advance(); });
    const resumeWhenReady = () => {
      if (active.ended) advance();
      else if (video === active && video.paused) play(video);
    };
    video.addEventListener('loadeddata', resumeWhenReady);
    video.addEventListener('canplay', resumeWhenReady);
    video.addEventListener('playing', () => { (container as HTMLElement | null)?.classList.add('is-playing'); });
    video.addEventListener('pause', () => { if (video === active && !video.ended && !fading && !document.hidden) play(video); });
  };
  all.forEach(wire);

  all.forEach(preload);
  play(active);
  // Watchdog: a clip that stops advancing without any event (stalled network, iOS suspending media) is nudged, then reloaded.
  let lastTime = -1;
  let stalled = 0;
  setInterval(() => {
    if (document.hidden || fading) return;
    if (active.ended) { advance(); return; }
    const stuck = active.paused || (active.currentTime === lastTime && !active.ended);
    lastTime = active.currentTime;
    stalled = stuck ? stalled + 1 : 0;
    if (!stuck) return;
    if (stalled >= 3) { stalled = 0; active.load(); }
    play(active);
  }, WATCHDOG_MS);
  const resume = () => {
    if (active.ended) advance();
    else if (active.paused) play(active);
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) resume(); });
  for (const type of ['touchstart', 'pointerdown', 'click', 'scroll', 'keydown']) {
    document.addEventListener(type, resume, { once: true, passive: true });
  }

  return {
    add(url: string, options: { restricted?: boolean } = {}) {
      if (!container) return;
      const video = document.createElement('video');
      video.src = url;
      video.preload = 'none';
      if (options.restricted) restricted.add(video);
      video.setAttribute('disablepictureinpicture', '');
      video.tabIndex = -1;
      prepare(video, false);
      wire(video);
      container.append(video);
      all.push(video);
      preload(video);
    },
  };
}
