// One part of the vitality section as a module: a row with its title and most important figure, folded until someone wants the
// detail. What a visitor opened stays open when the section is drawn again (another run, another language).
export type HealthModule = { id: string; title: string; figure: string; caption: string; content: HTMLElement[] };

export function moduleDrawer() {
  const opened = new Set<string>();
  return ({ id, title, figure, caption, content }: HealthModule): HTMLElement => {
    const make = (tag: string, className: string, text: string) => {
      const node = document.createElement(tag); node.className = className; node.textContent = text; return node;
    };
    const box = document.createElement('details');
    box.className = 'health-block health-module'; box.dataset.module = id; box.open = opened.has(id);
    box.addEventListener('toggle', () => { if (box.open) opened.add(id); else opened.delete(id); });
    const row = document.createElement('summary');
    row.append(make('h4', 'health-block-title', title), make('span', 'health-module-figure', figure));
    box.append(row, ...(caption ? [make('p', 'health-caption', caption)] : []), ...content);
    return box;
  };
}
