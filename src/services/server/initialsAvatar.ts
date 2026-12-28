// What everybody but an administrator sees for a member of the research team: initials on a colour, as in Teams
// (owner, 2026-12-28; before that a blurred photo). White on each colour is at least 4.5:1.
const LOOK: Record<string, { zh: string; en: string; colour: string }> = {
  Maya: { zh: 'MA', en: 'MA', colour: '#8a5a00' },
  陳子晴: { zh: '子晴', en: 'CT', colour: '#0f6c81' },
  Uiobbeci: { zh: 'UI', en: 'UI', colour: '#7a3e9d' },
  Kagura: { zh: 'KA', en: 'KA', colour: '#b3261e' },
  Shuan: { zh: 'SH', en: 'SH', colour: '#2b5fb3' },
  Yui: { zh: 'YU', en: 'YU', colour: '#a8326f' },
  Doire: { zh: 'DO', en: 'DO', colour: '#2e7038' },
};

export const hasInitials = (name: string) => Object.hasOwn(LOOK, name);

export function initialsAvatar(name: string, english: boolean): string {
  const { zh, en, colour } = LOOK[name];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64"><rect width="64" height="64" fill="${colour}"/>`
    + `<text x="32" y="33" fill="#fff" font-family="system-ui,'Segoe UI','Noto Sans TC','Microsoft JhengHei',sans-serif" font-size="24" font-weight="600" text-anchor="middle" dominant-baseline="central">${english ? en : zh}</text></svg>`;
}
