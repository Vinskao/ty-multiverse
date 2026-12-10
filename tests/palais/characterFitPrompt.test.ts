import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHARACTER_SPEC, characterFitPrompt } from '../../src/scripts/palais/characterFitPrompt';

describe('character fit prompt', () => {
  const prompt = characterFitPrompt();

  it('carries the measured spec numbers', () => {
    expect(CHARACTER_SPEC).toMatchObject({ canvasW: 3478, canvasH: 6423, feetY: 6328, faceW: 412, pxPerCm: 22.67, pxOffset: 259 });
    expect(prompt).toContain('3478');
    expect(prompt).toContain('6328');
  });

  it('tells the agent the whole flow and its limits', () => {
    expect(prompt).toContain('memberMain');            // read/write the sheet row
    expect(prompt).toContain('heightCm');
    expect(prompt).toContain('fit_character.py');      // normalise with the script
    expect(prompt).toContain('--allow-off-spec');      // only after checking the preview
    expect(prompt).toContain('_fit-preview');          // owner reviews the preview
    expect(prompt).toMatch(/不要執行\s*push-people/);   // owner pushes after review
    expect(prompt).toContain('Lily Palais');
  });

  it('derives the name from the file name, bracket info only fills the sheet', () => {
    expect(prompt).toContain('「李宇晴（LI YU-CHING）.png」→ name=李宇晴，輸出 李宇晴.png');
    expect(prompt).toContain('codeFirstName');
  });

  // The Python script is the source of truth for the numbers; keep them in sync.
  const py = '../peoplesystem-terraform-oke/scripts/fit_character.py';
  it.runIf(existsSync(py))('matches fit_character.py constants', () => {
    const src = readFileSync(py, 'utf8');
    expect(src).toContain(`FEET_Y = ${CHARACTER_SPEC.feetY}`);
    expect(src).toContain(`FACE_W = ${CHARACTER_SPEC.faceW}`);
    expect(src).toContain(`PX_PER_CM, PX_OFFSET = ${CHARACTER_SPEC.pxPerCm}, ${CHARACTER_SPEC.pxOffset}`);
    expect(src).toContain(`CANVAS_W, CANVAS_H = ${CHARACTER_SPEC.canvasW}, ${CHARACTER_SPEC.canvasH}`);
  });
});
