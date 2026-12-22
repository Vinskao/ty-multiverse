/** Frame list of the route video: the finished route, one flight from the start, the finished route again. */
export function planFrames({ fps = 30, introS = 1.5, flightS = 20, outroS = 2.5 } = {}) {
  const count = s => Math.round(s * fps);
  const flight = count(flightS);
  return [
    ...Array.from({ length: count(introS) }, () => ({ mode: 'overview', progress: 1 })),
    ...Array.from({ length: flight }, (_, i) => ({ mode: 'flight', progress: flight === 1 ? 1 : i / (flight - 1) })),
    ...Array.from({ length: count(outroS) }, () => ({ mode: 'overview', progress: 1 })),
  ];
}
