// The part of the systems board that runs in the browser; kept apart so that the lists and the dictionary stay on the server.
/** "2026-12-25" is today's date in Taipei, three days without a new one is late. */
export function isLate(day: string, now = new Date(), allowed = 3): boolean {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(now);
  return (Date.parse(today) - Date.parse(day)) / 86_400_000 > allowed;
}

/** What the two public lists say: how many there are and the newest date. */
export function readLive(kind: 'reading' | 'cards', data: any): { figure?: number; day: string } | null {
  const days: string[] = kind === 'reading' ? (data?.episodes ?? []).map((one: any) => one.day) : (data?.kinds ?? []).flatMap((one: any) => one.issues ?? []);
  const day = days.filter(one => /^\d{4}-\d{2}-\d{2}$/.test(one)).sort().at(-1);
  if (!day) return null;
  return kind === 'cards' ? { figure: data.kinds.length, day } : { day };
}
