// Who may be chosen in the chat. Only administrators see every character; everybody else, signed in or not,
// sees the three researchers. The server keeps the same rule for the portraits (services/server/avatarImage.ts).
export const RESEARCHERS = ['Maya', '陳子晴', 'Uiobbeci'];

export async function chatSpecialists(admin: boolean, everybody: () => Promise<string[]>): Promise<string[]> {
  if (!admin) return [...RESEARCHERS];
  try {
    const names = await everybody();
    return names.includes('Maya') ? names : ['Maya', ...names];
  } catch (error) {
    console.warn('Character list unavailable', error);
    return [...RESEARCHERS];
  }
}
