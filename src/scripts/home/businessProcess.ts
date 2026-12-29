import { GATEWAY_API_BASE } from '../../common/constants/api';
import { writeWait } from '../loading/loading';

/** Hand-maintained BPMN 2.0 overviews: gateway docs/BUSINESS_PROCESS_BPMN.md and backend docs/PRODUCT_INTEGRITY.md. */
export const BACKEND_BPMN_URL = `${GATEWAY_API_BASE}/api/business-processes.bpmn`;
export const GATEWAY_BPMN_URL = `${GATEWAY_API_BASE}/api/gateway.bpmn`;
const TIMEOUT_MS = 20000;

type Box = { x: number; y: number; width: number; height: number };
type Viewer = { importXML(xml: string): Promise<unknown>; get(name: 'canvas'): { zoom(level: string): void; resized?(): void; viewbox?(box?: Box): { inner: Box; outer: { width: number; height: number } } }; destroy(): void };
type Deps = { fetch: typeof fetch; createViewer: (container: HTMLElement) => Promise<Viewer>; small?: () => boolean };

/** Each process of the overview as its steps in order, read from the BPMN itself so the text and the drawing cannot differ. */
export function processSteps(xml: string): string[][] {
  const parsed = new DOMParser().parseFromString(xml, 'application/xml');
  const named = [...parsed.getElementsByTagName('*')];
  const names = new Map(named.filter(e => e.hasAttribute('id') && e.hasAttribute('name')).map(e => [e.getAttribute('id')!, e.getAttribute('name')!]));
  const next = new Map(named.filter(e => e.localName === 'sequenceFlow').map(e => [e.getAttribute('sourceRef')!, e.getAttribute('targetRef')!]));
  return named.filter(e => e.localName === 'startEvent').map(start => {
    const steps: string[] = [];
    const seen = new Set<string>();
    for (let id = start.getAttribute('id') ?? undefined; id && !seen.has(id); id = next.get(id)) { seen.add(id); steps.push(names.get(id) ?? ''); }
    return steps.filter(Boolean);
  });
}

/** The room around the drawing: labels hang outside the shapes, and the bpmn.io mark (required by its licence) sits at the bottom right. */
export function padded(inner: Box, outer: { width: number; height: number }): Box {
  const margin = 40;
  const [width, height] = [inner.width + 2 * margin, inner.height + 3 * margin];
  const wide = Math.max(width, height * outer.width / Math.max(outer.height, 1));
  return { x: inner.x - margin - (wide - width) / 2, y: inner.y - margin, width: wide, height };
}

const list = (xml: string): HTMLElement => {
  const element = document.createElement('ol');
  element.className = 'business-process-list';
  element.append(...processSteps(xml).map(([start, ...rest]) => {
    const item = document.createElement('li');
    const name = document.createElement('b');
    name.textContent = start;
    item.append(name, ...rest.map(step => { const line = document.createElement('span'); line.textContent = step; return line; }));
    return item;
  }));
  return element;
};

const defaultDeps: Deps = {
  // On a phone the drawing would shrink its text to about 5 px, so the same steps are shown as a list.
  small: () => matchMedia('(max-width: 640px)').matches,
  fetch: (...args) => fetch(...args),
  // bpmn-js is about 1 MB: loaded only when someone opens the diagram.
  createViewer: async container => {
    const [{ default: NavigatedViewer }] = await Promise.all([
      import('bpmn-js/lib/NavigatedViewer'), import('bpmn-js/dist/assets/diagram-js.css')]);
    const viewer = new NavigatedViewer({ container });
    const zoomScroll = viewer.get('zoomScroll') as {
      toggle(enabled: boolean): void;
      stepZoom(direction: number, position: { x: number; y: number }): void;
    };
    zoomScroll.toggle(false);
    const listener = (event: WheelEvent) => {
      if (!event.deltaY || !(event.ctrlKey || event.metaKey)) return;   // the plain wheel scrolls the page
      event.preventDefault();
      const { left, top } = container.getBoundingClientRect();
      zoomScroll.stepZoom(event.deltaY < 0 ? 1 : -1, { x: event.clientX - left, y: event.clientY - top });
    };
    container.addEventListener('wheel', listener, { passive: false });
    viewer.on('diagram.destroy', () => container.removeEventListener('wheel', listener));
    return viewer as unknown as Viewer;
  },
};

/** Draws the diagram the first time the <details> opens; a failure can be retried by closing and reopening. */
export function initBusinessProcess(root: ParentNode = document, deps: Deps = defaultDeps): void {
  const details = root.querySelector<HTMLDetailsElement>('[data-business-process]');
  const canvas = details?.querySelector<HTMLElement>('[data-business-process-canvas]');
  const status = details?.querySelector<HTMLElement>('[data-business-process-status]');
  if (!details || !canvas || !status || details.dataset.bound) return;
  details.dataset.bound = 'true';
  const picker = details.querySelector<HTMLSelectElement>('[data-business-process-picker]');
  let state: 'idle' | 'loading' | 'done' = 'idle';
  const lifecycle = new AbortController();
  let viewer: Viewer | undefined;
  if (root === document) {
    document.addEventListener('astro:before-swap', () => {
      lifecycle.abort();
      viewer?.destroy();
    }, { once: true });
  }
  const load = async () => {
    if (!details.open || state !== 'idle') return;
    state = 'loading';
    if (picker) picker.disabled = true;
    canvas.setAttribute('aria-busy', 'true');
    status.hidden = false;
    status.className = 'business-process-status';
    writeWait(status, '流程圖載入中…');
    try {
      const response = await deps.fetch(picker?.value === 'backend' ? BACKEND_BPMN_URL : GATEWAY_BPMN_URL, { signal: AbortSignal.any([lifecycle.signal, AbortSignal.timeout(TIMEOUT_MS)]) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const xml = await response.text();
      if (lifecycle.signal.aborted) return;
      canvas.replaceChildren();
      const small = deps.small?.() ?? false;
      canvas.style.height = '';
      details.dataset.view = small ? 'list' : 'drawing';
      if (small) {
        const steps = list(xml);
        if (!steps.childElementCount) throw new Error('No process in the BPMN');
        canvas.append(steps);
        status.hidden = true;
        state = 'done';
        return;
      }
      viewer = await deps.createViewer(canvas);
      if (lifecycle.signal.aborted) { viewer.destroy(); return; }
      await viewer.importXML(xml);
      if (lifecycle.signal.aborted) return;
      const fit = () => {
        if (!details.open) return;
        const drawing = viewer?.get('canvas');
        drawing?.zoom('fit-viewport');
        let box = drawing?.viewbox?.();
        if (box && box.inner.height) {
          // Full size, so the labels are readable; the drawing sits in a fold, so its height costs nobody.
          canvas.style.height = `${Math.round(padded(box.inner, box.outer).height)}px`;
          drawing!.resized?.();
          box = drawing!.viewbox!();
        }
        if (box) drawing!.viewbox!(padded(box.inner, box.outer));
      };
      fit();
      if (!details.open) details.addEventListener('toggle', fit, { once: true, signal: lifecycle.signal });
      status.hidden = true;
      state = 'done';
    } catch {
      if (lifecycle.signal.aborted) return;
      viewer?.destroy();
      viewer = undefined;
      status.className = 'business-process-status business-process-status--error';
      status.textContent = '流程圖暫時無法載入，請收起後再展開重試。';
      state = 'idle';
    } finally {
      canvas.removeAttribute('aria-busy');
      if (picker) picker.disabled = false;
    }
  };
  details.addEventListener('toggle', load);
  picker?.addEventListener('change', () => {
    viewer?.destroy();
    viewer = undefined;
    state = 'idle';
    void load();
  });
}
