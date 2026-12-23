// Drag to move, Ctrl + wheel or pinch to zoom, and three buttons, for every `.mermaid-diagram` (tests/about/panZoom.test.ts).
// On a touch screen a tap focuses the diagram (bright border): then one finger moves it and two fingers resize it. Another tap,
// or a tap elsewhere, lets the page scroll normally again.
// Listeners sit on the document, so diagrams rendered later (language change, view transitions) work too.
type View = { x: number; y: number; scale: number };
const MIN = 0.4;
const MAX = 8;
const views = new WeakMap<HTMLElement, View>();
const pointers = new Map<number, { x: number; y: number }>();
let active: HTMLElement | null = null;
let installed = false;
let focused: HTMLElement | null = null;
let tap: { box: HTMLElement; x: number; y: number; moved: boolean } | null = null;
const TAP_SLOP = 10;

const viewOf = (box: HTMLElement) => views.get(box) ?? { x: 0, y: 0, scale: 1 };
const chartOf = (box: HTMLElement) => box.querySelector<HTMLElement>('.mermaid');
const boxOf = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLElement>('.mermaid-diagram') : null);

function apply(box: HTMLElement, view: View) {
    const chart = chartOf(box);
    if (!chart) return;
    views.set(box, view);
    const moved = view.x !== 0 || view.y !== 0 || view.scale !== 1;
    chart.style.transformOrigin = '0 0';
    chart.style.transform = moved ? `translate(${view.x}px, ${view.y}px) scale(${view.scale})` : '';
    box.classList.toggle('pz-moved', moved);
}

/** Zoom keeping the point under (clientX, clientY) still; without a point, around the middle of the box. */
function zoom(box: HTMLElement, factor: number, clientX?: number, clientY?: number) {
    const chart = chartOf(box);
    if (!chart) return;
    const view = viewOf(box);
    const scale = Math.min(MAX, Math.max(MIN, view.scale * factor));
    const frame = box.getBoundingClientRect();
    const px = (clientX ?? frame.left + frame.width / 2) - frame.left - chart.offsetLeft;
    const py = (clientY ?? frame.top + frame.height / 2) - frame.top - chart.offsetTop;
    const ratio = scale / view.scale;
    apply(box, { x: px - (px - view.x) * ratio, y: py - (py - view.y) * ratio, scale });
}

function addControls(box: HTMLElement) {
    if (box.querySelector(':scope > .pz-controls')) return;
    const bar = document.createElement('div');
    bar.className = 'pz-controls';
    for (const [text, label, act] of [
        ['+', '放大 / Zoom in', () => zoom(box, 1.25)],
        ['−', '縮小 / Zoom out', () => zoom(box, 0.8)],
        ['⟲', '重置 / Reset', () => apply(box, { x: 0, y: 0, scale: 1 })],
    ] as const) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = text;
        button.title = '按住 Ctrl 捲動可縮放，拖曳可移動 / Ctrl + scroll to zoom, drag to move';
        button.setAttribute('aria-label', label);
        button.addEventListener('click', act);
        bar.append(button);
    }
    box.append(bar);
}
const addAll = () => {
    if (typeof document === 'undefined') return;  // a queued observer call after a test environment is gone
    document.querySelectorAll<HTMLElement>('.mermaid-diagram').forEach(addControls);
};

function focus(box: HTMLElement | null) {
    focused?.classList.remove('pz-focused');
    focused = box;
    box?.classList.add('pz-focused');
}

export function initPanZoom() {
    addAll();
    if (installed) return;
    installed = true;
    new MutationObserver(addAll).observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('wheel', (event) => {
        const box = boxOf(event.target);
        if (!box || !(event.ctrlKey || event.metaKey)) return;  // plain scrolling still scrolls the page
        event.preventDefault();
        zoom(box, Math.exp(-event.deltaY * 0.002), event.clientX, event.clientY);
    }, { passive: false });
    document.addEventListener('pointerdown', (event) => {
        const box = boxOf(event.target);
        if (event.pointerType === 'touch') {
            if (box && (event.target as Element).closest('a, button')) return;
            if (tap || pointers.size) { if (tap) tap.moved = true; }  // a second finger is not a tap
            else if (box) tap = { box, x: event.clientX, y: event.clientY, moved: false };
            else focus(null);
            if (box !== focused) return;  // not focused: the finger scrolls the page
        }
        if (!box || event.button !== 0 || (event.target as Element).closest('a, button')) return;
        if (active !== box) pointers.clear();
        active = box;
        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        box.classList.add('pz-dragging');
    });
    // touch-action alone does not stop every browser from scrolling the page under a focused diagram.
    document.addEventListener('touchmove', (event) => {
        if (focused && boxOf(event.target) === focused && event.cancelable) event.preventDefault();
    }, { passive: false });
    document.addEventListener('pointermove', (event) => {
        if (tap && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > TAP_SLOP) tap.moved = true;
        const last = pointers.get(event.pointerId);
        if (!active || !last) return;
        const next = { x: event.clientX, y: event.clientY };
        const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
        if (other) {
            const before = Math.hypot(last.x - other.x, last.y - other.y);
            if (before) zoom(active, Math.hypot(next.x - other.x, next.y - other.y) / before, (next.x + other.x) / 2, (next.y + other.y) / 2);
        } else {
            const view = viewOf(active);
            apply(active, { ...view, x: view.x + next.x - last.x, y: view.y + next.y - last.y });
        }
        pointers.set(event.pointerId, next);
    });
    const release = (event: PointerEvent) => {
        pointers.delete(event.pointerId);
        if (!pointers.size) { active?.classList.remove('pz-dragging'); active = null; }
    };
    document.addEventListener('pointerup', (event) => {
        release(event);
        if (event.pointerType !== 'touch' || !tap || pointers.size) return;
        const { box, moved } = tap;
        tap = null;
        if (!moved) focus(focused === box ? null : box);
    });
    document.addEventListener('pointercancel', (event) => { release(event); tap = null; });  // the page took over to scroll
}
