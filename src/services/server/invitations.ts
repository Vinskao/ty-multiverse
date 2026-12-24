import { publicJsonSnapshot } from './homePublicReads';
import { DAY, type Invitation, type ListedInvitation } from '../../scripts/tools/seminar';

const list = publicJsonSnapshot<{ items: ListedInvitation[] }>('/market/invitations', 60_000, 3_600_000, 8_000);
/** The newest seminar. A minute old at most: right after ten the recording is still being made. */
export const latestInvitation = publicJsonSnapshot<Invitation>('/market/invitations/latest', 60_000, 3_600_000, 10_000);
const KEPT = 40;
const days = new Map<string, () => Promise<Invitation>>();

/** Days that have one, newest first. */
export const invitationDays = async () => (await list()).items;

/** One day. Throws for a day without a seminar and while the market server is away. */
export function invitationOf(day: string): Promise<Invitation> {
  if (!DAY.test(day)) return Promise.reject(new Error('Invalid day'));
  if (!days.has(day)) {
    if (days.size >= KEPT) days.delete(days.keys().next().value!);
    days.set(day, publicJsonSnapshot<Invitation>(`/market/invitations/${day}`, 60_000, 86_400_000, 10_000));
  }
  return days.get(day)!();
}
