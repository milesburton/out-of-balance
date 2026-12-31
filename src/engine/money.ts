/** Whole pence, so sums never drift. */
export type Pence = number;

export const pounds = (value: number): Pence => Math.round(value * 100);

export const formatPounds = (pence: Pence): string =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(pence / 100);
