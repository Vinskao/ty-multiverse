import workGreetings from '../../storages/assistantGreetings.json';
// Welcome and idle-reminder lines are edited in the sheet (tab greetings) and served by maya-sawa.
export type Greetings = { welcome: string[]; saucy: string[] };

export const REMINDER_DELAY_MS = 30 * 60 * 1000;

const FALLBACK: Record<string, string> = { chinese: '嗨，想聊什麼？', english: 'Hi, what would you like to talk about?' };
const cache = new Map<string, Greetings>();
// What the research assistants say to everybody but an administrator (owner, 2026-12-28); administrators get the sheet's lines.
const WORK: Record<string, Record<'chinese' | 'english', Greetings>> = workGreetings;

async function getJson(url: string): Promise<any> {
  try {
    const response = await fetch(url);
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export async function loadGreetings(base: string, name: string, language: string, admin: boolean): Promise<Greetings> {
  if (!admin && Object.hasOwn(WORK, name)) return WORK[name][language === 'english' ? 'english' : 'chinese'];
  const url = `${base}/qa/greetings?name=${encodeURIComponent(name)}&language=${language}`;
  let found = cache.get(url);
  if (!found) {
    const body = await getJson(url);
    if (body?.welcome?.length) {
      found = { welcome: body.welcome, saucy: body.saucy ?? [] };
      cache.set(url, found);
    }
  }
  return found ?? { welcome: [FALLBACK[language] ?? FALLBACK.chinese], saucy: [] };
}

/** Characters that have welcome lines; null when unknown. */
export async function loadGreetingNames(base: string): Promise<string[] | null> {
  const body = await getJson(`${base}/qa/greetings/names`);
  return body?.names?.length ? body.names : null;
}

export function shouldRemind(chat: { loggedIn: boolean; sent: number; chatOpen: boolean; pageVisible: boolean; thinking: boolean }): boolean {
  return chat.loggedIn && chat.sent < 1 && chat.chatOpen && chat.pageVisible && !chat.thinking;
}
