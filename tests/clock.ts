// TEST_DATE=2027-06-01 npx vitest run: the whole suite as on that day. A date shows its year once the year has passed, so a
// test with fixed dates must import './format/today', or it starts failing on 1 January and stops the deploy.
const at = process.env.TEST_DATE;
if (at) {
  const Real = Date;
  const shift = new Real(at).getTime() - Real.now();
  class Shifted extends Real {
    constructor(...given: any[]) { if (given.length) super(...(given as [any])); else super(Real.now() + shift); }
    static now() { return Real.now() + shift; }
  }
  globalThis.Date = Shifted as DateConstructor;
}
