// Which lessons this visitor has finished: kept in this browser only, nothing is sent (privacy page, "必要儲存").
const KEY = 'learnDone';

export function finishedLessons(storage: Pick<Storage, 'getItem'> = localStorage): Set<string> {
  try {
    const kept = JSON.parse(storage.getItem(KEY) ?? '[]');
    return new Set(Array.isArray(kept) ? kept.filter(id => typeof id === 'string') : []);
  } catch { return new Set(); }
}

export function finishLesson(id: string, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): void {
  try { storage.setItem(KEY, JSON.stringify([...finishedLessons(storage).add(id)])); } catch { /* private window: the page still works */ }
}

/** Marks finished lessons in a list, says how many there are, and points the main button at the first one left. */
export function showProgress(root: ParentNode, storage?: Pick<Storage, 'getItem'>): void {
  const done = finishedLessons(storage);
  const rows = [...root.querySelectorAll<HTMLElement>('[data-lesson]')];
  rows.forEach(row => { row.dataset.done = String(done.has(row.dataset.lesson!)); });
  const list = [...new Set(rows.map(row => row.dataset.lesson!))];
  const count = root.querySelector<HTMLElement>('[data-lessons-done]');
  if (count) count.textContent = String(list.filter(id => done.has(id)).length);
  const start = root.querySelector<HTMLAnchorElement>('[data-lesson-start]');
  const left = list.find(id => !done.has(id));
  if (start && left && done.size) { start.href = `/learn/${left}`; start.textContent = '繼續下一課'; }
}

/** One question: every answer explains itself; the lesson counts as finished once the right one was chosen. */
export function bindCheck(root: HTMLElement, onRight: () => void): void {
  root.addEventListener('click', event => {
    const chosen = (event.target as Element).closest<HTMLElement>('[data-answer]');
    if (!chosen) return;
    // the page holds the question in both languages; keep the two in step
    root.querySelectorAll<HTMLElement>(`[data-answer="${chosen.dataset.answer}"]`).forEach(answer => {
      answer.setAttribute('aria-expanded', 'true');
      answer.dataset.shown = answer.dataset.ok === 'true' ? 'right' : 'wrong';
      const why = answer.nextElementSibling as HTMLElement | null;
      if (why) why.hidden = false;
    });
    if (chosen.dataset.ok === 'true') onRight();
  });
}
