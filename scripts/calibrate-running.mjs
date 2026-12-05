import { readFile, writeFile } from 'node:fs/promises';
import { calibrateRaceExponent, calibrationSamples } from '../src/scripts/home/raceCalibration.ts';

const modelFile = new URL('../src/storages/raceModel.json', import.meta.url);
const model = JSON.parse(await readFile(modelFile, 'utf8'));
const response = await fetch('https://tymultiverse.cc/tymb/health-data/summary', {
  signal: AbortSignal.timeout(20000),
});
if (!response.ok) throw new Error(`Health summary returned HTTP ${response.status}`);
const { data } = await response.json();
if (!Array.isArray(data?.workouts)) throw new Error('Health summary has no workouts array');
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' });
const samples = calibrationSamples(data.workouts, today);
const next = calibrateRaceExponent(samples, model);
const apply = process.argv.includes('--apply');
if (next && apply) await writeFile(modelFile, JSON.stringify(next, null, 2) + '\n');
console.log(JSON.stringify({ samples: samples.length, currentExponent: model.exponent, candidate: next, applied: !!next && apply }));
