import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../../src/services/api/auth';
import { storageService } from '../../src/services/core/storageService';

vi.mock('../../src/services/core/storageService', () => ({
  storageService: { KEYS: { TOKEN: 'token', REFRESH_TOKEN: 'refreshToken' }, get: vi.fn(), set: vi.fn(), remove: vi.fn() },
}));

const fetchMock = vi.fn();
const stored = (token: string | null) =>
  vi.mocked(storageService.get).mockImplementation((key: string) => (key === 'token' ? token : null) as any);
const reply = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body, text: async () => String(body) });
const lastCall = () => fetchMock.mock.calls.at(-1) as [string, RequestInit & { headers: Record<string, string> }];

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  stored('mock-token');
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { vi.restoreAllMocks(); });

describe('token state', () => {
  it('reads the stored token and treats empty as signed out', () => {
    expect(authService.getCurrentToken()).toBe('mock-token');
    expect(authService.hasValidToken()).toBe(true);
    stored('');
    expect(authService.hasValidToken()).toBe(false);
    stored(null);
    expect(authService.hasValidToken()).toBe(false);
  });
});

describe('endpoint calls', () => {
  it.each([
    ['testAdminEndpoint', '/tymg/auth/admin'],
    ['testUserEndpoint', '/tymg/auth/user'],
    ['testVisitorEndpoint', '/maya-sawa/voyeur/count/'],
    ['healthCheck', '/tymg/actuator/health'],
  ] as const)('%s reads %s', async (method, path) => {
    fetchMock.mockResolvedValue(reply({ message: 'ok' }));
    await expect(authService[method]()).resolves.toEqual({ message: 'ok' });
    expect(lastCall()[0]).toContain(path);
  });

  it('sends the bearer token when there is one, and none when signed out', async () => {
    fetchMock.mockResolvedValue(reply({}));
    await authService.testAdminEndpoint();
    expect(lastCall()[1].headers.Authorization).toBe('Bearer mock-token');
    stored(null);
    await authService.testVisitorEndpoint();
    expect(lastCall()[1].headers.Authorization).toBeUndefined();
  });

  it('refuses the admin endpoint without a token and never calls the server', async () => {
    stored(null);
    await expect(authService.testAdminEndpoint()).rejects.toThrow('Access denied');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('passes on HTTP and network errors', async () => {
    fetchMock.mockResolvedValueOnce(reply({}, 500));
    await expect(authService.testAdminEndpoint()).rejects.toThrow('HTTP error! status: 500');
    fetchMock.mockRejectedValueOnce(new Error('Network error'));
    await expect(authService.testAdminEndpoint()).rejects.toThrow('Network error');
  });
});

describe('token introspection', () => {
  it('posts the token and refresh token as a form, escaped', async () => {
    fetchMock.mockResolvedValue(reply({ valid: true }));
    await expect(authService.testAuthIntegration('a b&c')).resolves.toEqual({ valid: true });
    const [url, options] = lastCall();
    expect(url).toContain('/keycloak/introspect');
    expect(options.method).toBe('POST');
    expect(options.headers['Content-Type']).toBe('application/x-www-form-urlencoded');
    expect(options.body).toBe('token=mock-token&refreshToken=a%20b%26c');
  });

  it('reports the status when introspection is refused', async () => {
    fetchMock.mockResolvedValue(reply({}, 401));
    await expect(authService.testAuthIntegration()).rejects.toThrow('Auth integration test failed: 401');
  });
});

describe('batch check', () => {
  it('keeps the other results when one endpoint fails', async () => {
    fetchMock.mockImplementation(async (url: string) => url.includes('/auth/admin') ? reply({}, 403) : reply({ url }));
    const results = await authService.testAllEndpoints();
    expect(results.admin).toBeNull();
    expect(results.user).toMatchObject({ url: expect.stringContaining('/auth/user') });
    expect(results.visitor).not.toBeNull();
    expect(results.healthCheck).not.toBeNull();
    expect(results.authTest).not.toBeNull();
  });
});
