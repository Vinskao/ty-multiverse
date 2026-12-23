import { presenterForAudio } from '../learn/presenterSchedule';
import { parseTrioTimeline, speakersIn } from '../learn/trioPlayback';

type Episode = { productType?: string; day?: string; title?: string | null; createdAt?: string; voice?: string; presenter?: string | null };

/** The newest daily reading this researcher spoke in (duo days were read by Uiobbeci). */
export function latestEpisodeOf(items: Episode[], researcher: string): { day: string; title: string } | null {
  const spoke = (item: Episode) => {
    const turns = parseTrioTimeline(item.voice);
    if (turns.length) return (speakersIn(turns) as string[]).includes(researcher);
    const presenter = presenterForAudio(item.createdAt, item.voice, item.presenter);
    return presenter === researcher || (presenter === 'duo' && researcher === 'uiobbeci');
  };
  const found = items.filter(item => item.productType === 'daily' && item.day && item.title && spoke(item))
    .sort((a, b) => b.day!.localeCompare(a.day!))[0];
  return found ? { day: found.day!, title: found.title! } : null;
}
