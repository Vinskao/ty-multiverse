// /feedback/<channel>/<kind>-<target>: where the links under posts, films and mails lead (docs/FEEDBACK.md). One press, then the way back to the content.
import { readerId } from '../analytics/readerEvents';
import { ANSWERS, reasonsFor, sendFeedback, thingOf, wordsOf, type Answer, type Channel, type Feedback, type Reason } from './feedback';

export async function startLanding(doc: Document, address: string, zh: boolean, send: (payload: Feedback) => Promise<boolean> = sendFeedback): Promise<void> {
  const box = doc.querySelector<HTMLElement>('[data-feedback-page]');
  const thing = thingOf(box?.dataset.thing);
  const say = box?.querySelector<HTMLElement>('[role=status]');
  const row = box?.querySelector<HTMLElement>('.feedback-buttons');
  if (!box || !thing || !say || !row) return;
  const words = wordsOf(zh);
  const channel = box.dataset.channel as Channel;
  const reader = readerId(localStorage);
  const visitor = reader ?? crypto.randomUUID();

  const press = async (answer: Answer, reason?: Reason) => {
    const buttons = [...row.querySelectorAll('button')];
    buttons.forEach(button => { button.disabled = true; });
    row.setAttribute('aria-busy', 'true');
    const stored = await send({ visitor, channel, ...thing, answer, ...(reason ? { reason } : {}) });
    row.removeAttribute('aria-busy');
    if (!stored) {
      say.textContent = words.failed;
      buttons.forEach(button => { button.disabled = false; });
      return;
    }
    if (answer === 'useful' || reason) { say.textContent = words.thanks; row.remove(); return; }
    say.textContent = words.why;
    row.replaceChildren(...reasonsFor(thing.kind).map(one => {
      const button = doc.createElement('button');
      button.type = 'button';
      button.dataset.reason = one;
      button.textContent = words.reasons[one];
      button.addEventListener('click', () => void press(answer, one));
      return button;
    }));
  };
  for (const button of row.querySelectorAll<HTMLButtonElement>('[data-answer]')) button.addEventListener('click', () => void press(button.dataset.answer as Answer));
  const given = new URL(address).searchParams.get('a');
  if ((ANSWERS as readonly (string | null)[]).includes(given)) await press(given as Answer);
  else if (reader) await send({ visitor: reader, channel, ...thing });
}
