import { describe, expect, it, vi } from 'vitest';
import { assignAssistant } from '../../src/services/server/assistantAssignment';

const folder = '1GgSBrRyYQ-ggI7R4KZ6cA-KkH4rnCD7R';
const credentials = { client_id: 'client', client_secret: 'secret', refresh_token: 'refresh' };
const request = (name = '花 子', authorization = 'Bearer test') => new Request('https://site.test/api/people/assistant', {
  method: 'POST', headers: { Authorization: authorization, 'Content-Type': 'application/json' },
  body: JSON.stringify({ name, folder: 'other', url: 'https://other.test' }),
});
const deps = (fetcher: typeof fetch) => ({
  fetcher, credentials, authUrl: 'https://site.test/auth/admin', imageBaseUrl: 'https://images.test/people',
});

describe('assistant assignment', () => {
  it('does not contact Drive if the token lacks permission', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 403 }));
    expect((await assignAssistant(request(), deps(fetcher))).status).toBe(403);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('rejects a path in place of a character name', async () => {
    const fetcher = vi.fn();
    expect((await assignAssistant(request('../other'), deps(fetcher))).status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('uploads the original PNG to the fixed folder and confirms the Drive ID', async () => {
    const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const session = 'https://www.googleapis.com/upload/drive/v3/files?upload_id=example';
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ data: { user: 'admin' } }))
      .mockResolvedValueOnce(Response.json({ access_token: 'drive-token' }))
      .mockResolvedValueOnce(Response.json({ files: [] }))
      .mockResolvedValueOnce(new Response(png))
      .mockResolvedValueOnce(new Response(null, { headers: { Location: session } }))
      .mockResolvedValueOnce(Response.json({ id: 'drive-file' }));
    const result = await assignAssistant(request(), deps(fetcher));
    expect(await result.json()).toEqual({ id: 'drive-file' });
    expect(fetcher.mock.calls[3][0]).toBe('https://images.test/people/%E8%8A%B1%20%E5%AD%90.png');
    expect(JSON.parse(String(fetcher.mock.calls[4][1]?.body))).toEqual({ name: '花 子.png', parents: [folder] });
    expect(fetcher.mock.calls[5]).toEqual([session, expect.objectContaining({ method: 'PUT', body: png.buffer })]);
  });

  it('returns an existing assignment when retried', async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ data: { user: 'admin' } }))
      .mockResolvedValueOnce(Response.json({ access_token: 'drive-token' }))
      .mockResolvedValueOnce(Response.json({ files: [{ id: 'existing' }] }));
    const result = await assignAssistant(request("O'Neil"), deps(fetcher));
    expect(await result.json()).toEqual({ id: 'existing' });
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(new URL(String(fetcher.mock.calls[2][0])).searchParams.get('q')).toContain("name = 'O\\'Neil.png'");
  });
});
