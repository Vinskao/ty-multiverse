// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePeopleManagement } from '../../src/services/hooks/usePeopleService';

const { makeRequest } = vi.hoisted(() => ({ makeRequest: vi.fn() }));
vi.mock('../../src/services/api/apiService', () => ({
  apiService: { makeRequest },
  ApiError: Error,
}));

const weapon = { name: 'Staff', owner: 'Maya & Chin', attributes: '', baseDamage: 0 };

beforeEach(() => {
  makeRequest.mockReset();
  makeRequest.mockImplementation(async (_baseUrl, path, method, body) => {
    if (path === '/people/get-all' && method === 'POST') return { data: [{ name: weapon.owner }] };
    if (path === '/weapons' && method === 'GET') return { data: [weapon] };
    if (path === '/weapons' && method === 'POST') return { data: body };
    if (path === '/people/damageWithWeapon?name=Maya%20%26%20Chin' && method === 'GET') return { data: 0 };
    throw new Error(`Unexpected request: ${method} ${path}`);
  });
});

describe('usePeopleManagement', () => {
  it('loads people and weapons when the panel mounts', async () => {
    const { result } = renderHook(() => usePeopleManagement());
    expect(result.current.loading).toBe(true);

    await waitFor(() => {
      expect(result.current.people).toEqual([{ name: weapon.owner }]);
      expect(result.current.weapons).toEqual([weapon]);
      expect(result.current.loading).toBe(false);
    });
  });

  it('saves a weapon and keeps zero as a valid damage result', async () => {
    const { result } = renderHook(() => usePeopleManagement());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      expect(await result.current.saveWeapon(weapon)).toEqual(weapon);
      expect(await result.current.calculateDamage(weapon.owner)).toBe(0);
    });

    expect(result.current.error).toBeNull();
  });

  it('reports an initial request failure and lets the user clear it', async () => {
    makeRequest.mockRejectedValueOnce(new Error('People service unavailable'));
    const { result } = renderHook(() => usePeopleManagement());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe('People service unavailable');
      expect(result.current.weapons).toEqual([weapon]);
    });
    act(() => result.current.clearError());
    expect(result.current.error).toBeNull();
  });
});
