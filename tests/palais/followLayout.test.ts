import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { followLayout, labelWidth } from '../../src/scripts/palais/followLayout';

const settle = () => new Promise(resolve => setTimeout(resolve, 0));
const page = readFileSync('src/pages/palais/group.astro', 'utf8');

describe('the names stay under their characters', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  function open() {
    document.body.innerHTML = `<div id="group-container"><div id="group-info-layer"></div><div class="army-groups">
      <div class="army-container"><div class="box-container"><i id="a"></i><i id="b"></i></div></div><div class="army-container" id="second"></div></div></div>`;
    const relayout = vi.fn();
    followLayout(document.getElementById('group-container')!, relayout);
    return relayout;
  }

  it('places them again when the power sort reorders the cards or the rows', async () => {
    const relayout = open(), row = document.querySelector('.box-container')!;
    row.append(document.getElementById('a')!); await settle();
    expect(relayout).toHaveBeenCalledTimes(1);
    document.querySelector('.army-groups')!.prepend(document.getElementById('second')!); await settle();
    expect(relayout).toHaveBeenCalledTimes(2);
  });

  it('does not answer to the names it moved itself, or it would never stop', async () => {
    const relayout = open();
    document.getElementById('group-info-layer')!.append(document.createElement('div')); await settle();
    expect(relayout).not.toHaveBeenCalled();
  });

  it('is used by the page, and the colour goes to the name in the shared layer', () => {
    expect(page).toContain('followLayout(groupContainerElement, scheduleCharacterInfoLayout)');
    expect(page).not.toContain("card.querySelector<HTMLElement>('.character-name')");
  });
});

describe('names of overlapping cards do not overlap', () => {
  const card = (left: number, bottom = 300) => {
    const element = document.createElement('i');
    element.getBoundingClientRect = () => ({ left, bottom, width: 200, height: 300, top: bottom - 300, right: left + 200, x: left, y: 0, toJSON: () => ({}) });
    return element;
  };
  const widths = (...cards: HTMLElement[]) => { document.createElement('div').append(...cards); return cards.map(labelWidth); };

  it('takes the step to the nearest neighbour', () => expect(widths(card(0), card(100), card(150))).toEqual([100, 50, 50]));
  it('ignores a neighbour on another line', () => expect(widths(card(0), card(100), card(0, 640))).toEqual([100, 100, 200]));
  it('is as wide as the card when alone', () => expect(widths(card(0))).toEqual([200]));
});
