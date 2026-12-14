// Overlays the chat appends outside its own box; clicking them is still using the chat.
const CHAT_OVERLAYS = '.avatar-selector, .image-modal, .swal2-container';

/** True when a click's path touches neither the chat (window, toggle) nor one of its overlays. */
export function isOutsideChat(path: EventTarget[], chat: EventTarget[]): boolean {
  return !path.some(node => chat.includes(node) || !!(node as Element).matches?.(CHAT_OVERLAYS));
}
