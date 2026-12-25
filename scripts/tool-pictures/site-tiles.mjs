// Four tiles that say what the site holds. On every cover of the introduction film: no number of the day and no portrait.
const candles = [[14, 40, 26, 34], [30, 30, 24, 40], [46, 36, 30, 26], [62, 22, 30, 38], [78, 14, 26, 36]]
  .map(([x, y, h, wick], i) => `<path d="M${x} ${y - 6}v${wick + 6}" stroke="${i === 2 ? '#3fb27f' : '#f0564a'}" stroke-width="2"/><rect x="${x - 5}" y="${y}" width="10" height="${h}" rx="1.5" fill="${i === 2 ? '#3fb27f' : '#f0564a'}"/>`).join('');
const ART = {
  大盤: candles,
  總經: '<path d="M6 74h82M6 50h82M6 26h82" stroke="#34343b" stroke-width="1.5"/><path d="M6 64 20 54l12 7 14-22 13 9 13-20 16 5" fill="none" stroke="#7db7ff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  研究報告: '<rect x="20" y="10" width="54" height="68" rx="5" fill="#f5f5f7"/><path d="M29 24h36M29 34h36M29 60h36M29 69h22" stroke="#a9a9b2" stroke-width="3.5"/><path d="M27 47h40" stroke="#e3b93c" stroke-width="11"/>',
  '問 AI': '<path d="M12 16h56a7 7 0 0 1 7 7v20a7 7 0 0 1-7 7H36L22 62V50H12a7 7 0 0 1-7-7V23a7 7 0 0 1 7-7z" fill="#26262c"/><path d="M18 28h42M18 38h28" stroke="#f5f5f7" stroke-width="3.5"/><path d="M50 58h32a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H50a6 6 0 0 1-6-6V64a6 6 0 0 1 6-6z" fill="#7db7ff"/>',
};
export const siteTiles = `<ul class="site-tiles">${Object.entries(ART).map(([name, art]) => `<li><svg viewBox="0 0 94 88">${art}</svg><b>${name}</b></li>`).join('')}</ul>`;
/** Sizes follow --tile, the side of one tile. */
export const siteTilesCss = `.site-tiles{display:grid;grid-template-columns:repeat(2,var(--tile));gap:calc(var(--tile)*.09);justify-content:center;list-style:none}.site-tiles li{display:grid;justify-items:center;align-content:center;gap:calc(var(--tile)*.03);height:var(--tile);border:max(1px,calc(var(--tile)*.008)) solid #34343b;border-radius:calc(var(--tile)*.12);background:#141418}.site-tiles svg{width:62%}.site-tiles b{color:#f5f5f7;font-size:calc(var(--tile)*.15);line-height:1.3;font-weight:700}`;
