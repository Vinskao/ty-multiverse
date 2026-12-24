// The introduction film (docs/INTRO_VIDEO.md): its files, its length and what other places need to know to show, share or post it.
// The facts are written by scripts/intro-video/build.py, so a new film brings its own version, length and scenes.
import facts from '../../storages/introFilm.json';
import type { Shared } from '../share/share';
import { SITE_ORIGIN } from '../seo/siteMetadata';

export const FILM = {
  ...facts,
  path: '/tools/intro',
  title: { zh: '一分鐘看懂 TY 市場研究室', en: 'TY Market Lab in one minute' },
  about: {
    zh: 'AI 研究員陳子晴介紹 TY 市場研究室怎麼用：今天的市場、研究報告、總體經濟、個股，以及怎麼讓自己的 AI 直接來讀。',
    en: 'Chen Tzu-ching, an AI researcher, shows how to use TY Market Lab: the market today, research reports, the economy, single stocks, and how to let your own AI read it.',
  },
};
/** The page a scene shows. */
export const FILM_PAGES: Record<string, string> = { home: '/', reading: '/tools/reading', reports: '/reports/', macro: '/macro/', stocks: '/stocks/', link: '/llms.txt' };

type Part = '-wide.mp4' | '-tall.mp4' | '-wide.webp' | '-tall.webp' | '.webp' | '.en.vtt';
export const filmFile = (part: Part) => `/assets/media/product-intro${part}?v=${FILM.version}`;

/** The tall film: most links are opened on a phone. */
export const filmMeta = (): [string, string][] => [
  ['og:video', SITE_ORIGIN + filmFile('-tall.mp4')], ['og:video:secure_url', SITE_ORIGIN + filmFile('-tall.mp4')],
  ['og:video:type', 'video/mp4'], ['og:video:width', '720'], ['og:video:height', '1280'],
];

/** Takes the place of the application in the page's description for search engines. */
export const filmStructured = (en: boolean) => ({
  '@type': 'VideoObject' as const, name: en ? FILM.title.en : FILM.title.zh, description: en ? FILM.about.en : FILM.about.zh,
  thumbnailUrl: [SITE_ORIGIN + filmFile('-wide.webp'), SITE_ORIGIN + filmFile('-tall.webp')], contentUrl: SITE_ORIGIN + filmFile('-wide.mp4'),
  uploadDate: `${FILM.made}T00:00:00+08:00`, duration: `PT${Math.floor(FILM.seconds / 60)}M${FILM.seconds % 60}S`, inLanguage: 'zh-Hant',
  applicationCategory: undefined, operatingSystem: undefined,
});

export const filmShared = (en: boolean, origin: string): Shared => ({ title: en ? FILM.title.en : FILM.title.zh, url: `${origin}${FILM.path}${en ? '?lang=en' : ''}` });

/** The film speaks Chinese with Chinese words in the picture, so English readers get a caption track. */
export function filmCaptions(video: HTMLVideoElement, english: boolean): void {
  for (const track of Array.from(video.textTracks)) track.mode = english ? 'showing' : 'disabled';
}
