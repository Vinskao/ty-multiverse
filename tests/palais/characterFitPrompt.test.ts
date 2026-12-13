import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHARACTER_SPEC, characterFitPrompt } from '../../src/scripts/palais/characterFitPrompt';

describe('character fit prompt', () => {
  const prompt = characterFitPrompt();

  it('carries the measured spec numbers', () => {
    expect(CHARACTER_SPEC).toMatchObject({ canvasW: 3478, canvasH: 6423, feetY: 6328, eyeFeetPerCm: 21.17, eyeFeetOffset: 189, headPerCm: 0.513, headOffset: 168 });
    expect(prompt).toContain('3478');
    expect(prompt).toContain('6328');
  });

  it('tells the agent the whole flow and its limits', () => {
    expect(prompt).toContain('memberMain');            // read/write the sheet row
    expect(prompt).toContain('heightCm');
    expect(prompt).toContain('fit_character.py');      // normalise with the script
    expect(prompt).not.toContain('--allow-off-spec');  // zero tolerance: the script fixes the head itself
    // the page is public: no sheet ID, Windows account name or absolute workspace path
    expect(prompt).not.toMatch(/1c2qmd31|VinsKao|002-workspace/);
    expect(prompt).toContain('head_resized');
    expect(prompt).toContain('--shoe-delta-cm');
    expect(prompt).toContain('赤腳身高');
    expect(prompt).toContain('相對既有立繪基準');
    expect(prompt).toContain('_fit-preview');          // owner reviews the preview
    // upload only after the owner says OK, in a new window where the owner types the TOTP code
    expect(prompt).toContain("Start-Process pwsh -ArgumentList '-NoExit','-Command','push-people'");
    expect(prompt).toContain('使用者沒說 OK 之前絕對不要上傳');
    expect(prompt).toContain('Lily Palais');
  });

  it('derives the name from the file name, bracket info only fills the sheet', () => {
    expect(prompt).toContain('「李宇晴（LI YU-CHING）.png」→ name=李宇晴，輸出 李宇晴.png');
    expect(prompt).toContain('codeFirstName');
  });

  it('always fills the code names and keeps the Chinese name out of the title', () => {
    expect(prompt).toContain('codeFirstName 和 codeLastName 一定要填');
    expect(prompt).toContain('title 只寫「codeLastName the 形容詞」');
  });

  // The Python script is the source of truth for the numbers; keep them in sync.
  const py = '../peoplesystem-terraform-oke/scripts/fit_character.py';
  it.runIf(existsSync(py))('matches fit_character.py constants', () => {
    const src = readFileSync(py, 'utf8');
    expect(src).toContain(`FEET_Y = ${CHARACTER_SPEC.feetY}`);
    expect(src).toContain(`PX_PER_CM, PX_OFFSET = ${CHARACTER_SPEC.eyeFeetPerCm}, ${CHARACTER_SPEC.eyeFeetOffset}`);
    expect(src).toContain(`HEAD_PER_CM, HEAD_OFFSET = ${CHARACTER_SPEC.headPerCm}, ${CHARACTER_SPEC.headOffset}`);
    expect(src).toContain(`CANVAS_W, CANVAS_H = ${CHARACTER_SPEC.canvasW}, ${CHARACTER_SPEC.canvasH}`);
  });
});
