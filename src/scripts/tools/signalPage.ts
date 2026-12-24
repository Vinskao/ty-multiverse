/** A signal card alone on its page: the evidence is open from the start, and a failure says so instead of leaving a blank page. */
export async function showSignal(doc: Document, id: string, start: () => Promise<void>): Promise<void> {
  const card = doc.getElementById(id);
  if (!card) return;
  await start();
  card.removeAttribute('aria-busy');
  doc.querySelector<HTMLElement>('[data-tool-failed]')!.hidden = !card.hidden;
  card.querySelector<HTMLDetailsElement>('details.signal-more')?.setAttribute('open', '');
}
