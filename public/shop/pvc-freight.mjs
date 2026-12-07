const BANDS = [
  {below: 100, rate: 162, fee: 25},
  {below: 200, rate: 161, fee: 25},
  {below: 340, rate: 163, fee: 27},
  {below: 450, rate: 163, fee: 28},
  {below: 700, rate: 164, fee: 38},
  {below: 1000, rate: 163, fee: 38},
  {below: 2000, rate: 163, fee: 38},
  {below: 3000, rate: 163, fee: 38},
];

export function pvcFreightCny(actualGrams, volumeGrams, country, countries) {
  if (!Number.isFinite(actualGrams) || actualGrams <= 0 ||
      !Number.isFinite(volumeGrams) || volumeGrams < 0 ||
      !Array.isArray(countries) || !countries.some(c => c.code === country && country !== 'OTHER')) return null;
  const weight = Math.min(3000, Math.max(50, Math.ceil(Math.max(actualGrams, volumeGrams))));
  const band = BANDS.find(b => weight < b.below) || BANDS[BANDS.length - 1];
  const cny = Math.round(((weight * band.rate / 1000 + band.fee) * (country === 'US' ? 1 : 1.05) + Number.EPSILON) * 100) / 100;
  return {weight, cny};
}

export function freightUsd(cny, cnyPerUsd) {
  if (!Number.isFinite(cny) || cny < 0 || !Number.isFinite(cnyPerUsd) || cnyPerUsd <= 0) return null;
  return Math.ceil(cny / cnyPerUsd * 100) / 100;
}
