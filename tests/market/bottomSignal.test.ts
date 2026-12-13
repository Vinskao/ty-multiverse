import { describe, expect, it } from 'vitest';
import { bottomSignal, bottomSignalView } from '../../src/scripts/market/bottomSignal';

const series = (code: string, values: number[]) => ({
    code, history: values.map((value, i) => ({ period: `2026-${String(i + 1).padStart(2, '0')}`, value: String(value) })),
});
const weekly = (first: number, last: number) => series('WALCL', [first, ...Array(12).fill(first), last]);
const rrp = series('RRPONTSYD', [2.645, 0.376]);
const signal = (pmi: number[], walcl = weekly(6000, 6000)) => bottomSignal({ indicators: [series('TW_PMI', pmi), walcl, rrp] })!;

describe('bear-market bottom signal', () => {
    it('fires when PMI jumps off a low and the Fed balance sheet is growing', () => {
        const s = signal([48, 46, 45, 48], weekly(6000, 6100));
        expect([s.pmi.met, s.fed.met, s.level]).toEqual([true, true, 'strong']);
    });
    it('does not count a rise that did not start from a three-month low', () => {
        expect(signal([45, 50, 49, 52]).pmi.met).toBe(false);
    });
    it('does not count a small rise or a fall (real 2026-11 readings)', () => {
        expect(signal([50, 48, 46, 47]).pmi.met).toBe(false);
        expect(signal([62.5, 63.4, 62.5, 58.6]).pmi.met).toBe(false);
    });
    it('needs 1% growth over 13 weeks, so reserve-management drift is not a signal', () => {
        const s = signal([48, 46, 45, 48], weekly(6740.6, 6743.1));
        expect([s.fed.met, s.level]).toEqual([false, 'partial']);
    });
    it('reports ON RRP in USD billions for reference only', () => {
        const s = signal([50, 50, 50, 50]);
        expect([s.rrp!.value, s.level]).toEqual([0.376, 'none']);
    });
    it('returns nothing when a required series is missing or too short', () => {
        expect(bottomSignal({ indicators: [rrp] })).toBeNull();
        expect(bottomSignal({ indicators: [series('TW_PMI', [50, 51]), weekly(1, 1)] })).toBeNull();
    });
    it('words the card in both languages', () => {
        const s = signal([48, 46, 45, 48], weekly(6000, 6100));
        expect(bottomSignalView(s, 'zh').badge).toBe('強烈見底訊號');
        expect(bottomSignalView(s, 'en').badge).toBe('Strong bottom signal');
        expect(bottomSignalView(s, 'en').rows).toHaveLength(3);
    });
});
