// Who may be chosen in the chat. Only administrators see every character; everybody else, signed in or not,
// sees the research team. The server keeps the same rule for the portraits (services/server/avatarImage.ts).
export const RESEARCHERS = ['Maya', '陳子晴', 'Uiobbeci'];
/** Research assistants (owner, 2026-12-28) and the head-only picture visitors get: public/assets/researcher-<id>.webp. */
export const ASSISTANTS: Record<string, string> = { Kagura: 'kagura', Shuan: 'shuan', Yui: 'yui', Doire: 'doire' };
export const TEAM = [...RESEARCHERS, ...Object.keys(ASSISTANTS)];

export async function chatSpecialists(admin: boolean, everybody: () => Promise<string[]>): Promise<string[]> {
  if (!admin) return [...TEAM];
  try {
    const names = await everybody();
    return names.includes('Maya') ? names : ['Maya', ...names];
  } catch (error) {
    console.warn('Character list unavailable', error);
    return [...TEAM];
  }
}
