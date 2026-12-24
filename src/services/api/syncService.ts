export interface SyncCharactersResponse { success: boolean; characterCount: number }

const PROBLEMS: Record<number, string> = { 401: '請先重新登入再同步。', 403: '只有管理員可以同步。', 503: '試算表的網址還沒有設定到 Jenkins，暫時無法同步。' };

class SyncService {
  /** Writes every character to the founder's sheet, through /api/sync-characters (administrators only). */
  async syncCharactersToGoogleAppsScript(characters: any[]): Promise<SyncCharactersResponse> {
    const answer = await fetch('/api/sync-characters', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token') ?? ''}` },
      body: JSON.stringify(characters),
      signal: AbortSignal.timeout(60000),
    });
    if (!answer.ok) throw new Error(PROBLEMS[answer.status] ?? '試算表沒有回應，請再試一次。');
    return answer.json();
  }
}

export const syncService = new SyncService();
