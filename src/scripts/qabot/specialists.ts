// Who may be chosen in the chat. Only administrators see every character; everybody else, signed in or not,
// sees the research team. The server keeps the same rule for the portraits (services/server/avatarImage.ts).
export const RESEARCHERS = ['Maya', '陳子晴', 'Uiobbeci'];
/** Research assistants (owner, 2026-12-28). */
export const ASSISTANTS = ['Kagura', 'Shuan', 'Yui', 'Doire'];
export const TEAM = [...RESEARCHERS, ...ASSISTANTS];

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
