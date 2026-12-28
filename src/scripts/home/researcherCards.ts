// The researchers beside the daily reading's title: hover, focus or tap a face for a short introduction, with a link to the whole
// profile on the About page. Texts: src/storages/researchers.json (shared with About); English comes from literalEn.json.
import team from '../../storages/researchers.json';

// Assistants sit under their researcher in the file; here everybody has the same card.
const everybody = team.people.flatMap(person => [
  { id: person.id, name: person.name.zh, role: person.role.zh, line: person.line.zh, fields: person.fields.zh },
  ...(person.assistants ?? []).map(one => ({ id: one.id, name: one.name, role: one.role.zh, line: one.covers.zh, fields: one.skills.zh })),
]);

type Researcher = { id: string; name: string; image: string };
const LEAVE_MS = 250; // time to move the mouse from a face to the card
const listeners = new WeakMap<HTMLElement, AbortController>();

export function showResearchers(box: HTMLElement, people: Researcher[], base: string) {
  listeners.get(box)?.abort();
  const life = new AbortController(), on = { signal: life.signal };
  listeners.set(box, life);
  box.querySelectorAll('[data-researcher-face], .home-researcher-card').forEach(node => node.remove());

  const make = <T extends keyof HTMLElementTagNameMap>(tag: T, className: string, text = '') => {
    const node = document.createElement(tag); if (className) node.className = className; node.textContent = text; return node;
  };
  const card = make('div', 'home-researcher-card');
  card.id = 'home-researcher-card'; card.hidden = true;
  let open = '', timer: ReturnType<typeof setTimeout> | undefined;

  const show = (id: string) => {
    clearTimeout(timer);
    if (id === open) return;
    open = id;
    const person = everybody.find(one => one.id === id);
    card.hidden = !person;
    for (const face of faces) face.setAttribute('aria-expanded', String(Boolean(person) && face.dataset.researcherFace === id));
    if (!person) return;
    const more = make('a', '', '看更多'); more.href = `${base}about/#researcher-${id}`;
    const fields = make('ul', ''); fields.append(...person.fields.map(field => make('li', '', field)));
    card.replaceChildren(make('strong', '', person.name), make('small', '', person.role), make('p', '', person.line), fields, more);
  };
  const hide = () => show('');

  const faces = people.map(person => {
    const face = make('button', 'home-researcher-face');
    face.type = 'button'; face.dataset.researcherFace = person.id;
    face.setAttribute('aria-label', person.name); face.setAttribute('aria-expanded', 'false'); face.setAttribute('aria-controls', card.id);
    const image = make('img', ''); image.src = person.image; image.alt = ''; image.width = 48; image.height = 48;
    face.append(image);
    // A finger also reports "enter", right before its click, so only a mouse opens by hovering.
    let hovered = false;
    face.addEventListener('pointerenter', event => { hovered = event.pointerType === 'mouse'; if (hovered) show(person.id); }, on);
    face.addEventListener('click', () => { if (open === person.id && !hovered) hide(); else show(person.id); }, on);
    return face;
  });
  box.prepend(...faces);
  box.append(card);

  box.addEventListener('pointerenter', () => clearTimeout(timer), on);
  box.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') { clearTimeout(timer); timer = setTimeout(hide, LEAVE_MS); } }, on);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); }, on);
  document.addEventListener('pointerdown', event => { if (!box.contains(event.target as Node)) hide(); }, on);
}
