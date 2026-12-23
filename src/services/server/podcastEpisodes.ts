export type PodcastEpisode = { id: string; title: string; day: string; audio: string };

const unescape = (text: string) => text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
const taipeiDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei', dateStyle: 'short' });

/** The Chinese episodes of our own feed, newest first. Show notes are left out: the player only needs a title and a file. */
export function podcastEpisodes(xml: string, limit = 30): PodcastEpisode[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const pick = (pattern: RegExp) => pattern.exec(item)?.[1];
    const [title, id, date, audio] = [/<title>([^<]*)<\/title>/, /<guid[^>]*>([^<]+)<\/guid>/, /<pubDate>([^<]+)<\/pubDate>/, /<enclosure url="([^"]+)"/].map(pick);
    if (!title || !id || !date || !audio || /<dc:language>ja/.test(item) || Number.isNaN(Date.parse(date))) return [];
    return [{ id, title: unescape(title), day: taipeiDay.format(new Date(date)), audio: new URL(unescape(audio), 'https://tymultiverse.cc').pathname }];
  }).sort((a, b) => b.day.localeCompare(a.day)).slice(0, limit);
}
