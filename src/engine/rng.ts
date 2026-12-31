/** Mulberry32 as a pure function: the same seed always gives the same value and next seed. */
export const next = (seed: number): readonly [value: number, seed: number] => {
  const state = (seed + 0x6d2b79f5) | 0;
  const a = Math.imul(state ^ (state >>> 15), state | 1);
  const b = a ^ (a + Math.imul(a ^ (a >>> 7), a | 61));
  return [((b ^ (b >>> 14)) >>> 0) / 4294967296, state];
};

export const intBetween = (
  seed: number,
  min: number,
  max: number
): readonly [value: number, seed: number] => {
  const [value, following] = next(seed);
  return [min + Math.floor(value * (max - min + 1)), following];
};
