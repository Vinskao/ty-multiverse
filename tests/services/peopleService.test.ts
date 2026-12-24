import { beforeEach, expect, it, vi } from 'vitest';
import { peopleService } from '../../src/services/api/peopleService';

const { makeRequest } = vi.hoisted(() => ({ makeRequest: vi.fn() }));
vi.mock('../../src/services/api/apiService', () => ({ apiService: { makeRequest }, ApiError: Error }));

beforeEach(() => makeRequest.mockReset());

it('asks for damage with the name encoded and keeps zero as a valid result', async () => {
  makeRequest.mockResolvedValue({ data: 0 });
  expect(await peopleService.calculateDamageAndWait('Maya & Chin')).toBe(0);
  expect(makeRequest.mock.calls[0][1]).toBe('/people/damageWithWeapon?name=Maya%20%26%20Chin');
});

it('returns the people it was given', async () => {
  makeRequest.mockResolvedValue({ data: [{ name: 'Maya' }] });
  expect(await peopleService.getAllPeopleAndWait()).toEqual([{ name: 'Maya' }]);
});
