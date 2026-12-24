// Which pictures and videos each character has, asked once by the server and shared by every Palais page (docs/PALAIS_SYSTEMS.md).
// The image host has no listing, so each page used to send hundreds of requests of its own just to find out what is missing.
export type PeopleMedia = {
  /** File name without extension ("Miku", "MikuFighting") to its last change, used as ?v= so a replaced picture shows at once. */
  images: Record<string, number>;
  /** Character to video file names without extension, in playing order. */
  videos: Record<string, string[]>;
  builtAt: number;
};
type Head = (file: string) => Promise<number | null>;

const MAX_NUMBERED = 50;
const MAX_GAP = 3; // numbering usually starts at 2, and a deleted video may leave a hole

async function pool<T>(items: T[], limit: number, work: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(limit, queue.length) }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
  }));
}

/** head answers the last change of a file (0 when unknown), null when it does not exist, and throws when the host is unreachable. */
export async function buildPeopleMedia(names: string[], head: Head, now = Date.now(), concurrency = 12): Promise<PeopleMedia> {
  const images: PeopleMedia['images'] = {};
  const videos: PeopleMedia['videos'] = {};
  await pool(names, concurrency, async (name) => {
    const picture = await head(`${name}.png`);
    if (picture !== null) {
      images[name] = picture;
      for (const variant of ['Fighting', 'Ruined']) {
        const found = await head(`${name}${variant}.png`);
        if (found !== null) images[`${name}${variant}`] = found;
      }
    }
    const own: string[] = [];
    if (await head(`${name}.mp4`) !== null) own.push(name);
    for (let index = 1, missing = 0; index <= MAX_NUMBERED && missing < MAX_GAP; index++) {
      if (await head(`${name}${index}.mp4`) !== null) { own.push(`${name}${index}`); missing = 0; } else missing++;
    }
    if (own.length) videos[name] = own;
  });
  return { images, videos, builtAt: now };
}

/** One build at a time; an old answer is still served while a newer one is made, and a failed build keeps the old answer. */
export function createMediaCache(build: () => Promise<PeopleMedia>, maxAgeMs = 30 * 60_000, minRefreshMs = 60_000) {
  let current: PeopleMedia | null = null;
  let running: Promise<PeopleMedia> | null = null;
  const start = () => running ??= build().then((next) => (current = next)).finally(() => { running = null; });
  return async (refresh = false, now = Date.now()): Promise<PeopleMedia> => {
    if (!current) return start();
    const age = now - current.builtAt;
    if (refresh && age > minRefreshMs) return start().catch(() => current!);
    if (age > maxAgeMs) void start().catch(() => undefined);
    return current;
  };
}
