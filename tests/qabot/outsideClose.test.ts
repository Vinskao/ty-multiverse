import { describe, expect, it } from 'vitest';
import { isOutsideChat } from '../../src/scripts/qabot/outsideClose';

const node = (matches: string[] = []) => ({ matches: (selector: string) => selector.split(', ').some(s => matches.includes(s)) }) as unknown as EventTarget;
const chat = node();

describe('closing the chat by clicking outside', () => {
  it('closes on a click on the page', () => {
    expect(isOutsideChat([node(), node()], [chat])).toBe(true);
  });

  it('stays open for clicks inside the chat or its toggle', () => {
    expect(isOutsideChat([node(), chat, node()], [chat])).toBe(false);
  });

  it('stays open for the overlays the chat opens outside its own box', () => {
    for (const overlay of ['.avatar-selector', '.image-modal', '.swal2-container']) {
      expect(isOutsideChat([node(), node([overlay])], [chat]), overlay).toBe(false);
    }
  });
});
